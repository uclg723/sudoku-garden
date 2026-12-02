package app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.screens

import android.app.Activity
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.EmojiEvents
import androidx.compose.material.icons.rounded.Flag
import androidx.compose.material.icons.rounded.Spa
import androidx.compose.material.icons.rounded.Timer
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.spring
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import app.rork.p2zfu1ef50qgyr1nxlc2ue.data.B
import app.rork.p2zfu1ef50qgyr1nxlc2ue.data.W
import app.rork.p2zfu1ef50qgyr1nxlc2ue.data.formatTime
import app.rork.p2zfu1ef50qgyr1nxlc2ue.multiplayer.BattleMode
import app.rork.p2zfu1ef50qgyr1nxlc2ue.multiplayer.BattlePlayer
import app.rork.p2zfu1ef50qgyr1nxlc2ue.multiplayer.BattleSnapshot
import app.rork.p2zfu1ef50qgyr1nxlc2ue.multiplayer.BattleViewModel
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.AppViewModel
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.components.ActionButton
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.components.ButtonStyle
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.components.Feedback
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.components.GardenBackdrop
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.components.GardenCard
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.battle.BattleBoard
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.battle.BattleCell
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.battle.BattleProgressRow
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.battle.SEAT_ICONS
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.battle.SeatAvatar
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.battle.rememberBattleColors
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.theme.LocalPalette
import kotlinx.coroutines.delay
import kotlin.math.sin
import kotlin.random.Random
import androidx.compose.runtime.withFrameMillis

// ---------- The match ----------

