package app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.components

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.runtime.withFrameNanos
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.rotate
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.min
import kotlin.math.sin
import kotlin.random.Random

enum class CelebrationMode { Fireworks, Bloom }

private val FireworkColors = listOf(
    Color(0xFFF6C453), Color(0xFFF08A5D), Color(0xFFE85D75), Color(0xFF7FC8A9), Color(0xFF8DB4E2), Color(0xFFFFF1C1),
)
private val PetalColors = listOf(
    Color(0xFFF4A6B8), Color(0xFFF7C59F), Color(0xFFE8A0BF), Color(0xFFFFD6A5), Color(0xFFC3B1E1), Color(0xFFF9E79F),
)

private class Spark(val x: Float, val y: Float, val vx: Float, val vy: Float, val color: Color, val born: Float)
private class Burst(val time: Float, val x: Float, val y: Float, val color: Color, val count: Int)
private class Flower(
    val x: Float, val height: Float, val delay: Float, val petals: Int, val color: Color,
    val size: Float, val sway: Float, val leafSide: Float,
)

/** Fireworks for fast finishes, a blooming garden otherwise. Runs ~6s of bursts, flowers stay. */
@Composable
fun Celebration(mode: CelebrationMode, stemColor: Color, modifier: Modifier = Modifier) {
    var time by remember { mutableFloatStateOf(0f) }
    var start by remember { mutableLongStateOf(0L) }
    val seed = remember { Random.nextInt() }

    LaunchedEffect(Unit) {
        while (true) {
            withFrameNanos { now ->
                if (start == 0L) start = now
                time = (now - start) / 1_000_000_000f
            }
        }
    }

    val bursts = remember(seed) {
        val r = Random(seed)
        List(14) { i ->
            Burst(
                time = i * 0.42f + r.nextFloat() * 0.25f,
                x = 0.12f + r.nextFloat() * 0.76f,
                y = 0.10f + r.nextFloat() * 0.38f,
                color = FireworkColors[r.nextInt(FireworkColors.size)],
                count = 26 + r.nextInt(14),
            )
        }
    }
    val flowers = remember(seed) {
        val r = Random(seed)
        List(13) { i ->
            Flower(
                x = (i + 0.5f) / 13f + (r.nextFloat() - 0.5f) * 0.05f,
                height = 0.14f + r.nextFloat() * 0.22f,
                delay = r.nextFloat() * 1.4f,
                petals = 5 + r.nextInt(3),
                color = PetalColors[r.nextInt(PetalColors.size)],
                size = 0.75f + r.nextFloat() * 0.6f,
                sway = r.nextFloat() * 6.28f,
                leafSide = if (r.nextBoolean()) 1f else -1f,
            )
        }
    }

    Canvas(modifier.fillMaxSize()) {
        when (mode) {
            CelebrationMode.Fireworks -> drawFireworks(time, bursts, seed)
            CelebrationMode.Bloom -> drawBloom(time, flowers, stemColor)
        }
    }
}

private fun DrawScope.drawFireworks(t: Float, bursts: List<Burst>, seed: Int) {
    val w = size.width; val h = size.height
    val loopT = t % 7f
    bursts.forEachIndexed { bi, b ->
        val age = loopT - b.time
        if (age < -0.6f || age > 2.2f) return@forEachIndexed
        val cx = b.x * w; val cy = b.y * h
        if (age < 0f) {
            // Rising rocket trail
            val k = 1f + age / 0.6f
            val y = h - (h - cy) * k
            drawLine(b.color.copy(alpha = 0.8f), Offset(cx, y), Offset(cx, y + 26f), strokeWidth = 4f, cap = StrokeCap.Round)
            return@forEachIndexed
        }
        val r = Random(seed + bi)
        val fade = (1f - age / 2.2f).coerceIn(0f, 1f)
        val speed = min(w, h) * 0.28f
        repeat(b.count) { i ->
            val ang = (i.toFloat() / b.count) * 2f * PI.toFloat() + r.nextFloat() * 0.15f
            val sp = speed * (0.7f + r.nextFloat() * 0.4f)
            val ease = 1f - (1f - (age / 2.2f).coerceIn(0f, 1f)).let { it * it * it }
            val x = cx + cos(ang) * sp * ease
            val y = cy + sin(ang) * sp * ease + 60f * age * age
            val c = if (i % 5 == 0) Color.White else b.color
            drawCircle(c.copy(alpha = fade), radius = 5f * (0.6f + fade * 0.6f), center = Offset(x, y))
            drawLine(
                c.copy(alpha = fade * 0.35f), Offset(x, y),
                Offset(cx + cos(ang) * sp * ease * 0.82f, cy + sin(ang) * sp * ease * 0.82f + 60f * age * age),
                strokeWidth = 3f, cap = StrokeCap.Round,
            )
        }
    }
}

