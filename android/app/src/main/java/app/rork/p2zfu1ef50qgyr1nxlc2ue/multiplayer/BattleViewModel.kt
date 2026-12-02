package app.rork.p2zfu1ef50qgyr1nxlc2ue.multiplayer

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import app.rork.p2zfu1ef50qgyr1nxlc2ue.BuildConfig
import app.rork.p2zfu1ef50qgyr1nxlc2ue.SudokuApp
import app.rork.p2zfu1ef50qgyr1nxlc2ue.data.Settings
import app.rork.p2zfu1ef50qgyr1nxlc2ue.data.Tr
import app.rork.p2zfu1ef50qgyr1nxlc2ue.monetization.Ads
import app.rork.p2zfu1ef50qgyr1nxlc2ue.monetization.Connectivity
import app.rork.p2zfu1ef50qgyr1nxlc2ue.monetization.Premium
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import android.util.Log
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import java.net.URLEncoder
import java.util.UUID

/** Free players get 3 hints per battle; more come from a rewarded ad. */
const val FREE_BATTLE_HINTS = 3

/** Backend picked by build type: debug uses the dev preview, release the published site. */
val BATTLE_BASE: String =
    if (BuildConfig.DEBUG) "wss://2zfu1ef50qgyr1nxlc2ue-multiplayer.rork.live"
    else "wss://multiplayer-431926.rork.app"

private val HTTP = OkHttpClient()

private fun enc(raw: String): String = URLEncoder.encode(raw, "UTF-8")

private const val TAG = "Battle"

/**
 * Drives one battle connection: quick match / create / join, the snake draft,
 * fills and hints. All game truth lives on the server; this only renders snapshots.
 */
class BattleViewModel(application: Application) : AndroidViewModel(application) {
    private val app = application as SudokuApp
    private val store = app.store
    val premium: Premium = app.premium
    val ads: Ads = app.ads
    val connectivity: Connectivity = app.connectivity

    private val _settings = MutableStateFlow(store.loadSettings())
    val settings: StateFlow<Settings> = _settings.asStateFlow()
    val tr: StateFlow<Tr> = _settings.map { Tr(it.lang) }
        .stateIn(viewModelScope, SharingStarted.Eagerly, Tr(_settings.value.lang))

    private val _snapshot = MutableStateFlow<BattleSnapshot?>(null)
    val snapshot: StateFlow<BattleSnapshot?> = _snapshot.asStateFlow()

    private val _conn = MutableStateFlow(BattleConn.Connecting)
    val conn: StateFlow<BattleConn> = _conn.asStateFlow()

    private val _fatal = MutableStateFlow<BattleError?>(null)
    val fatal: StateFlow<BattleError?> = _fatal.asStateFlow()

    private val _matchmaking = MutableStateFlow(false)
    val matchmaking: StateFlow<Boolean> = _matchmaking.asStateFlow()

    /** Players in the matchmaking queue (1 while waiting alone). */
    private val _queueCount = MutableStateFlow(1)
    val queueCount: StateFlow<Int> = _queueCount.asStateFlow()

    /** Increments on every rejected fill so the UI can flash without holding state. */
    private val _wrongCount = MutableStateFlow(0)
    val wrongCount: StateFlow<Int> = _wrongCount.asStateFlow()

    /** Wall clock for countdowns and the match timer, kept in step with the server. */
    private val _now = MutableStateFlow(System.currentTimeMillis())
    val now: StateFlow<Long> = _now.asStateFlow()

    /** Extra hints earned from a rewarded ad this battle (free players). */
    private var adHints = 0

    private var client: BattleClient? = null

    init {
        viewModelScope.launch {
            var ticks = 0L
            while (isActive) {
                delay(250)
                _now.value = System.currentTimeMillis()
                ticks++
            }
        }
    }

    // ---------- identity ----------

    fun saveNickname(name: String) {
        val clean = name.trim().take(24)
        updateSettings { it.copy(nickname = clean) }
    }

    private fun updateSettings(transform: (Settings) -> Settings) {
        _settings.update(transform)
        store.saveSettings(_settings.value)
    }

