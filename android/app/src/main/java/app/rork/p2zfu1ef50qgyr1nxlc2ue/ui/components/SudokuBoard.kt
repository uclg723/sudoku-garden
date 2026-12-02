package app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.components

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.spring
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.getValue
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.scale
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.drawText
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.rememberTextMeasurer
import androidx.compose.ui.unit.dp
import app.rork.p2zfu1ef50qgyr1nxlc2ue.engine.Solver
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.GameUi
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.theme.LocalPalette
import androidx.compose.ui.geometry.CornerRadius

/** The 9×9 board, drawn on one Canvas for smooth redraws. */
@Composable
fun SudokuBoard(
    game: GameUi,
    highlightMatches: Boolean,
    onSelect: (Int) -> Unit,
    modifier: Modifier = Modifier,
) {
    val p = LocalPalette.current
    val measurer = rememberTextMeasurer()
    val pop = remember { Animatable(1f) }
    var popIndex by remember { mutableIntStateOf(-1) }
    val prev = remember { arrayOf(game.entries) }

    // Pop the digit that was just placed.
    LaunchedEffect(game.entries) {
        val old = prev[0]
        val diffs = (0 until 81).filter { game.entries[it] != old.getOrElse(it) { 0 } }
        prev[0] = game.entries
        val changed = diffs.singleOrNull()?.takeIf { game.entries[it] != 0 }
        if (changed != null) {
            popIndex = changed
            pop.snapTo(0.55f)
            pop.animateTo(1f, spring(dampingRatio = Spring.DampingRatioMediumBouncy, stiffness = Spring.StiffnessMedium))
        }
    }

    val sel = game.selected
    val selValue = sel?.let { game.entries[it].takeIf { v -> v != 0 } ?: game.puzzle[it] } ?: 0
    val shape = RoundedCornerShape(16.dp)

    Canvas(
        modifier
            .aspectRatio(1f)
            .shadow(10.dp, shape, ambientColor = p.foreground.copy(alpha = 0.2f), spotColor = p.foreground.copy(alpha = 0.18f))
            .clip(shape)
            .semantics { contentDescription = "Sudoku board" }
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
            val r = i / 9; val c = i % 9
            val given = game.puzzle[i] != 0
            val value = if (given) game.puzzle[i] else game.entries[i]
            val isSel = sel == i
            val isPeer = sel != null && !isSel &&
                (Solver.rowOf(sel) == r || Solver.colOf(sel) == c || Solver.boxOf(sel) == Solver.boxOf(i))
            val isMatch = highlightMatches && selValue != 0 && value == selValue && !isSel
            val isConflict = i in game.conflicts && !given
            val bg = when {
                isConflict -> p.conflictBg
                isSel -> p.selected
                isMatch -> p.match
                isPeer -> p.peer
                given -> p.givenBg
                value != 0 -> p.enteredBg
                else -> p.boardBg
            }
            val topLeft = Offset(c * cell, r * cell)
            drawRect(bg, topLeft, Size(cell, cell))

            if (value != 0) {
                val style = TextStyle(
                    fontSize = (cell * 0.56f).toSp(),
                    fontWeight = if (given) FontWeight.Bold else FontWeight.SemiBold,
                    color = when {
                        given -> p.given
                        isConflict -> p.conflict
                        else -> p.entered
                    },
                )
                val layout = measurer.measure(value.toString(), style)
                val center = Offset(topLeft.x + cell / 2, topLeft.y + cell / 2)
                val s = if (i == popIndex) pop.value else 1f
                scale(s, s, pivot = center) {
                    drawText(layout, topLeft = Offset(center.x - layout.size.width / 2f, center.y - layout.size.height / 2f))
                }
            } else if (game.notes[i] != 0) {
                val sub = cell / 3f
                val noteStyle = TextStyle(fontSize = (sub * 0.72f).toSp(), color = p.noteText, fontWeight = FontWeight.Medium)
                for (d in 1..9) {
                    if (game.notes[i] and (1 shl (d - 1)) == 0) continue
                    val nr = (d - 1) / 3; val nc = (d - 1) % 3
                    val highlighted = highlightMatches && selValue == d
                    val layout = measurer.measure(d.toString(), if (highlighted) noteStyle.copy(color = p.entered, fontWeight = FontWeight.Bold) else noteStyle)
                    drawText(
                        layout,
                        topLeft = Offset(
                            topLeft.x + nc * sub + (sub - layout.size.width) / 2f,
                            topLeft.y + nr * sub + (sub - layout.size.height) / 2f,
                        ),
                    )
                }
            }
        }

        // Thin cell lines.
        val thin = 1.dp.toPx()
        for (k in 1 until 9) {
            if (k % 3 == 0) continue
            drawLine(p.thinLine, Offset(k * cell, 0f), Offset(k * cell, size.height), thin)
            drawLine(p.thinLine, Offset(0f, k * cell), Offset(size.width, k * cell), thin)
        }
        // Thick box lines.
        val thick = 2.dp.toPx()
        for (k in 1 until 3) {
            drawLine(p.boxLine, Offset(k * 3 * cell, 0f), Offset(k * 3 * cell, size.height), thick)
            drawLine(p.boxLine, Offset(0f, k * 3 * cell), Offset(size.width, k * 3 * cell), thick)
        }
        // Selected ring.
        if (sel != null) {
            val r = sel / 9; val c = sel % 9
            val inset = 1.5.dp.toPx()
            drawRoundRect(
                p.primary.copy(alpha = 0.7f),
                topLeft = Offset(c * cell + inset, r * cell + inset),
                size = Size(cell - inset * 2, cell - inset * 2),
                cornerRadius = CornerRadius(4.dp.toPx()),
                style = Stroke(2.dp.toPx()),
            )
        }
        drawRoundRect(p.boxLine, cornerRadius = CornerRadius(16.dp.toPx()), style = Stroke(thick * 1.5f))
    }
}

