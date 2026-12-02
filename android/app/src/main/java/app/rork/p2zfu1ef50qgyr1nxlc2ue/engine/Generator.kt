package app.rork.p2zfu1ef50qgyr1nxlc2ue.engine

/** Puzzle generator (port of generator.ts; same RNG call order as the web). */
object Generator {
    private const val N = 81
    private const val MAX_ATTEMPTS = 300

    class Puzzle(val puzzle: IntArray, val solution: IntArray)

    private fun clueRange(d: Difficulty): IntRange = when (d) {
        Difficulty.Easy -> 38..45
        Difficulty.Medium -> 30..35
        Difficulty.Hard -> 22..31
        Difficulty.Expert -> 17..28
    }

    private fun tierRange(d: Difficulty): IntRange = when (d) {
        Difficulty.Easy -> 1..1
        Difficulty.Medium -> 1..2
        Difficulty.Hard -> 2..3
        Difficulty.Expert -> 3..4
    }

    private fun fullBoard(rng: SeededRandom): IntArray {
        val board = IntArray(N)
        val rows = IntArray(9); val cols = IntArray(9); val boxes = IntArray(9)
        fun fill(i: Int): Boolean {
            if (i == N) return true
            val r = i / 9; val c = i % 9; val b = (r / 3) * 3 + c / 3
            val candidates = Solver.ALL and (rows[r] or cols[c] or boxes[b]).inv()
            if (candidates == 0) return false
            val order = ArrayList<Int>()
            for (d in 1..9) if (candidates and (1 shl (d - 1)) != 0) order.add(d)
            rng.shuffle(order)
            for (d in order) {
                val bit = 1 shl (d - 1)
                board[i] = d
                rows[r] = rows[r] or bit; cols[c] = cols[c] or bit; boxes[b] = boxes[b] or bit
                if (fill(i + 1)) return true
                board[i] = 0
                rows[r] = rows[r] and bit.inv(); cols[c] = cols[c] and bit.inv(); boxes[b] = boxes[b] and bit.inv()
            }
            return false
        }
        fill(0)
        return board
    }

    fun generate(difficulty: Difficulty, rng: SeededRandom): Puzzle {
        val tiers = tierRange(difficulty)
        val maxClues = clueRange(difficulty).last
        var best: Puzzle? = null
        var bestScore = Int.MAX_VALUE
        repeat(MAX_ATTEMPTS) {
            val candidate = candidate(difficulty, rng)
            val clues = candidate.puzzle.count { it != 0 }
            val tier = Grader.grade(candidate.puzzle)
            if (tier in tiers && clues <= maxClues) return candidate
            val score = if (tier > tiers.last) 100 + tier else tiers.first - tier
            if (best == null || score < bestScore) { best = candidate; bestScore = score }
        }
        return best!!
    }

    private fun candidate(difficulty: Difficulty, rng: SeededRandom): Puzzle {
        val solution = fullBoard(rng)
        val puzzle = solution.copyOf()
        val range = clueRange(difficulty)
        val target = rng.nextInt(range.first, range.last)
        val order = rng.shuffle(IntArray(N) { it })
        var clues = N
        val tried = HashSet<Int>()
        for (i in order) {
            if (clues <= target) break
            if (i in tried) continue
            if (puzzle[i] == 0) continue
            val m = N - 1 - i
            val removeBoth = i != m && puzzle[m] != 0
            val snapshot = puzzle.copyOf()
            puzzle[i] = 0
            if (removeBoth) puzzle[m] = 0
            if (Solver.countSolutions(puzzle, 2) == 1) {
                clues -= if (removeBoth) 2 else 1
                tried.add(i); tried.add(m)
            } else {
                snapshot.copyInto(puzzle)
                tried.add(i)
            }
        }
        if (!Solver.isValidPuzzle(puzzle) || !Solver.hasUniqueSolution(puzzle)) return Samples.fallback()
        val verify = Solver.solve(puzzle)
        if (verify == null || !verify.contentEquals(solution)) return Samples.fallback()
        return Puzzle(puzzle, solution)
    }
}

/** Pre-verified fallback puzzles (from samples.ts). */
object Samples {
    private val PUZZLE = intArrayOf(
        5, 3, 0, 0, 7, 0, 0, 0, 0,
        6, 0, 0, 1, 9, 5, 0, 0, 0,
        0, 9, 8, 0, 0, 0, 0, 6, 0,
        8, 0, 0, 0, 6, 0, 0, 0, 3,
        4, 0, 0, 8, 0, 3, 0, 0, 1,
        7, 0, 0, 0, 2, 0, 0, 0, 6,
        0, 6, 0, 0, 0, 0, 2, 8, 0,
        0, 0, 0, 4, 1, 9, 0, 0, 5,
        0, 0, 0, 0, 8, 0, 0, 7, 9,
    )
    private val SOLUTION = intArrayOf(
        5, 3, 4, 6, 7, 8, 9, 1, 2,
        6, 7, 2, 1, 9, 5, 3, 4, 8,
        1, 9, 8, 3, 4, 2, 5, 6, 7,
        8, 5, 9, 7, 6, 1, 4, 2, 3,
        4, 2, 6, 8, 5, 3, 7, 9, 1,
        7, 1, 3, 9, 2, 4, 8, 5, 6,
        9, 6, 1, 5, 3, 7, 2, 8, 4,
        2, 8, 7, 4, 1, 9, 6, 3, 5,
        3, 4, 5, 2, 8, 6, 1, 7, 9,
    )

    fun fallback(): Generator.Puzzle = Generator.Puzzle(PUZZLE.copyOf(), SOLUTION.copyOf())
}
