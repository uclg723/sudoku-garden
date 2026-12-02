package app.rork.p2zfu1ef50qgyr1nxlc2ue.ui

import android.app.Application
import android.os.SystemClock
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import app.rork.p2zfu1ef50qgyr1nxlc2ue.SudokuApp
import app.rork.p2zfu1ef50qgyr1nxlc2ue.data.SavedGame
import app.rork.p2zfu1ef50qgyr1nxlc2ue.data.Settings
import app.rork.p2zfu1ef50qgyr1nxlc2ue.data.Stats
import app.rork.p2zfu1ef50qgyr1nxlc2ue.data.Tr
import app.rork.p2zfu1ef50qgyr1nxlc2ue.engine.Difficulty
import app.rork.p2zfu1ef50qgyr1nxlc2ue.engine.Generator
import app.rork.p2zfu1ef50qgyr1nxlc2ue.engine.SeededRandom
import app.rork.p2zfu1ef50qgyr1nxlc2ue.engine.Solver
import app.rork.p2zfu1ef50qgyr1nxlc2ue.engine.dailyDifficulty
import app.rork.p2zfu1ef50qgyr1nxlc2ue.engine.seedFromDate
import app.rork.p2zfu1ef50qgyr1nxlc2ue.engine.todayDateStr
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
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

const val FREE_HINTS_PER_GAME = 3

data class GameUi(
    val loading: Boolean = true,
    val puzzle: List<Int> = List(81) { 0 },
    val entries: List<Int> = List(81) { 0 },
    val notes: List<Int> = List(81) { 0 },
    val difficulty: Difficulty = Difficulty.Easy,
    val selected: Int? = null,
    val notesMode: Boolean = false,
    val mistakes: Int = 0,
    val hintsUsed: Int = 0,
    val adHints: Int = 0,
    val elapsedMs: Long = 0,
    val paused: Boolean = false,
    val completed: Boolean = false,
    val isDaily: Boolean = false,
    val dailyDate: String? = null,
    val practice: Boolean = false,
    val seed: Long = 0,
    val conflicts: Set<Int> = emptySet(),
    val canUndo: Boolean = false,
    val canRedo: Boolean = false,
)

data class GameResult(
    val elapsedMs: Long,
    val mistakes: Int,
    val hintsUsed: Int,
    val difficulty: Difficulty,
    val isDaily: Boolean,
)

sealed interface StartRequest {
    data object Continue : StartRequest
    data object Daily : StartRequest
    data class New(val difficulty: Difficulty, val practice: Boolean) : StartRequest
}

private data class HistoryEntry(val entries: List<Int>, val notes: List<Int>, val mistakes: Int)

class AppViewModel(application: Application) : AndroidViewModel(application) {
    private val app = application as SudokuApp
    private val store = app.store
    val premium = app.premium
    val ads = app.ads
    val connectivity = app.connectivity

    private val _settings = MutableStateFlow(store.loadSettings())
    val settings: StateFlow<Settings> = _settings.asStateFlow()
    val tr: StateFlow<Tr> = _settings.map { Tr(it.lang) }
        .stateIn(viewModelScope, SharingStarted.Eagerly, Tr(_settings.value.lang))

    private val _stats = MutableStateFlow(store.loadStats())
    val stats: StateFlow<Stats> = _stats.asStateFlow()

    private val _saved = MutableStateFlow(validSaved())
    val saved: StateFlow<SavedGame?> = _saved.asStateFlow()

    private val _dailyDone = MutableStateFlow(todayDateStr() in store.dailyDone())
    val dailyDone: StateFlow<Boolean> = _dailyDone.asStateFlow()

    private val _game = MutableStateFlow(GameUi())
    val game: StateFlow<GameUi> = _game.asStateFlow()

    var lastResult: GameResult? = null
        private set

    private var solution: List<Int> = List(81) { 0 }
    private val undoStack = ArrayDeque<HistoryEntry>()
    private val redoStack = ArrayDeque<HistoryEntry>()
    private var timerJob: Job? = null
    private var tickAnchor: Long? = null