    private fun identity(): Pair<String, String> {
        var s = _settings.value
        if (s.playerId.isBlank()) {
            s = s.copy(playerId = UUID.randomUUID().toString())
            updateSettings { it.copy(playerId = s.playerId) }
        }
        return s.playerId to s.nickname.trim().take(24)
    }

    // ---------- joining ----------

    /** Random matchmaking against strangers on the same mode + difficulty. */
    fun quickMatch(mode: BattleMode, difficulty: String) {
        val (pid, name) = identity()
        _matchmaking.value = true
        _queueCount.value = 1
        startClient("$BATTLE_BASE/matchmake?mode=${mode.serverKey()}&difficulty=$difficulty&playerId=$pid&name=${enc(name)}")
    }

    /** Creates a private room and joins it as host. */
    fun createRoom(mode: BattleMode, difficulty: String) {
        viewModelScope.launch {
            val (pid, name) = identity()
            val createUrl = "$BATTLE_BASE/room/create?mode=${mode.serverKey()}&difficulty=$difficulty"
            val code = withContext(Dispatchers.IO) {
                // One retry: a hiccup on mobile networks should not end the attempt.
                repeat(2) { attempt ->
                    runCatching {
                        HTTP.newCall(
                            Request.Builder()
                                .url(createUrl)
                                .post(ByteArray(0).toRequestBody(null))
                                .build()
                        ).execute().use { resp ->
                            if (!resp.isSuccessful) error("room/create HTTP ${resp.code}")
                            Json.parseToJsonElement(resp.body!!.string()).jsonObject["code"]!!.jsonPrimitive.content
                        }
                    }.onFailure { if (BuildConfig.DEBUG) Log.e(TAG, "room/create attempt ${attempt + 1} failed", it) }
                        .getOrNull()
                        ?.let { return@withContext it }
                }
                null
            }
            if (code == null) {
                _fatal.value = BattleError.ConnectionLost
                return@launch
            }
            val setup = """{"mode":"${mode.serverKey()}","difficulty":"$difficulty","players":[{"id":"$pid","name":${jsonStr(name)}}]}"""
            startClient(roomUrl(code, pid, name, setup))
        }
    }

    /** Joins a friend's room by its 4-character code. */
    fun joinRoom(codeRaw: String) {
        val code = codeRaw.trim().uppercase()
        if (code.length != 4) return
        val (pid, name) = identity()
        startClient(roomUrl(code, pid, name, null))
    }

    private fun roomUrl(code: String, pid: String, name: String, setup: String?): String {
        var url = "$BATTLE_BASE/room/$code?playerId=$pid&name=${enc(name)}"
        if (setup != null) url += "&setup=${enc(setup)}"
        return url
    }

    private fun startClient(url: String) {
        client?.close()
        _fatal.value = null
        _snapshot.value = null
        adHints = 0
        val c = BattleClient(viewModelScope, object : BattleClient.Listener {
            override fun onSnapshot(snapshot: BattleSnapshot) {
                clockDelta = snapshot.serverNow - System.currentTimeMillis()
                _matchmaking.value = false
                _snapshot.value = snapshot
            }

            override fun onWrong(cell: Int, digit: Int, mistakes: Int) {
                _wrongCount.value += 1
            }

            override fun onMatched(code: String, setup: String?) {
                // The whole group joins the new room; setup lets the fastest one init it.
                val (pid, name) = identity()
                client?.connect(roomUrl(code, pid, name, setup))
            }

            override fun onQueued(count: Int) {
                _queueCount.value = count
            }

            override fun onFatal(error: BattleError) {
                _matchmaking.value = false
                _queueCount.value = 1
                _snapshot.value = null
                _fatal.value = error
                client?.close()
                client = null
            }

            override fun onConnChanged(state: BattleConn) {
                _conn.value = state
            }
        })
        client = c
        c.connect(url)
    }

    // ---------- sending ----------

