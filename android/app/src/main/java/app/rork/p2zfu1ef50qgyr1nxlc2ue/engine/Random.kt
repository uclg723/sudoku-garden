package app.rork.p2zfu1ef50qgyr1nxlc2ue.engine

import java.util.Calendar
import java.util.Locale

/**
 * Seeded PRNG (mulberry32), bit-for-bit identical to the web version so the
 * daily challenge produces the same puzzle on every platform.
 */
class SeededRandom(seed: Long) {
    private var state: Int = seed.toInt()

    /** Next 32-bit unsigned int, returned as a non-negative Long. */
    fun nextUint(): Long {
        state += 0x6d2b79f5
        var t = state
        t = (t xor (t ushr 15)) * (t or 1)
        t = t xor (t + (t xor (t ushr 7)) * (t or 61))
        return (t xor (t ushr 14)).toLong() and 0xFFFFFFFFL
    }

    /** Integer in [min, max] inclusive. */
    fun nextInt(min: Int, max: Int): Int {
        if (max < min) return min
        return min + (nextUint() % (max - min + 1).toLong()).toInt()
    }

    /** Fisher–Yates shuffle in place. */
    fun <T> shuffle(list: MutableList<T>): MutableList<T> {
        for (i in list.size - 1 downTo 1) {
            val j = nextInt(0, i)
            val tmp = list[i]
            list[i] = list[j]
            list[j] = tmp
        }
        return list
    }

    fun shuffle(arr: IntArray): IntArray {
        for (i in arr.size - 1 downTo 1) {
            val j = nextInt(0, i)
            val tmp = arr[i]
            arr[i] = arr[j]
            arr[j] = tmp
        }
        return arr
    }
}

/** FNV-1a hash of a YYYY-MM-DD string, same as the web `seedFromDate`. */
fun seedFromDate(dateStr: String): Long {
    var h = 2166136261L.toInt()
    for (ch in dateStr) {
        h = h xor ch.code
        h *= 16777619
    }
    return h.toLong() and 0xFFFFFFFFL
}

/** Today's date as YYYY-MM-DD (local time). */
fun todayDateStr(): String {
    val c = Calendar.getInstance()
    return String.format(
        Locale.US, "%04d-%02d-%02d",
        c.get(Calendar.YEAR), c.get(Calendar.MONTH) + 1, c.get(Calendar.DAY_OF_MONTH),
    )
}

/** Days since epoch for a YYYY-MM-DD string (UTC), or null if malformed. */
fun epochDay(dateStr: String): Long? {
    val parts = dateStr.split("-").mapNotNull { it.toIntOrNull() }
    if (parts.size != 3) return null
    val c = Calendar.getInstance(java.util.TimeZone.getTimeZone("UTC"))
    c.clear()
    c.set(parts[0], parts[1] - 1, parts[2])
    return c.timeInMillis / 86_400_000L
}

/** Daily difficulty: medium on even day-of-year, hard on odd (matches web). */
fun dailyDifficulty(): Difficulty =
    if (Calendar.getInstance().get(Calendar.DAY_OF_YEAR) % 2 == 0) Difficulty.Medium else Difficulty.Hard