    init {
        viewModelScope.launch {
            premium.isPremium.collect { isPremium -> if (!isPremium) ads.init() }
        }
    }

    // ---------- settings & stats ----------

    fun updateSettings(transform: (Settings) -> Settings) {
        _settings.update(transform)
        store.saveSettings(_settings.value)
    }

    fun resetStats() {
        _stats.value = Stats()
        store.saveStats(_stats.value)
    }

    fun refreshHome() {
        _saved.value = validSaved()
        _dailyDone.value = todayDateStr() in store.dailyDone()
    }

    private fun validSaved(): SavedGame? {
        val g = store.loadGame() ?: return null
        if (g.puzzle.size != 81 || g.entries.size != 81) return null
        return g
    }

    // ---------- starting ----------

    /** Starts or restores a game. Returns false when there is nothing to continue. */
    fun start(request: StartRequest): Boolean {
        stopTimer()
        undoStack.clear(); redoStack.clear()
        when (request) {
            StartRequest.Continue -> {
                val snap = validSaved() ?: return false
                _game.value = GameUi(loading = true)
                viewModelScope.launch {
                    val sol = withContext(Dispatchers.Default) { Solver.solve(snap.puzzle.toIntArray()) }
                    if (sol == null) {
                        store.saveGame(null); _saved.value = null
                        return@launch
                    }
                    solution = sol.toList()
                    _game.value = GameUi(
                        loading = false,
                        puzzle = snap.puzzle,
                        entries = snap.entries,
                        notes = if (snap.notes.size == 81) snap.notes else List(81) { 0 },
                        difficulty = snap.difficulty,
                        mistakes = snap.mistakes,
                        hintsUsed = snap.hintsUsed,
                        adHints = snap.adHints,
                        elapsedMs = snap.elapsedMs,
                        isDaily = snap.isDaily,
                        dailyDate = snap.dailyDate,
                        practice = snap.practice,
                        seed = snap.seed,
                    ).withDerived()
                    startTimer()
                }
            }
            StartRequest.Daily -> generate(dailyDifficulty(), daily = true, practice = false)
            is StartRequest.New -> generate(request.difficulty, daily = false, practice = request.practice)
        }
        return true
    }

    private fun generate(difficulty: Difficulty, daily: Boolean, practice: Boolean) {
        val date = if (daily) todayDateStr() else null
        val seed = date?.let { seedFromDate(it) } ?: (System.nanoTime() and 0xFFFFFFFFL)
        _game.value = GameUi(loading = true, difficulty = difficulty, isDaily = daily)
        viewModelScope.launch {
            val p = withContext(Dispatchers.Default) { Generator.generate(difficulty, SeededRandom(seed)) }
            solution = p.solution.toList()
            _game.value = GameUi(
                loading = false,
                puzzle = p.puzzle.toList(),
                entries = p.puzzle.toList(),
                difficulty = difficulty,
                isDaily = daily,
                dailyDate = date,
                practice = practice,
                seed = seed,
            ).withDerived()
            _stats.update { it.recordStart(difficulty) }
            store.saveStats(_stats.value)
            persist()
            startTimer()
        }
    }

    // ---------- timer ----------

    private fun startTimer() {
        timerJob?.cancel()
        tickAnchor = SystemClock.elapsedRealtime()
        timerJob = viewModelScope.launch {
            var ticks = 0
            while (isActive) {
                delay(1000)
                accumulate()
                if (++ticks % 5 == 0) persist()
            }
        }
    }

    private fun accumulate() {
        val anchor = tickAnchor ?: return
        val now = SystemClock.elapsedRealtime()
        tickAnchor = now
        _game.update { it.copy(elapsedMs = (it.elapsedMs + (now - anchor)).coerceAtMost(24 * 3600 * 1000L)) }
    }

    private fun stopTimer() {
        accumulate()
        tickAnchor = null
        timerJob?.cancel()
        timerJob = null
    }

    fun pause() {
        val g = _game.value
        if (g.loading || g.completed || g.paused) return
        stopTimer()
        _game.update { it.copy(paused = true) }
        persist()
    }