    fun start() = send("""{"t":"start"}""")
    fun pick(digit: Int) = send("""{"t":"pick","digit":$digit}""")
    fun fill(cell: Int, digit: Int) = send("""{"t":"fill","cell":$cell,"digit":$digit}""")
    fun hint() = send("""{"t":"hint"}""")

    /** Leaves the room (counts as DNF mid-match) and returns to the lobby. */
    fun leave() {
        backToLobby()
    }

    /** Leaves the current battle and returns to the battle lobby. */
    fun backToLobby() {
        send("""{"t":"leave"}""")
        close()
        _snapshot.value = null
        _fatal.value = null
        _matchmaking.value = false
        _queueCount.value = 1
        adHints = 0
    }

    /** Clears a fatal join error after showing it. */
    fun clearFatal() {
        _fatal.value = null
    }

    /** Drops the socket without telling the server (results screen exit). */
    fun close() {
        client?.close()
        client = null
    }

    private fun send(text: String): Boolean = client?.send(text) ?: false

    // ---------- hints ----------

    fun hintsLeft(used: Int): Int? {
        if (premium.isPremium.value) return null
        return (FREE_BATTLE_HINTS + adHints - used).coerceAtLeast(0)
    }

    fun needsAdHint(used: Int): Boolean = !premium.isPremium.value && used >= FREE_BATTLE_HINTS + adHints

    fun grantAdHint() {
        adHints += 1
    }

    // ---------- leaderboard ----------

    /** This week's global top 100 by score (time + hint penalty × difficulty); empty when offline. */
    suspend fun leaderboard(): List<BattleLbRow> = withContext(Dispatchers.IO) {
        runCatching {
            val url = BATTLE_BASE.replaceFirst("wss", "https") + "/leaderboard"
            HTTP.newCall(Request.Builder().url(url).build()).execute().use { resp ->
                if (!resp.isSuccessful) error("leaderboard HTTP ${resp.code}")
                val arr = Json.parseToJsonElement(resp.body!!.string()).jsonObject["entries"]!!.jsonArray
                arr.map { el ->
                    val o = el.jsonObject
                    BattleLbRow(
                        rank = o["rank"]!!.jsonPrimitive.content.toInt(),
                        playerId = o["playerId"]!!.jsonPrimitive.content,
                        name = o["name"]!!.jsonPrimitive.content,
                        difficulty = o["difficulty"]!!.jsonPrimitive.content,
                        finishMs = o["finishMs"]!!.jsonPrimitive.content.toLong(),
                        hints = o["hints"]!!.jsonPrimitive.content.toInt(),
                        score = o["score"]!!.jsonPrimitive.content.toLong(),
                    )
                }
            }
        }.onFailure { if (BuildConfig.DEBUG) Log.e(TAG, "leaderboard failed", it) }
            .getOrDefault(emptyList())
    }

    // ---------- derived ----------

    /** Server-vs-device clock difference, from the latest snapshot. */
    private var clockDelta = 0L

    /** Seconds left in the current draft turn (server deadline). */
    fun draftSecondsLeft(s: BattleSnapshot): Int {
        val d = s.draft ?: return 0
        val localDeadline = d.deadline - clockDelta
        return ((localDeadline - _now.value) / 1000L).toInt().coerceIn(0, 99)
    }

    /** Match elapsed time in ms, from the shared start stamp. */
    fun elapsedMs(s: BattleSnapshot): Long {
        val start = s.startedAt ?: return 0
        val localStart = start - clockDelta
        return (_now.value - localStart).coerceAtLeast(0)
    }

    override fun onCleared() {
        close()
        super.onCleared()
    }
}

private fun BattleMode.serverKey(): String = when (this) {
    BattleMode.Race -> "race"
    BattleMode.Garden -> "garden"
}

private fun jsonStr(raw: String): String = "\"" + raw
    .replace("\\", "\\\\")
    .replace("\"", "\\\"") + "\""

/** One weekly-leaderboard row: score = (finish time + 30s per hint) × difficulty weight. */
data class BattleLbRow(
    val rank: Int,
    val playerId: String,
    val name: String,
    val difficulty: String,
    val finishMs: Long,
    val hints: Int,
    val score: Long,
)
