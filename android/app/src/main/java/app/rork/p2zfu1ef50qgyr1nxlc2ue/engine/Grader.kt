package app.rork.p2zfu1ef50qgyr1nxlc2ue.engine

/**
 * Human-style difficulty grader (port of grader.ts). Must stay behaviourally
 * identical to the web version so generated daily puzzles match.
 *
 * Tier 1: singles. Tier 2: intersections, pairs. Tier 3: triples, X-Wing,
 * Swordfish. Tier 4: anything beyond.
 */
object Grader {
    private const val ALL = 0x1ff

    private val ROWS: List<IntArray> = List(9) { u -> IntArray(9) { k -> u * 9 + k } }
    private val COLS: List<IntArray> = List(9) { u -> IntArray(9) { k -> k * 9 + u } }
    private val BOXES: List<IntArray> = List(9) { u ->
        val br = (u / 3) * 3
        val bc = (u % 3) * 3
        IntArray(9) { k -> (br + k / 3) * 9 + bc + (k % 3) }
    }
    private val UNITS: List<IntArray> = ROWS + COLS + BOXES
    private val PEERS: List<IntArray> = List(81) { i ->
        val r = i / 9; val c = i % 9; val b = (r / 3) * 3 + c / 3
        val set = LinkedHashSet<Int>()
        ROWS[r].forEach { set.add(it) }
        COLS[c].forEach { set.add(it) }
        BOXES[b].forEach { set.add(it) }
        set.remove(i)
        set.toIntArray()
    }

    private fun bitOf(d: Int) = 1 shl (d - 1)
    private fun digitOf(bit: Int) = 31 - Integer.numberOfLeadingZeros(bit) + 1
    private fun pop(x: Int) = Integer.bitCount(x)

    private class State(board: IntArray) {
        val values = board.copyOf()
        val cands = IntArray(81)

        init {
            for (i in 0 until 81) {
                if (values[i] != 0) continue
                var used = 0
                for (p in PEERS[i]) if (values[p] != 0) used = used or bitOf(values[p])
                cands[i] = ALL and used.inv()
            }
        }

        fun place(i: Int, d: Int) {
            values[i] = d
            cands[i] = 0
            val bit = bitOf(d)
            for (p in PEERS[i]) cands[p] = cands[p] and bit.inv()
        }

        fun solved() = values.all { it != 0 }
        fun broken(): Boolean {
            for (i in 0 until 81) if (values[i] == 0 && cands[i] == 0) return true
            return false
        }

        fun eliminate(i: Int, mask: Int): Boolean {
            if (values[i] != 0 || cands[i] and mask == 0) return false
            cands[i] = cands[i] and mask.inv()
            return true
        }
    }

    private fun nakedSingle(s: State): Boolean {
        for (i in 0 until 81) {
            if (s.values[i] == 0 && pop(s.cands[i]) == 1) {
                s.place(i, digitOf(s.cands[i])); return true
            }
        }
        return false
    }

    private fun hiddenSingle(s: State): Boolean {
        for (unit in UNITS) {
            for (d in 1..9) {
                val bit = bitOf(d)
                var spot = -1
                var count = 0
                for (i in unit) {
                    if (s.values[i] == d) { count = -1; break }
                    if (s.cands[i] and bit != 0) { count++; spot = i }
                }
                if (count == 1) { s.place(spot, d); return true }
            }
        }
        return false
    }

    private fun intersections(s: State): Boolean {
        var changed = false
        for (b in 0 until 9) {
            val box = BOXES[b]
            for (d in 1..9) {
                val bit = bitOf(d)
                val spots = box.filter { s.cands[it] and bit != 0 }
                if (spots.size < 2) continue
                val rows = spots.map { it / 9 }.toSet()
                val cols = spots.map { it % 9 }.toSet()
                if (rows.size == 1) {
                    val r = spots[0] / 9
                    for (i in ROWS[r]) if (!box.contains(i) && s.eliminate(i, bit)) changed = true
                }
                if (cols.size == 1) {
                    val c = spots[0] % 9
                    for (i in COLS[c]) if (!box.contains(i) && s.eliminate(i, bit)) changed = true
                }
            }
        }
        if (changed) return true
        for (line in ROWS + COLS) {
            for (d in 1..9) {
                val bit = bitOf(d)
                val spots = line.filter { s.cands[it] and bit != 0 }
                if (spots.size < 2) continue
                val boxIds = spots.map { ((it / 9) / 3) * 3 + (it % 9) / 3 }.toSet()
                if (boxIds.size != 1) continue
                val box = BOXES[boxIds.first()]
                for (i in box) if (!line.contains(i) && s.eliminate(i, bit)) changed = true
            }
        }
        return changed
    }