    fun resume() {
        val g = _game.value
        if (g.loading || g.completed || !g.paused || mistakeLimitHit()) return
        _game.update { it.copy(paused = false) }
        startTimer()
    }

    /** Called when the app goes to the background. */
    fun onBackground() {
        if (timerJob != null) stopTimer()
        persist()
    }

    fun onForeground() {
        val g = _game.value
        if (!g.loading && !g.completed && !g.paused && !mistakeLimitHit() && timerJob == null) startTimer()
    }

    // ---------- moves ----------

    fun maxMistakes(): Int? {
        val s = _settings.value
        return if (s.mistakeLimit && !_game.value.practice) s.maxMistakes else null
    }

    fun mistakeLimitHit(): Boolean {
        val max = maxMistakes() ?: return false
        return _game.value.mistakes >= max
    }

    private fun canPlay(): Boolean {
        val g = _game.value
        return !g.loading && !g.completed && !g.paused && !mistakeLimitHit()
    }

    fun select(i: Int?) {
        if (!canPlay() && i != null) return
        _game.update { it.copy(selected = i) }
    }

    fun toggleNotesMode() = _game.update { it.copy(notesMode = !it.notesMode) }
    fun exitNotesMode() = _game.update { it.copy(notesMode = false) }

    private fun snapshot() {
        val g = _game.value
        undoStack.addLast(HistoryEntry(g.entries, g.notes, g.mistakes))
        if (undoStack.size > 200) undoStack.removeFirst()
        redoStack.clear()
    }

    sealed interface MoveResult {
        data object None : MoveResult
        data object Placed : MoveResult
        data object Mistake : MoveResult
        data object Note : MoveResult
    }

    fun enterDigit(d: Int): MoveResult {
        val g = _game.value
        val i = g.selected ?: return MoveResult.None
        if (!canPlay() || g.puzzle[i] != 0 || d !in 1..9) return MoveResult.None
        if (g.notesMode) {
            if (g.entries[i] != 0) return MoveResult.None
            snapshot()
            val notes = g.notes.toMutableList().also { it[i] = it[i] xor (1 shl (d - 1)) }
            _game.value = g.copy(notes = notes).withDerived()
            persist()
            return MoveResult.Note
        }
        if (g.entries[i] == d) return MoveResult.None
        snapshot()
        val entries = g.entries.toMutableList().also { it[i] = d }
        val notes = g.notes.toMutableList().also { it[i] = 0 }
        // Placing a correct digit also clears that digit from peers' notes.
        if (solution[i] == d) for (p in peers(i)) notes[p] = notes[p] and (1 shl (d - 1)).inv()
        val wrong = solution[i] != d
        _game.value = g.copy(entries = entries, notes = notes, mistakes = g.mistakes + if (wrong) 1 else 0).withDerived()
        checkCompletion()
        if (wrong && mistakeLimitHit()) {
            stopTimer()
            _game.update { it.copy(paused = true) }
        }
        persist()
        return if (wrong) MoveResult.Mistake else MoveResult.Placed
    }

    fun erase(): Boolean {
        val g = _game.value
        val i = g.selected ?: return false
        if (!canPlay() || g.puzzle[i] != 0) return false
        if (g.notesMode) {
            if (g.notes[i] == 0) return false
            snapshot()
            _game.value = g.copy(notes = g.notes.toMutableList().also { it[i] = 0 }).withDerived()
        } else {
            if (g.entries[i] == 0 && g.notes[i] == 0) return false
            snapshot()
            _game.value = g.copy(
                entries = g.entries.toMutableList().also { it[i] = 0 },
                notes = g.notes.toMutableList().also { it[i] = 0 },
            ).withDerived()
        }
        persist()
        return true
    }

    fun hintsRemaining(isPremium: Boolean): Int? {
        if (isPremium) return null
        val g = _game.value
        return (FREE_HINTS_PER_GAME + g.adHints - g.hintsUsed).coerceAtLeast(0)
    }

    fun grantAdHint() {
        _game.update { it.copy(adHints = it.adHints + 1) }
        persist()
    }