private fun DrawScope.drawBloom(t: Float, flowers: List<Flower>, stem: Color) {
    val w = size.width; val h = size.height
    val unit = min(w, h) / 24f
    flowers.forEach { f ->
        val local = (t - f.delay).coerceAtLeast(0f)
        val grow = easeOut((local / 1.4f).coerceIn(0f, 1f))
        val open = easeOutBack(((local - 1.1f) / 1.0f).coerceIn(0f, 1f))
        val sway = sin(t * 1.3f + f.sway) * 4f * grow
        val baseX = f.x * w
        val topY = h - f.height * h * grow
        val headX = baseX + sway
        // Stem
        val path = Path().apply {
            moveTo(baseX, h + 4f)
            quadraticTo(baseX - sway * 0.6f, (h + topY) / 2f, headX, topY)
        }
        drawPath(path, stem, style = androidx.compose.ui.graphics.drawscope.Stroke(width = unit * 0.32f, cap = StrokeCap.Round))
        // Leaf
        if (grow > 0.5f) {
            val ly = h - f.height * h * 0.4f
            val leafScale = ((grow - 0.5f) * 2f)
            rotate(f.leafSide * 35f, pivot = Offset(baseX, ly)) {
                val lw = unit * 1.6f * leafScale
                drawOval(
                    stem,
                    topLeft = Offset(if (f.leafSide > 0) baseX else baseX - lw, ly - unit * 0.35f * leafScale),
                    size = Size(lw, unit * 0.7f * leafScale),
                )
            }
        }
        // Petals
        if (open > 0f) {
            val pr = unit * f.size * open
            val spin = t * 8f
            for (k in 0 until f.petals) {
                val a = k * 360f / f.petals + spin
                rotate(a, pivot = Offset(headX, topY)) {
                    drawOval(f.color, topLeft = Offset(headX - pr * 0.45f, topY - pr * 1.25f), size = Size(pr * 0.9f, pr * 1.3f))
                }
            }
            drawCircle(Color(0xFFF6C453), radius = pr * 0.42f, center = Offset(headX, topY))
        }
    }
    // Floating petals drift upward once the garden blooms.
    if (t > 2f) {
        repeat(16) { i ->
            val r = Random(i * 31)
            val speed = 0.04f + r.nextFloat() * 0.05f
            val phase = r.nextFloat()
            val y = h * (1f - ((t - 2f) * speed + phase) % 1f)
            val x = w * r.nextFloat() + sin(t + i) * 18f
            val c = PetalColors[i % PetalColors.size]
            rotate(t * 40f + i * 20f, pivot = Offset(x, y)) {
                drawOval(c.copy(alpha = 0.75f), topLeft = Offset(x - unit * 0.2f, y - unit * 0.3f), size = Size(unit * 0.4f, unit * 0.6f))
            }
        }
    }
}

private fun easeOut(x: Float) = 1f - (1f - x) * (1f - x) * (1f - x)
private fun easeOutBack(x: Float): Float {
    val c1 = 1.70158f; val c3 = c1 + 1f
    return 1f + c3 * (x - 1f).let { it * it * it } + c1 * (x - 1f).let { it * it }
}
