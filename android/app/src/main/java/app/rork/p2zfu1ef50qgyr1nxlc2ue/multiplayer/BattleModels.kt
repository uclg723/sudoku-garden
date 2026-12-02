package app.rork.p2zfu1ef50qgyr1nxlc2ue.multiplayer

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

/** Battle modes, matching the server's "race" | "garden". */
@Serializable
enum class BattleMode {
    @SerialName("race") Race,
    @SerialName("garden") Garden;
}

/** Room phases, matching the server's lobby | draft | playing | finished. */
enum class BattlePhase { Lobby, Draft, Playing, Finished;

    companion object {
        fun fromKey(key: String?): BattlePhase = when (key) {
            "draft" -> Draft
            "playing" -> Playing
            "finished" -> Finished
            else -> Lobby
        }
    }
}

/** A picked digit in the garden draft, and by whom. */
@Serializable
data class DraftPick(val digit: Int, val by: String)

/** The current snake-order draft turn (server clock deadlines). */
@Serializable
data class DraftTurn(
    val order: List<String> = emptyList(),
    val idx: Int = 0,
    val taken: List<DraftPick> = emptyList(),
    val deadline: Long = 0,
)

/** One seat in the room, as the server reports it (never the solution). */
@Serializable
data class BattlePlayer(
    val id: String = "",
    val name: String = "",
    val host: Boolean = false,
    val digits: List<Int> = emptyList(),
    val progress: Int = 0,
    val total: Int = 0,
    val mistakes: Int = 0,
    val hints: Int = 0,
    val finishMs: Long? = null,
    val connected: Boolean = true,
    val dnf: Boolean = false,
)

/** Who filled a shared garden cell. */
@Serializable
data class EntryMark(val d: Int, val by: String)

/** Blanks left for one of my digits (garden mode). */
@Serializable
data class DigitRemaining(val digit: Int, val left: Int)

/** One row of the final ranking. */
@Serializable
data class BattleResultRow(
    val rank: Int,
    val id: String,
    val name: String,
    val finishMs: Long? = null,
    val dnf: Boolean = false,
    val hints: Int = 0,
    val mistakes: Int = 0,
    val progress: Int = 0,
    val total: Int = 0,
)

/**
 * The full personalized room state the server pushes on every change.
 * The solution never appears here — fills are validated server-side.
 */
@Serializable
data class BattleSnapshot(
    val code: String = "",
    val mode: BattleMode = BattleMode.Race,
    val difficulty: String = "easy",
    val phase: String = "lobby",
    val you: String = "",
    val hostId: String = "",
    val players: List<BattlePlayer> = emptyList(),
    val serverNow: Long = 0,
    val startedAt: Long? = null,
    val draft: DraftTurn? = null,
    val puzzle: List<Int>? = null,
    val myEntries: List<Int>? = null,
    /** race: each opponent's filled cells, keyed by player id. */
    val oppEntries: Map<String, List<Int>>? = null,
    val entries: Map<String, EntryMark>? = null,
    val myDigits: List<Int>? = null,
    val myRemaining: List<DigitRemaining>? = null,
    val results: List<BattleResultRow>? = null,
) {
    val battlePhase: BattlePhase get() = BattlePhase.fromKey(phase)

    /** Shared board values with the owner of each fill (garden mode). */
    val fills: Map<Int, EntryMark>
        get() = entries?.entries?.mapNotNull { (k, v) -> k.toIntOrNull()?.to(v) }?.toMap() ?: emptyMap()
}

/** Server → client: matchmaking found a group; join the room now. */
@Serializable
data class MatchedMessage(
    val t: String = "matched",
    val code: String = "",
    val mode: BattleMode = BattleMode.Race,
    val difficulty: String = "easy",
    val setup: String? = null,
    val host: Boolean = false,
)

/** Server → client: my fill was wrong. */
@Serializable
data class WrongMessage(val t: String = "wrong", val cell: Int = 0, val digit: Int = 0, val mistakes: Int = 0)

/** Fatal close reasons surfaced to the UI. */
enum class BattleError { RoomFull, MatchStarted, RoomNotFound, ConnectionLost, NoPlayers;
    companion object {
        fun fromCode(code: Int): BattleError? = when (code) {
            4001 -> MatchStarted
            4004 -> RoomNotFound
            4010 -> NoPlayers
            in 4000..4099 -> ConnectionLost
            else -> null
        }
    }
}
