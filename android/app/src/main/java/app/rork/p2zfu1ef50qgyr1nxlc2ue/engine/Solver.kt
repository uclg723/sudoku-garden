package app.rork.p2zfu1ef50qgyr1nxlc2ue.engine

import kotlinx.serialization.Serializable

@Serializable
enum class Difficulty(val key: String) {
    Easy("easy"), Medium("medium"), Hard("hard"), Expert("expert");

    companion object {
        fun fromKey(key: String?): Difficulty = entries.firstOrNull { it.key == key } ?: Easy
    }
}

/** Backtracking solver with row/column/box bitmasks (port of solver.ts). */
object Solver {
    private const val N = 81
    private const val UNIT = 9
    const val ALL = 0x1ff

    fun rowOf(i: Int) = i / UNIT
    fun colOf(i: Int) = i % UNIT
    fun boxOf(i: Int) = (i / UNIT / 3) * 3 + (i % UNIT) / 3

    private class Masks(val rows: IntArray, val cols: IntArray, val boxes: IntArray)

    private fun masks(board: IntArray): Masks {
        val m = Masks(IntArray(UNIT), IntArray(UNIT), IntArray(UNIT))
        for (i in 0 until N) {
            val v = board[i]
            if (v == 0) continue
            val bit = 1 shl (v - 1)
            m.rows[rowOf(i)] = m.rows[rowOf(i)] or bit
            m.cols[colOf(i)] = m.cols[colOf(i)] or bit
            m.boxes[boxOf(i)] = m.boxes[boxOf(i)] or bit
        }
        return m
    }

    private fun hasInitialConflict(board: IntArray): Boolean {
        val rows = IntArray(UNIT); val cols = IntArray(UNIT); val boxes = IntArray(UNIT)
        for (i in 0 until N) {
            val v = board[i]
            if (v == 0) continue
            val bit = 1 shl (v - 1)
            val r = rowOf(i); val c = colOf(i); val b = boxOf(i)
            if ((rows[r] or cols[c] or boxes[b]) and bit != 0) return true
            rows[r] = rows[r] or bit; cols[c] = cols[c] or bit; boxes[b] = boxes[b] or bit
        }
        return false
    }

    private fun pickEmptyCell(board: IntArray, m: Masks): Int {
        var best = -1
        var bestCount = 10
        for (i in 0 until N) {
            if (board[i] != 0) continue
            val used = m.rows[rowOf(i)] or m.cols[colOf(i)] or m.boxes[boxOf(i)]
            val count = Integer.bitCount(ALL and used.inv())
            if (count < bestCount) {
                bestCount = count
                best = i
                if (count <= 1) return best
            }
        }
        return best
    }

    private fun backtrack(board: IntArray, m: Masks): Boolean {
        val i = pickEmptyCell(board, m)
        if (i == -1) return true
        val r = rowOf(i); val c = colOf(i); val b = boxOf(i)
        val candidates = ALL and (m.rows[r] or m.cols[c] or m.boxes[b]).inv()
        for (d in 1..9) {
            val bit = 1 shl (d - 1)
            if (candidates and bit == 0) continue
            board[i] = d
            m.rows[r] = m.rows[r] or bit; m.cols[c] = m.cols[c] or bit; m.boxes[b] = m.boxes[b] or bit
            if (backtrack(board, m)) return true
            board[i] = 0
            m.rows[r] = m.rows[r] and bit.inv(); m.cols[c] = m.cols[c] and bit.inv(); m.boxes[b] = m.boxes[b] and bit.inv()
        }
        return false
    }

    fun solve(board: IntArray): IntArray? {
        if (hasInitialConflict(board)) return null
        val copy = board.copyOf()
        return if (backtrack(copy, masks(copy))) copy else null
    }

    fun countSolutions(board: IntArray, limit: Int = 2): Int {
        if (hasInitialConflict(board)) return 0
        val work = board.copyOf()
        val m = masks(work)
        var count = 0
        fun rec() {
            if (count >= limit) return
            val i = pickEmptyCell(work, m)
            if (i == -1) { count++; return }
            val r = rowOf(i); val c = colOf(i); val b = boxOf(i)
            val candidates = ALL and (m.rows[r] or m.cols[c] or m.boxes[b]).inv()
            for (d in 1..9) {
                if (count >= limit) return
                val bit = 1 shl (d - 1)
                if (candidates and bit == 0) continue
                work[i] = d
                m.rows[r] = m.rows[r] or bit; m.cols[c] = m.cols[c] or bit; m.boxes[b] = m.boxes[b] or bit
                rec()
                work[i] = 0
                m.rows[r] = m.rows[r] and bit.inv(); m.cols[c] = m.cols[c] and bit.inv(); m.boxes[b] = m.boxes[b] and bit.inv()
            }
        }
        rec()
        return count
    }

    fun hasUniqueSolution(board: IntArray): Boolean = countSolutions(board, 2) == 1

    fun isSolved(board: IntArray): Boolean {
        if (board.size != N) return false
        if (board.any { it !in 1..9 }) return false
        val m = masks(board)
        for (u in 0 until UNIT) {
            if (m.rows[u] != ALL || m.cols[u] != ALL || m.boxes[u] != ALL) return false
        }
        return true
    }

    /** Indices of filled cells that clash with another filled cell. */
    fun findConflicts(board: IntArray): Set<Int> {
        val out = HashSet<Int>()
        for (u in 0 until UNIT) {
            val row = HashMap<Int, MutableList<Int>>()
            val col = HashMap<Int, MutableList<Int>>()
            val box = HashMap<Int, MutableList<Int>>()
            for (k in 0 until UNIT) {
                val ri = u * 9 + k
                val ci = k * 9 + u
                val bi = (u / 3) * 27 + (u % 3) * 3 + (k / 3) * 9 + (k % 3)
                if (board[ri] != 0) row.getOrPut(board[ri]) { mutableListOf() }.add(ri)
                if (board[ci] != 0) col.getOrPut(board[ci]) { mutableListOf() }.add(ci)
                if (board[bi] != 0) box.getOrPut(board[bi]) { mutableListOf() }.add(bi)
            }
            for (map in listOf(row, col, box)) for (l in map.values) if (l.size > 1) out.addAll(l)
        }
        return out
    }

    fun isValidPuzzle(board: IntArray): Boolean =
        board.size == N && board.all { it in 0..9 } && findConflicts(board).isEmpty()
}