@Composable
fun BattleGameScreen(vm: BattleViewModel, s: BattleSnapshot, feedback: Feedback) {
    val tr by vm.tr.collectAsStateWithLifecycle()
    val settings by vm.settings.collectAsStateWithLifecycle()
    val isPremium by vm.premium.isPremium.collectAsStateWithLifecycle()
    val wrongCount by vm.wrongCount.collectAsStateWithLifecycle()
    val p = LocalPalette.current
    val colors = rememberBattleColors(s.players.size)
    val context = LocalContext.current

    var selected by remember { mutableStateOf<Int?>(null) }
    var showWrongNote by remember { mutableStateOf(false) }
    var wrongSeen by remember { mutableStateOf(0) }

    LaunchedEffect(wrongCount) {
        if (wrongCount > wrongSeen) {
            wrongSeen = wrongCount
            feedback.error()
            showWrongNote = true
            delay(1600)
            showWrongNote = false
        }
    }

    val me = s.players.firstOrNull { it.id == s.you }
    val myTurn = me != null && me.finishMs == null && !me.dnf
    val puzzle = s.puzzle ?: List(81) { 0 }
    val fills = s.fills
    val mySeat = s.players.indexOfFirst { it.id == s.you }.coerceAtLeast(0)

    fun selectable(i: Int): Boolean {
        // Both modes share one board: a claimed cell (given or filled) is locked.
        if (!myTurn || puzzle[i] != 0) return false
        return fills[i] == null
    }

    val cells = List(81) { i ->
        val given = puzzle[i]
        when {
            given != 0 -> BattleCell(given, p.given, p.givenBg)
            else -> {
                // Shared board: whoever filled a cell first keeps it, in their colour.
                val m = fills[i]
                if (m != null) {
                    val ownerIdx = s.players.indexOfFirst { it.id == m.by }.coerceAtLeast(0)
                    BattleCell(m.d, colors[ownerIdx], colors[ownerIdx].copy(alpha = 0.12f))
                } else BattleCell(0, p.foreground, p.boardBg)
            }
        }
    }

    GardenBackdrop {
        Column(
            Modifier
                .fillMaxSize()
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 18.dp),
        ) {
            Row(
                Modifier.fillMaxWidth().padding(vertical = 10.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text(
                    tr[B.battleTitle],
                    style = MaterialTheme.typography.titleLarge,
                    modifier = Modifier.weight(1f),
                )
                Icon(Icons.Rounded.Spa, null, tint = p.primary, modifier = Modifier.size(24.dp))
            }
            Spacer(Modifier.height(4.dp))

            // Live progress for every seat, with a live rank for all.
            val liveRank = remember(s.players) {
                s.players
                    .sortedWith(
                        compareBy<BattlePlayer> { it.finishMs ?: Long.MAX_VALUE }
                            .thenByDescending { it.progress }
                            .thenBy { it.mistakes },
                    )
                    .withIndex()
                    .associate { it.value.id to it.index + 1 }
            }
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                s.players.forEachIndexed { i, pl ->
                    val rank = liveRank[pl.id]
                    BattleProgressRow(
                        name = if (pl.id == s.you) tr[B.you] else pl.name,
                        color = colors[i],
                        progress = pl.progress,
                        total = pl.total,
                        label = tr[B.progressOf].format(pl.progress, pl.total),
                        rank = rank,
                        rankLabel = rank?.let { tr[B.liveRank].format(it) },
                    )
                }
            }
            Spacer(Modifier.height(12.dp))

            // Timer + mistakes + hints pills.
            Row(horizontalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.fillMaxWidth()) {
                Pill(icon = { Icon(Icons.Rounded.Timer, null, tint = p.primary, modifier = Modifier.size(18.dp)) }) {
                    Text(formatTime(vm.elapsedMs(s)), fontWeight = FontWeight.SemiBold, style = MaterialTheme.typography.bodyMedium)
                }
                Pill {
                    Text(
                        tr[B.mistakesShort].format(me?.mistakes ?: 0),
                        fontWeight = FontWeight.SemiBold,
                        style = MaterialTheme.typography.bodyMedium,
                        color = p.destructive,
                    )
                }
                Pill {
                    Text(
                        if (isPremium) "∞ ${tr[W.hint]}" else tr[B.hintsShort].format(vm.hintsLeft(me?.hints ?: 0) ?: 0),
                        fontWeight = FontWeight.SemiBold,
                        style = MaterialTheme.typography.bodyMedium,
                    )
                }
            }
            if (showWrongNote) {
                Text(
                    tr[B.wrongDigitNote],
                    style = MaterialTheme.typography.labelMedium,
                    color = p.destructive,
                    modifier = Modifier.padding(top = 6.dp),
                )
            }
            Spacer(Modifier.height(12.dp))

            BattleBoard(
                cells = cells,
                selected = selected,
                onSelect = { i -> if (selectable(i)) { feedback.tap(); selected = i } else if (!myTurn || puzzle[i] != 0) { selected = null } },
            )
            if (s.mode == BattleMode.Race) {
                Text(
                    tr[B.oppDigitsNote],
                    style = MaterialTheme.typography.labelSmall,
                    color = p.mutedForeground,
                    textAlign = TextAlign.Center,
                    modifier = Modifier.fillMaxWidth().padding(top = 10.dp),
                )
            }
            Spacer(Modifier.height(14.dp))

            if (myTurn) {
                // The pad: garden shows only my digits with counters.
                val remaining: Map<Int, Int> =
                    s.myRemaining?.associate { it.digit to it.left } ?: emptyMap()
                val padDigits: List<Int> = if (s.mode == BattleMode.Garden) {
                    (s.myDigits ?: emptyList()).sorted()
                } else (1..9).toList()

                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    padDigits.chunked(3).forEach { chunk ->
                        Row(horizontalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.fillMaxWidth()) {
                            chunk.forEach { digit ->
                                val left = remaining[digit]
                                val exhausted = left != null && left == 0
                                DigitTile(
                                    digit = digit,
                                    left = left,
                                    leftLabel = left?.let { tr[B.cellsLeft].format(it) },
                                    enabled = !exhausted,
                                    color = colors[mySeat],
                                    modifier = Modifier.weight(1f),
                                    onClick = {
                                        val i = selected
                                        if (i != null && selectable(i)) {
                                            feedback.tap()
                                            vm.fill(i, digit)
                                            selected = null
                                        }
                                    },
                                )
                            }
                            // keep rows even for garden pads of 4 or 2 digits
                            repeat(3 - chunk.size) {
                                Spacer(Modifier.weight(1f))
                            }
                        }
                    }
                }

                // Hint: free players beyond their 3 hints watch a rewarded video.
                val hintsUsed = me?.hints ?: 0
                Spacer(Modifier.height(14.dp))
                if (vm.needsAdHint(hintsUsed)) {
                    ActionButton(
                        text = tr[B.hintsShort].format(hintsUsed) + " · +1",
                        icon = Icons.Rounded.Spa,
                        style = ButtonStyle.Secondary,
                        feedback = feedback,
                        onClick = {
                            val act = context as? Activity
                            if (act != null) {
                                if (!vm.ads.showRewarded(act) { vm.grantAdHint(); vm.hint() }) feedback.error()
                            }
                        },
                    )
                } else {
                    ActionButton(
                        text = tr[W.hint],
                        icon = Icons.Rounded.Spa,
                        style = ButtonStyle.Secondary,
                        enabled = true,
                        feedback = feedback,
                        onClick = { vm.hint() },
                    )
                }
            } else {
                Box(Modifier.fillMaxWidth(), contentAlignment = Alignment.Center) {
                    Text(
                        if (me?.dnf == true) tr[B.unfinished] else tr[W.completedTitle],
                        style = MaterialTheme.typography.titleMedium,
                        color = p.mutedForeground,
                    )
                }
            }
            Spacer(Modifier.height(24.dp))
        }
    }
}