    /** Places the solution digit in the selected (or first empty) cell. */
    fun hint(): Boolean {
        val g = _game.value
        if (!canPlay()) return false
        var target = g.selected
        if (target == null || g.puzzle[target] != 0 || g.entries[target] == solution[target]) {
            target = (0 until 81).firstOrNull { g.puzzle[it] == 0 && g.entries[it] != solution[it] }
        }
        val i = target ?: return false
        snapshot()
        val entries = g.entries.toMutableList().also { it[i] = solution[i] }
        val notes = g.notes.toMutableList().also { it[i] = 0 }
        for (p in peers(i)) notes[p] = notes[p] and (1 shl (solution[i] - 1)).inv()
        _game.value = g.copy(entries = entries, notes = notes, hintsUsed = g.hintsUsed + 1, selected = i, notesMode = false).withDerived()
        checkCompletion()
        persist()
        return true
    }

    fun undo() {
        val g = _game.value
        if (g.completed || mistakeLimitHit()) return
        val prev = undoStack.removeLastOrNull() ?: return
        redoStack.addLast(HistoryEntry(g.entries, g.notes, g.mistakes))
        _game.value = g.copy(entries = prev.entries, notes = prev.notes, mistakes = prev.mistakes, notesMode = false).withDerived()
        persist()
    }

    fun redo() {
        val g = _game.value
        if (g.completed || mistakeLimitHit()) return
        val next = redoStack.removeLastOrNull() ?: return
        undoStack.addLast(HistoryEntry(g.entries, g.notes, g.mistakes))
        _game.value = g.copy(entries = next.entries, notes = next.notes, mistakes = next.mistakes, notesMode = false).withDerived()
        persist()
    }

    fun restart() {
        stopTimer()
        undoStack.clear(); redoStack.clear()
        _game.update {
            it.copy(
                entries = it.puzzle, notes = List(81) { 0 }, mistakes = 0, hintsUsed = 0, adHints = 0,
                elapsedMs = 0, paused = false, completed = false, selected = null, notesMode = false,
            ).withDerived()
        }
        persist()
        startTimer()
    }

    private fun checkCompletion() {
        val g = _game.value
        if (g.completed) return
        val board = g.entries.toIntArray()
        if (!Solver.isSolved(board)) return
        stopTimer()
        val done = _game.value
        _game.value = done.copy(completed = true, paused = true, selected = null)
        val today = done.dailyDate ?: todayDateStr()
        _stats.update { it.recordCompletion(done.difficulty, done.elapsedMs, done.hintsUsed, done.isDaily, today) }
        store.saveStats(_stats.value)
        if (done.isDaily && done.dailyDate != null) store.markDailyDone(done.dailyDate)
        store.saveGame(null)
        lastResult = GameResult(done.elapsedMs, done.mistakes, done.hintsUsed, done.difficulty, done.isDaily)
        refreshHome()
    }

    private fun persist() {
        val g = _game.value
        if (g.loading || g.completed) return
        store.saveGame(
            SavedGame(
                puzzle = g.puzzle, entries = g.entries, notes = g.notes, difficulty = g.difficulty,
                elapsedMs = g.elapsedMs, mistakes = g.mistakes, hintsUsed = g.hintsUsed, adHints = g.adHints,
                isDaily = g.isDaily, dailyDate = g.dailyDate, practice = g.practice, seed = g.seed,
            )
        )
    }

    private fun GameUi.withDerived(): GameUi {
        val full = IntArray(81) { entries[it].takeIf { v -> v != 0 } ?: puzzle[it] }
        return copy(conflicts = Solver.findConflicts(full), canUndo = undoStack.isNotEmpty(), canRedo = redoStack.isNotEmpty())
    }

    private fun peers(i: Int): List<Int> {
        val r = Solver.rowOf(i); val c = Solver.colOf(i); val b = Solver.boxOf(i)
        return (0 until 81).filter { it != i && (Solver.rowOf(it) == r || Solver.colOf(it) == c || Solver.boxOf(it) == b) }
    }

    override fun onCleared() {
        persist()
        super.onCleared()
    }
}
