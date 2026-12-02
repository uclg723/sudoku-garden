package app.rork.p2zfu1ef50qgyr1nxlc2ue.data

import android.content.Context
import app.rork.p2zfu1ef50qgyr1nxlc2ue.engine.Difficulty
import app.rork.p2zfu1ef50qgyr1nxlc2ue.engine.epochDay
import kotlinx.serialization.Serializable
import kotlinx.serialization.decodeFromString
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json
import java.util.Locale

@Serializable
enum class ThemeName { Light, Dark, Warm }

@Serializable
data class Settings(
    val theme: ThemeName = ThemeName.Light,
    val language: String = Lang.En.code,
    val sound: Boolean = true,
    val haptics: Boolean = true,
    val timer: Boolean = true,
    val mistakeLimit: Boolean = true,
    val highlightMatches: Boolean = true,
    val maxMistakes: Int = 3,
    val tutorialSeen: Boolean = false,
    val nickname: String = "",
    val playerId: String = "",
) {
    val lang: Lang get() = Lang.fromCode(language)
}

@Serializable
data class DifficultyStat(
    val played: Int = 0,
    val completed: Int = 0,
    val bestMs: Long? = null,
    val totalCompleteMs: Long = 0,
    val completeCountForAvg: Int = 0,
) {
    val averageMs: Long? get() = if (completeCountForAvg == 0) null else totalCompleteMs / completeCountForAvg
}

@Serializable
data class Stats(
    val gamesStarted: Int = 0,
    val gamesCompleted: Int = 0,
    val byDifficulty: Map<Difficulty, DifficultyStat> = Difficulty.entries.associateWith { DifficultyStat() },
    val dailyCurrentStreak: Int = 0,
    val dailyLongestStreak: Int = 0,
    val lastDailyDate: String? = null,
    val totalHintsUsed: Int = 0,
) {
    fun of(d: Difficulty): DifficultyStat = byDifficulty[d] ?: DifficultyStat()

    val completionRate: Float get() = if (gamesStarted == 0) 0f else gamesCompleted.toFloat() / gamesStarted

    fun recordStart(d: Difficulty): Stats {
        val ds = of(d)
        return copy(gamesStarted = gamesStarted + 1, byDifficulty = byDifficulty + (d to ds.copy(played = ds.played + 1)))
    }

    fun recordCompletion(d: Difficulty, elapsedMs: Long, hints: Int, isDaily: Boolean, today: String): Stats {
        val prev = of(d)
        val ds = prev.copy(
            completed = prev.completed + 1,
            bestMs = prev.bestMs?.let { minOf(it, elapsedMs) } ?: elapsedMs,
            totalCompleteMs = prev.totalCompleteMs + elapsedMs,
            completeCountForAvg = prev.completeCountForAvg + 1,
        )
        var next = copy(
            gamesCompleted = gamesCompleted + 1,
            totalHintsUsed = totalHintsUsed + hints,
            byDifficulty = byDifficulty + (d to ds),
        )
        if (isDaily) {
            val last = lastDailyDate
            next = when {
                last == null -> next.copy(dailyCurrentStreak = 1, lastDailyDate = today)
                last == today -> next
                else -> {
                    val diff = (epochDay(today) ?: 0L) - (epochDay(last) ?: 0L)
                    val streak = when {
                        diff == 1L -> dailyCurrentStreak + 1
                        diff <= 0L -> dailyCurrentStreak
                        else -> 1
                    }
                    next.copy(dailyCurrentStreak = streak, lastDailyDate = today)
                }
            }
            next = next.copy(dailyLongestStreak = maxOf(dailyLongestStreak, next.dailyCurrentStreak))
        }
        return next
    }
}

/** A saved in-progress game. The solution is re-derived on restore. */
@Serializable
data class SavedGame(
    val puzzle: List<Int>,
    val entries: List<Int>,
    val notes: List<Int>, // 9-bit mask per cell
    val difficulty: Difficulty,
    val elapsedMs: Long,
    val mistakes: Int,
    val hintsUsed: Int,
    val adHints: Int = 0,
    val isDaily: Boolean,
    val dailyDate: String?,
    val practice: Boolean = false,
    val seed: Long,
)

/** Simple JSON-in-SharedPreferences storage. Everything stays on the device. */
class Store(context: Context) {
    private val prefs = context.getSharedPreferences("sudoku-garden", Context.MODE_PRIVATE)
    private val json = Json { ignoreUnknownKeys = true; encodeDefaults = true }

    fun loadSettings(): Settings = read("settings") ?: Settings(language = Lang.fromLocale(Locale.getDefault()).code)
    fun saveSettings(s: Settings) = write("settings", s)

    fun loadStats(): Stats = read("stats") ?: Stats()
    fun saveStats(s: Stats) = write("stats", s)

    fun loadGame(): SavedGame? = read("current-game")
    fun saveGame(g: SavedGame?) {
        if (g == null) prefs.edit().remove("current-game").apply() else write("current-game", g)
    }

    fun dailyDone(): Set<String> = prefs.getStringSet("daily-done", emptySet()) ?: emptySet()
    fun markDailyDone(date: String) {
        prefs.edit().putStringSet("daily-done", dailyDone() + date).apply()
    }

    /** Cached premium flag so offline play works after purchase. */
    var premium: Boolean
        get() = prefs.getBoolean("premium", false)
        set(v) { prefs.edit().putBoolean("premium", v).apply() }

    private inline fun <reified T> read(key: String): T? = try {
        prefs.getString(key, null)?.let { json.decodeFromString<T>(it) }
    } catch (_: Exception) {
        null
    }

    private inline fun <reified T> write(key: String, value: T) {
        prefs.edit().putString(key, json.encodeToString(value)).apply()
    }
}

fun formatTime(ms: Long): String {
    val totalSec = (ms.coerceIn(0, 24 * 3600 * 1000L) / 1000).toInt()
    val h = totalSec / 3600
    val m = (totalSec % 3600) / 60
    val s = totalSec % 60
    return if (h > 0) String.format(Locale.US, "%d:%02d:%02d", h, m, s) else String.format(Locale.US, "%d:%02d", m, s)
}
