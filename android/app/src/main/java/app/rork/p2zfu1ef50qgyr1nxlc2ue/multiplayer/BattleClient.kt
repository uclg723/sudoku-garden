package app.rork.p2zfu1ef50qgyr1nxlc2ue.multiplayer

import android.util.Log
import app.rork.p2zfu1ef50qgyr1nxlc2ue.BuildConfig
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.contentOrNull
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.Response
import okhttp3.WebSocket
import okhttp3.WebSocketListener
import java.util.concurrent.TimeUnit
import kotlin.math.min
import kotlin.random.Random

/** Message the matchmaker sends when a group is ready (we only need the code + setup). */
@Serializable
private data class MatchedEnvelope(val t: String = "", val code: String = "", val setup: String? = null)

/** Server → client: my fill was wrong. */
@Serializable
private data class WrongEnvelope(val t: String = "", val cell: Int = 0, val digit: Int = 0, val mistakes: Int = 0)

/** Server → client: queue status while matchmaking. */
@Serializable
private data class QueuedEnvelope(val t: String = "", val count: Int = 1)

/** Connection state shown in the UI while the socket retries. */
enum class BattleConn { Connecting, Open, Retrying }

/**
 * The live socket to the battle server: matchmaker first, then the room.
 * Reconnects with full-jitter backoff and resyncs from the next snapshot;
 * close codes the server uses to refuse entry end reconnection attempts.
 */
class BattleClient(
    private val scope: CoroutineScope,
    private val listener: Listener,
) {
    interface Listener {
        fun onSnapshot(snapshot: BattleSnapshot)
        fun onWrong(cell: Int, digit: Int, mistakes: Int)
        fun onMatched(code: String, setup: String?)
        fun onQueued(count: Int) {}
        fun onFatal(error: BattleError)
        fun onConnChanged(state: BattleConn)
    }

    private val json = Json { ignoreUnknownKeys = true }
    private val http = OkHttpClient.Builder()
        .pingInterval(20, TimeUnit.SECONDS)
        .retryOnConnectionFailure(true)
        .build()

    private var ws: WebSocket? = null
    private var url: String? = null
    private var attempts = 0
    private var stopped = false
    private var retryJob: Job? = null
    private var conn = BattleConn.Connecting

    fun connect(url: String) {
        stopped = false
        attempts = 0
        this.url = url
        open()
    }

    private fun open() {
        val u = url ?: return
        setConn(BattleConn.Connecting)
        val request = Request.Builder().url(u).build()
        ws = http.newWebSocket(request, object : WebSocketListener() {
            override fun onOpen(webSocket: WebSocket, response: Response) {
                attempts = 0
                setConn(BattleConn.Open)
            }

            override fun onMessage(webSocket: WebSocket, text: String) {
                handleMessage(text)
            }

            override fun onClosed(webSocket: WebSocket, code: Int, reason: String) {
                if (stopped) return
                // The server refuses entry with these codes; retrying cannot help.
                val fatal = when (code) {
                    4001 -> if (reason.contains("full", ignoreCase = true)) BattleError.RoomFull else BattleError.MatchStarted
                    4004 -> BattleError.RoomNotFound
                    4010 -> BattleError.NoPlayers
                    else -> BattleError.fromCode(code)
                }
                if (fatal != null) listener.onFatal(fatal) else scheduleRetry()
            }

            override fun onFailure(webSocket: WebSocket, t: Throwable, response: Response?) {
                if (BuildConfig.DEBUG) Log.w("Battle", "ws failure url=$url", t)
                if (stopped) return
                // A refused join is answered before the upgrade; the original
                // close code rides in a header. Retrying cannot help.
                when (response?.code) {
                    404 -> { listener.onFatal(BattleError.RoomNotFound); return }
                    409 -> {
                        val reason = response.headers["x-battle-reason"] ?: response.message
                        val err = when (response.headers["x-battle-code"]) {
                            "4001" -> if (reason.contains("full", ignoreCase = true)) BattleError.RoomFull else BattleError.MatchStarted
                            else -> BattleError.MatchStarted
                        }
                        listener.onFatal(err)
                        return
                    }
                }
                scheduleRetry()
            }
        })
    }

    private fun handleMessage(text: String) {
        // Parse generically: the message type decides the shape.
        val obj = runCatching { json.parseToJsonElement(text).jsonObject }.getOrNull() ?: return
        when (obj["t"]?.jsonPrimitive?.contentOrNull) {
            "snapshot" -> runCatching { json.decodeFromString<BattleSnapshot>(text) }.getOrNull()
                ?.let(listener::onSnapshot)
            "matched" -> runCatching { json.decodeFromString<MatchedEnvelope>(text) }.getOrNull()
                ?.let { listener.onMatched(it.code, it.setup) }
            "wrong" -> runCatching { json.decodeFromString<WrongEnvelope>(text) }.getOrNull()
                ?.let { listener.onWrong(it.cell, it.digit, it.mistakes) }
            "queued" -> runCatching { json.decodeFromString<QueuedEnvelope>(text) }.getOrNull()
                ?.let { listener.onQueued(it.count) }
        }
    }

    private fun scheduleRetry() {
        if (stopped) return
        setConn(BattleConn.Retrying)
        val wait = fullJitterMs(attempts)
        attempts++
        if (BuildConfig.DEBUG) Log.d("Battle", "reconnect in ${wait}ms attempt=$attempts")
        retryJob?.cancel()
        retryJob = scope.launch {
            delay(wait)
            if (!stopped) open()
        }
    }

    private fun setConn(state: BattleConn) {
        if (conn != state) {
            conn = state
            listener.onConnChanged(state)
        }
    }

    fun send(text: String): Boolean {
        val s = ws ?: return false
        return try {
            s.send(text)
        } catch (_: Exception) {
            false
        }
    }

    /** Leaves cleanly; no reconnect after this. */
    fun close() {
        stopped = true
        retryJob?.cancel()
        val s = ws
        ws = null
        try {
            s?.close(1000, "bye")
        } catch (_: Exception) {
        }
    }

    private companion object {
        /** Exponential backoff capped at 10 s, with full jitter. */
        fun fullJitterMs(attempt: Int): Long {
            val cap = 10_000L
            val base = min(cap.toDouble(), 500.0 * Math.pow(2.0, attempt.toDouble())).toLong()
            return Random.nextLong(base / 2, base + 1)
        }
    }
}