@Composable
private fun Pill(icon: (@Composable () -> Unit)? = null, content: @Composable () -> Unit) {
    val p = LocalPalette.current
    Row(
        Modifier
            .clip(RoundedCornerShape(50))
            .background(p.accent.copy(alpha = 0.7f))
            .padding(horizontal = 14.dp, vertical = 8.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(6.dp),
    ) {
        icon?.invoke()
        content()
    }
}

@Composable
private fun DigitTile(
    digit: Int,
    left: Int?,
    leftLabel: String?,
    enabled: Boolean,
    color: Color,
    modifier: Modifier = Modifier,
    onClick: () -> Unit,
) {
    val p = LocalPalette.current
    val shape = RoundedCornerShape(14.dp)
    Column(
        modifier
            .aspectRatio(1.35f)
            .clip(shape)
            .background(if (enabled) p.accent else p.muted.copy(alpha = 0.4f))
            .border(1.dp, if (enabled) p.primary.copy(alpha = 0.25f) else p.border, shape)
            .clickable(enabled = enabled, onClick = onClick),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center,
    ) {
        Text(
            "$digit",
            style = MaterialTheme.typography.headlineMedium,
            fontWeight = FontWeight.SemiBold,
            color = if (enabled) p.foreground else p.mutedForeground,
        )
        if (leftLabel != null) {
            Text(
                if (enabled) leftLabel else "",
                style = MaterialTheme.typography.labelSmall,
                color = if (enabled) color else p.mutedForeground,
            )
        }
    }
}

// ---------- Results ----------

@Composable
fun BattleResultsScreen(vm: BattleViewModel, s: BattleSnapshot, onPlayAgain: () -> Unit, onHome: () -> Unit) {
    val tr by vm.tr.collectAsStateWithLifecycle()
    val p = LocalPalette.current
    val colors = rememberBattleColors(s.players.size)
    val results = s.results ?: emptyList()
    val myRow = results.firstOrNull { it.id == s.you }
    val won = myRow?.finishMs != null && myRow.rank == 1
    val winner = results.firstOrNull { it.finishMs != null }

    GardenBackdrop {
        Box(Modifier.fillMaxSize()) {
        Column(
            Modifier
                .fillMaxSize()
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 22.dp),
        ) {
            Spacer(Modifier.height(8.dp))

            val trophyScale = remember { Animatable(1f) }
            LaunchedEffect(won) {
                if (won) {
                    trophyScale.snapTo(0.3f)
                    trophyScale.animateTo(
                        1f,
                        spring(dampingRatio = Spring.DampingRatioMediumBouncy, stiffness = Spring.StiffnessMedium),
                    )
                }
            }
            Icon(
                if (won) Icons.Rounded.EmojiEvents else Icons.Rounded.Flag,
                null,
                tint = if (won) Color.hsl(45f, 0.70f, 0.5f) else p.mutedForeground,
                modifier = Modifier
                    .size(72.dp)
                    .graphicsLayer {
                        scaleX = trophyScale.value
                        scaleY = trophyScale.value
                    }
                    .align(Alignment.CenterHorizontally),
            )
            Text(
                if (won) tr[B.resultRank].format(myRow!!.rank) else tr[B.gameOver],
                style = MaterialTheme.typography.headlineLarge,
                textAlign = TextAlign.Center,
                modifier = Modifier.fillMaxWidth(),
            )
            if (!won && winner != null) {
                Text(
                    tr[if (s.mode == BattleMode.Race) B.winnerMostCells else B.winnerFinished].format(winner.name) +
                        (myRow?.let { " · " + tr[B.resultRank].format(it.rank) } ?: ""),
                    style = MaterialTheme.typography.titleMedium,
                    color = p.primary,
                    textAlign = TextAlign.Center,
                    modifier = Modifier.fillMaxWidth(),
                )
            }
            Text(
                "${modeName(tr, s.mode)} · ${tr.difficulty(app.rork.p2zfu1ef50qgyr1nxlc2ue.engine.Difficulty.fromKey(s.difficulty))}",
                style = MaterialTheme.typography.bodyMedium,
                color = p.mutedForeground,
                textAlign = TextAlign.Center,
                modifier = Modifier.fillMaxWidth(),
            )
            Spacer(Modifier.height(20.dp))

            // Podium: top 3, winner in the middle.
            val podium = results.take(3)
            if (podium.size >= 3) {
                val order = listOf(1, 0, 2) // 2nd, 1st, 3rd
                Row(
                    Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                    verticalAlignment = Alignment.Bottom,
                ) {
                    order.forEach { idx ->
                        val row = podium[idx]
                        val seatIdx = s.players.indexOfFirst { it.id == row.id }.coerceAtLeast(0)
                        val heights = listOf(96.dp, 124.dp, 84.dp)
                        Column(
                            Modifier.weight(1f),
                            horizontalAlignment = Alignment.CenterHorizontally,
                        ) {
                            SeatAvatar(colors[seatIdx], seatIdx, 44.dp)
                            Spacer(Modifier.height(6.dp))
                            Box(
                                Modifier
                                    .fillMaxWidth()
                                    .height(heights[idx])
                                    .clip(RoundedCornerShape(12.dp))
                                    .background(if (idx == 0) p.accent else p.muted.copy(alpha = 0.5f))
                                    .padding(8.dp),
                                contentAlignment = Alignment.Center,
                            ) {
                                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                                    Text(
                                        "${row.rank}",
                                        style = MaterialTheme.typography.headlineMedium,
                                        fontWeight = FontWeight.Bold,
                                        color = if (idx == 0) p.primary else p.foreground,
                                    )
                                    Text(
                                        if (row.id == s.you) tr[B.you] else row.name,
                                        style = MaterialTheme.typography.labelLarge,
                                        maxLines = 1,
                                    )
                                    Text(
                                        row.finishMs?.let { formatTime(it) } ?: tr[B.unfinished],
                                        style = MaterialTheme.typography.labelSmall,
                                        color = p.mutedForeground,
                                    )
                                }
                            }
                        }
                    }
                }
                Spacer(Modifier.height(18.dp))
            }

            // Every seat, one row each.
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                results.forEach { row ->
                    val seatIdx = s.players.indexOfFirst { it.id == row.id }.coerceAtLeast(0)
                    GardenCard {
                        Row(
                            Modifier.fillMaxWidth().padding(horizontal = 14.dp, vertical = 10.dp),
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            Text(
                                "${row.rank}",
                                style = MaterialTheme.typography.titleMedium,
                                fontWeight = FontWeight.Bold,
                                modifier = Modifier.width(28.dp),
                            )
                            SeatAvatar(colors[seatIdx], seatIdx, 32.dp)
                            Spacer(Modifier.width(10.dp))
                            Column(Modifier.weight(1f)) {
                                Text(
                                    if (row.id == s.you) tr[B.you] else row.name,
                                    style = MaterialTheme.typography.bodyLarge,
                                    fontWeight = FontWeight.SemiBold,
                                    maxLines = 1,
                                )
                                Text(
                                    (row.finishMs?.let { formatTime(it) } ?: tr[B.unfinished]) +
                                        " · " + tr[B.hintsShort].format(row.hints) + " · " + tr[B.mistakesShort].format(row.mistakes),
                                    style = MaterialTheme.typography.labelSmall,
                                    color = p.mutedForeground,
                                )
                            }
                        }
                    }
                }
            }

            Spacer(Modifier.height(22.dp))
            ActionButton(tr[W.playAgain], onPlayAgain, style = ButtonStyle.Primary)
            Spacer(Modifier.height(10.dp))
            ActionButton(tr[W.backHome], onHome, style = ButtonStyle.Secondary)
            Spacer(Modifier.height(24.dp))
        }
        if (won) WinCelebration(Modifier.fillMaxSize())
        }
    }
}

