package app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.battle

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.spring
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.scale
import androidx.compose.ui.graphics.luminance
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.drawText
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.rememberTextMeasurer
import androidx.compose.ui.unit.dp
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.theme.LocalPalette
import androidx.compose.foundation.shape.RoundedCornerShape

/** Seat colours for up to 4 players, tinted for the current theme. */
data class BattleColors(val colors: List<Color>) {
    operator fun get(i: Int): Color = colors[i % colors.size]
}

@Composable
fun rememberBattleColors(playerCount: Int): BattleColors {
    val p = LocalPalette.current
    val lift = if (p.isDark) 0.16f else 0f
    fun seat(c: Color): Color = if (lift == 0f) c else Color(
        red = c.red + (1f - c.red) * lift,
        green = c.green + (1f - c.green) * lift,
        blue = c.blue + (1f - c.blue) * lift,
    )
    return remember(p, playerCount) {
        BattleColors(
            listOf(
                seat(p.primary),                     // you: the garden green
                seat(Color.hsl(22f, 0.62f, 0.47f)),    // terracotta
                seat(Color.hsl(280f, 0.30f, 0.45f)),   // lavender purple
                seat(Color.hsl(45f, 0.65f, 0.42f)),    // marigold
            )
        )
    }
}

/** One cell as the battle board should draw it. */
data class BattleCell(val value: Int, val color: Color, val bg: Color)

/** The shared battle board: givens in ink, everyone's fills in their own colour. */
@Composable
fun BattleBoard(
    cells: List<BattleCell>,
    selected: Int?,
    onSelect: (Int) -> Unit,
    modifier: Modifier = Modifier,
) {
    val p = LocalPalette.current
    val measurer = rememberTextMeasurer()
    val pop = remember { Animatable(1f) }
    var popIndex by remember { mutableIntStateOf(-1) }
    val prev = remember { arrayOf(cells) }

    // Pop the digit that was just placed, whoever placed it.
    LaunchedEffect(cells) {
        val old = prev[0]
        var changed = -1
        for (i in 0 until 81) {
            if (i < old.size && i < cells.size && cells[i].value != old[i].value) {
                changed = i
                break
            }
        }
        prev[0] = cells
        if (changed >= 0 && cells[changed].value != 0) {
            popIndex = changed
            pop.snapTo(0.55f)
            pop.animateTo(1f, spring(dampingRatio = Spring.DampingRatioMediumBouncy, stiffness = Spring.StiffnessMedium))
        }
    }

    val shape = RoundedCornerShape(16.dp)
    val darkBoard = p.boardBg.luminance() < 0.5f

    Canvas(
        modifier
            .aspectRatio(1f)
            .shadow(10.dp, shape, ambientColor = p.foreground.copy(alpha = 0.2f), spotColor = p.foreground.copy(alpha = 0.18f))
            .clip(shape)
            .semantics { contentDescription = "Battle board" }
            .pointerInput(Unit) {
                detectTapGestures { pos ->
                    val cell = size.width / 9f
                    val c = (pos.x / cell).toInt().coerceIn(0, 8)
                    val r = (pos.y / cell).toInt().coerceIn(0, 8)
                    onSelect(r * 9 + c)
                }
            }
    ) {
        val cell = size.width / 9f
        drawRect(p.boardBg)

        for (i in 0 until 81) {
            val c = cells[i]
            val topLeft = Offset((i % 9) * cell, (i / 9) * cell)
            if (c.bg != Color.Transparent) drawRect(c.bg, topLeft, Size(cell, cell))
            if (c.value != 0) {
                val style = TextStyle(
                    fontSize = (cell * 0.56f).toSp(),
                    fontWeight = FontWeight.SemiBold,
                    color = c.color,
                )
                val layout = measurer.measure(c.value.toString(), style)
                val center = Offset(topLeft.x + cell / 2, topLeft.y + cell / 2)
                val s = if (i == popIndex) pop.value else 1f
                scale(s, s, pivot = center) {
                    drawText(layout, topLeft = Offset(center.x - layout.size.width / 2f, center.y - layout.size.height / 2f))
                }
            }
        }

        val thin = 1.dp.toPx()
        for (k in 1 until 9) {
            if (k % 3 == 0) continue
            drawLine(p.thinLine, Offset(k * cell, 0f), Offset(k * cell, size.height), thin)
            drawLine(p.thinLine, Offset(0f, k * cell), Offset(size.width, k * cell), thin)
        }
        val thick = 2.dp.toPx()
        for (k in 1 until 3) {
            drawLine(p.boxLine, Offset(k * 3 * cell, 0f), Offset(k * 3 * cell, size.height), thick)
            drawLine(p.boxLine, Offset(0f, k * 3 * cell), Offset(size.width, k * 3 * cell), thick)
        }
        if (selected != null) {
            val r = selected / 9
            val c = selected % 9
            val inset = 1.5.dp.toPx()
            drawRoundRect(
                if (darkBoard) p.primary.copy(alpha = 0.9f) else p.primary.copy(alpha = 0.7f),
                topLeft = Offset(c * cell + inset, r * cell + inset),
                size = Size(cell - inset * 2, cell - inset * 2),
                cornerRadius = CornerRadius(4.dp.toPx()),
                style = Stroke(2.dp.toPx()),
            )
        }
        drawRoundRect(p.boxLine, cornerRadius = CornerRadius(16.dp.toPx()), style = Stroke(thick * 1.5f))
    }
}