    private fun nakedSubset(s: State, n: Int): Boolean {
        var changed = false
        for (unit in UNITS) {
            val open = unit.filter { s.values[it] == 0 && pop(s.cands[it]) <= n }
            for (combo in combinations(open, n)) {
                var mask = 0
                for (i in combo) mask = mask or s.cands[i]
                if (pop(mask) != n) continue
                for (i in unit) {
                    if (combo.contains(i)) continue
                    if (s.eliminate(i, mask)) changed = true
                }
                if (changed) return true
            }
        }
        return changed
    }

    private fun hiddenSubset(s: State, n: Int): Boolean {
        for (unit in UNITS) {
            val digits = ArrayList<Int>()
            val where = HashMap<Int, List<Int>>()
            for (d in 1..9) {
                val spots = unit.filter { s.cands[it] and bitOf(d) != 0 }
                if (spots.size in 2..n) { digits.add(d); where[d] = spots }
            }
            for (combo in combinations(digits, n)) {
                val cells = LinkedHashSet<Int>()
                for (d in combo) cells.addAll(where.getValue(d))
                if (cells.size != n) continue
                var keep = 0
                for (d in combo) keep = keep or bitOf(d)
                var changed = false
                for (i in cells) if (s.eliminate(i, ALL and keep.inv())) changed = true
                if (changed) return true
            }
        }
        return false
    }

    private class Line(val idx: Int, val pos: Int)

    private fun fish(s: State, n: Int): Boolean {
        for ((bases, covers) in listOf(ROWS to COLS, COLS to ROWS)) {
            for (d in 1..9) {
                val bit = bitOf(d)
                val lines = ArrayList<Line>()
                for (u in 0 until 9) {
                    var pos = 0
                    var cnt = 0
                    for (k in 0 until 9) {
                        if (s.cands[bases[u][k]] and bit != 0) { pos = pos or (1 shl k); cnt++ }
                    }
                    if (cnt in 2..n) lines.add(Line(u, pos))
                }
                for (combo in combinations(lines, n)) {
                    var pos = 0
                    for (l in combo) pos = pos or l.pos
                    if (pop(pos) != n) continue
                    val baseIdx = combo.map { it.idx }.toSet()
                    var changed = false
                    for (k in 0 until 9) {
                        if (pos and (1 shl k) == 0) continue
                        for (u in 0 until 9) {
                            if (u in baseIdx) continue
                            if (s.eliminate(covers[k][u], bit)) changed = true
                        }
                    }
                    if (changed) return true
                }
            }
        }
        return false
    }

    private fun <T> combinations(items: List<T>, n: Int): List<List<T>> {
        val out = ArrayList<List<T>>()
        val acc = ArrayList<T>()
        fun pick(start: Int) {
            if (acc.size == n) { out.add(ArrayList(acc)); return }
            for (i in start until items.size) {
                acc.add(items[i]); pick(i + 1); acc.removeAt(acc.size - 1)
            }
        }
        pick(0)
        return out
    }

    /** Hardest technique tier (1–4) the puzzle needs. */
    fun grade(board: IntArray): Int {
        val s = State(board)
        var tier = 1
        while (!s.solved()) {
            if (s.broken()) return 4
            if (nakedSingle(s) || hiddenSingle(s)) continue
            if (intersections(s) || nakedSubset(s, 2) || hiddenSubset(s, 2)) {
                if (tier < 2) tier = 2
                continue
            }
            if (nakedSubset(s, 3) || hiddenSubset(s, 3) || fish(s, 2) || fish(s, 3)) {
                if (tier < 3) tier = 3
                continue
            }
            return 4
        }
        return tier
    }
}