// ---------- Win celebration: balloons rise, confetti falls ----------

private class BalloonPiece(
    val x: Float, val duration: Float, val phase: Float,
    val radius: Float, val swayPx: Float, val swaySpeed: Float, val color: Color,
)

private class ConfettiPiece(
    val x: Float, val y0: Float, val speed: Float, val sidePx: Float,
    val spin: Float, val swayPx: Float, val swaySpeed: Float, val phase: Float, val color: Color,
)

@Composable
private fun WinCelebration(modifier: Modifier = Modifier) {
    val palette = remember {
        listOf(
            Color.hsl(145f, 0.45f, 0.42f), // garden green
            Color.hsl(22f, 0.62f, 0.47f), // terracotta
            Color.hsl(45f, 0.85f, 0.55f), // gold
            Color.hsl(200f, 0.60f, 0.55f), // sky
            Color.hsl(340f, 0.60f, 0.62f), // blossom
        )
    }
    val balloons = remember {
        val r = Random(2026)
        List(9) { i ->
            BalloonPiece(
                x = r.nextFloat(),
                duration = 6.5f + r.nextFloat() * 3f,
                phase = r.nextFloat(),
                radius = 34f + r.nextFloat() * 26f,
                swayPx = 20f + r.nextFloat() * 26f,
                swaySpeed = 0.8f + r.nextFloat() * 1.2f,
                color = palette[i % palette.size],
            )
        }
    }
    val confetti = remember {
        val r = Random(715)
        List(80) { i ->
            ConfettiPiece(
                x = r.nextFloat(),
                y0 = r.nextFloat(),
                speed = 0.55f + r.nextFloat() * 0.9f,
                sidePx = 10f + r.nextFloat() * 8f,
                spin = 90f + r.nextFloat() * 360f,
                swayPx = 10f + r.nextFloat() * 24f,
                swaySpeed = 1.5f + r.nextFloat() * 2f,
                phase = r.nextFloat(),
                color = palette[i % palette.size],
            )
        }
    }

    var frameMs by remember { mutableStateOf(0L) }
    LaunchedEffect(Unit) {
        val start = withFrameMillis { it }
        while (true) frameMs = withFrameMillis { it - start }
    }

    Canvas(modifier) {
        val t = frameMs / 1000f
        val w = size.width
        val h = size.height

        // Balloons: rise from below the screen and drift out the top.
        balloons.forEach { b ->
            val cycle = (t / b.duration + b.phase) % 1f
            val cx = w * b.x + sin(t * b.swaySpeed + b.phase * 6.28f) * b.swayPx
            val bottom = h * (1.2f - cycle * 1.5f) // balloon bottom anchor
            val rw = b.radius * 2f
            val rh = b.radius * 2.5f
            val alpha = when {
                cycle < 0.06f -> cycle / 0.06f
                cycle > 0.9f -> ((1f - cycle) / 0.1f).coerceIn(0f, 1f)
                else -> 1f
            }
            val bodyColor = b.color.copy(alpha = alpha * 0.9f)
            // Body
            drawOval(bodyColor, topLeft = Offset(cx - rw / 2f, bottom - rh), size = Size(rw, rh))
            // Highlight
            drawOval(
                Color.White.copy(alpha = alpha * 0.35f),
                topLeft = Offset(cx - rw * 0.22f, bottom - rh * 0.8f),
                size = Size(rw * 0.28f, rh * 0.3f),
            )
            // Knot
            drawPath(
                Path().apply {
                    moveTo(cx, bottom)
                    lineTo(cx - b.radius * 0.16f, bottom + b.radius * 0.3f)
                    lineTo(cx + b.radius * 0.16f, bottom + b.radius * 0.3f)
                    close()
                },
                bodyColor,
            )
            // String
            val string = Path().apply {
                moveTo(cx, bottom + b.radius * 0.3f)
                quadraticBezierTo(
                    cx + sin(t * b.swaySpeed * 1.3f + b.phase) * 14f,
                    bottom + b.radius * 1.6f,
                    cx,
                    bottom + b.radius * 2.6f,
                )
            }
            drawPath(string, b.color.copy(alpha = alpha * 0.6f), style = Stroke(width = 3f))
        }

        // Confetti: fall and flutter.
        confetti.forEach { c ->
            val cycle = ((t * c.speed) + c.y0) % 1.15f
            val cx = w * c.x + sin(t * c.swaySpeed + c.phase * 6.28f) * c.swayPx
            val cy = h * cycle
            rotate(degrees = t * c.spin + c.phase * 360f, pivot = Offset(cx, cy)) {
                drawRect(
                    c.color.copy(alpha = 0.95f),
                    topLeft = Offset(cx - c.sidePx / 2f, cy - c.sidePx * 0.3f),
                    size = Size(c.sidePx, c.sidePx * 0.6f),
                )
            }
        }
    }
}
