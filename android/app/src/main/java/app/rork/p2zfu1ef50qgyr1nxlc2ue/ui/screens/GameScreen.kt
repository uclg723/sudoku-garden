package app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.screens

import androidx.activity.compose.BackHandler
import androidx.activity.compose.LocalActivity
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowBack
import androidx.compose.material.icons.automirrored.rounded.Redo
import androidx.compose.material.icons.automirrored.rounded.Undo
import androidx.compose.material.icons.rounded.Edit
import androidx.compose.material.icons.rounded.Home
import androidx.compose.material.icons.rounded.Lightbulb
import androidx.compose.material.icons.rounded.Pause
import androidx.compose.material.icons.rounded.PlayArrow
import androidx.compose.material.icons.rounded.Backspace
import androidx.compose.material.icons.rounded.RestartAlt
import androidx.compose.material.icons.rounded.Spa
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.blur
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.compose.LifecycleEventEffect
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import app.rork.p2zfu1ef50qgyr1nxlc2ue.data.A
import app.rork.p2zfu1ef50qgyr1nxlc2ue.data.Tr
import app.rork.p2zfu1ef50qgyr1nxlc2ue.data.W
import app.rork.p2zfu1ef50qgyr1nxlc2ue.data.formatTime
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.AppViewModel
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.GameUi
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.components.ActionButton
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.components.ButtonStyle
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.components.Feedback
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.components.GardenBackdrop
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.components.SudokuBoard
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.components.rememberFeedback
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.theme.LocalPalette
import kotlinx.coroutines.launch

@Composable
fun GameScreen(
    vm: AppViewModel,
    onHome: () -> Unit,
    onCompleted: () -> Unit,
    onPaywall: () -> Unit,
) {
    val p = LocalPalette.current
    val tr by vm.tr.collectAsStateWithLifecycle()
    val settings by vm.settings.collectAsStateWithLifecycle()
    val game by vm.game.collectAsStateWithLifecycle()
    val isPremium by vm.premium.isPremium.collectAsStateWithLifecycle()
    val feedback = rememberFeedback(settings)
    val activity = LocalActivity.current
    val snackbar = remember { SnackbarHostState() }
    val scope = rememberCoroutineScope()

    var confirmRestart by remember { mutableStateOf(false) }
    var showAdHint by remember { mutableStateOf(false) }

    fun toast(msg: String) {
        scope.launch { snackbar.currentSnackbarData?.dismiss(); snackbar.showSnackbar(msg) }
    }

    LifecycleEventEffect(Lifecycle.Event.ON_STOP) { vm.onBackground() }
    LifecycleEventEffect(Lifecycle.Event.ON_START) { vm.onForeground() }
    DisposableEffect(Unit) { onDispose { vm.onBackground() } }

    LaunchedEffect(game.completed) {
        if (game.completed) {
            feedback.success()
            onCompleted()
        }
    }

    BackHandler { vm.pause(); onHome() }

    val maxMistakes = vm.maxMistakes()
    val limitHit = maxMistakes != null && game.mistakes >= maxMistakes && !game.completed
    val hintsLeft = vm.hintsRemaining(isPremium)

    fun doHint() {
        if (hintsLeft != null && hintsLeft <= 0) {
            showAdHint = true; return
        }
        if (vm.hint()) { feedback.success(); toast(tr[W.hintUsed]) } else toast(tr[W.noHintsLeft])
    }

    GardenBackdrop {
        Box(Modifier.fillMaxSize()) {
            Column(
                Modifier.fillMaxSize().statusBarsPadding().navigationBarsPadding().padding(horizontal = 14.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
            ) {
                // Top bar
                Row(Modifier.fillMaxWidth().widthIn(max = 560.dp).padding(top = 4.dp), verticalAlignment = Alignment.CenterVertically) {
                    IconButton(onClick = { vm.pause(); onHome() }) {
                        Icon(Icons.AutoMirrored.Rounded.ArrowBack, contentDescription = tr[W.backHome], tint = p.foreground)
                    }
                    Column(Modifier.weight(1f), horizontalAlignment = Alignment.CenterHorizontally) {
                        Text(
                            if (game.isDaily) tr[W.dailyTitle] else tr.difficulty(game.difficulty),
                            style = MaterialTheme.typography.titleLarge, color = p.foreground,
                        )
                        if (game.practice || game.isDaily) {
                            Text(
                                if (game.isDaily) "${tr.difficulty(game.difficulty)} · ${game.dailyDate ?: ""}" else tr[W.practiceMode],
                                style = MaterialTheme.typography.labelSmall, color = p.mutedForeground,
                            )
                        }
                    }
                    IconButton(onClick = { feedback.tap(); confirmRestart = true }, enabled = !game.loading && !game.completed) {
                        Icon(Icons.Rounded.RestartAlt, contentDescription = tr[W.restart], tint = p.mutedForeground)
                    }
                    IconButton(
                        onClick = { feedback.tap(); if (game.paused) vm.resume() else vm.pause() },
                        enabled = !game.loading && !game.completed && !limitHit,
                    ) {
                        Icon(
                            if (game.paused) Icons.Rounded.PlayArrow else Icons.Rounded.Pause,
                            contentDescription = if (game.paused) tr[W.resume] else tr[W.pause], tint = p.foreground,
                        )
                    }
                }

                Hud(game, tr, settings.timer, maxMistakes, Modifier.widthIn(max = 560.dp))
                Spacer(Modifier.height(10.dp))

                BoxWithConstraints(
                    Modifier.weight(1f).fillMaxWidth(),
                    contentAlignment = Alignment.Center,
                ) {
                    val side = minOf(maxWidth, maxHeight, 560.dp)
                    Box(Modifier.size(side), contentAlignment = Alignment.Center) {
                        if (game.loading) {
                            LoadingGarden(tr[W.loading])
                        } else {
                            val covered = game.paused && !game.completed
                            val blur by animateFloatAsState(if (covered) 18f else 0f, label = "blur")
                            SudokuBoard(
                                game = game,
                                highlightMatches = settings.highlightMatches,
                                onSelect = { feedback.tap(); vm.select(it) },
                                modifier = Modifier.size(side).blur(blur.dp),
                            )
                            FadeLayer(covered && !limitHit) {
                                PausedCover(tr) { feedback.tap(); vm.resume() }
                            }
                            FadeLayer(limitHit) {
                                GameOverCover(
                                    tr,
                                    onRestart = { vm.restart() },
                                    onHome = { onHome() },
                                )
                            }
                        }
                    }
                }

                Spacer(Modifier.height(10.dp))
                val playable = !game.loading && !game.paused && !game.completed && !limitHit
                Toolbar(
                    game = game, tr = tr, enabled = playable, hintsLeft = hintsLeft, feedback = feedback,
                    onNotes = { vm.toggleNotesMode() },
                    onErase = { if (vm.erase()) feedback.tap() },
                    onUndo = { vm.undo() },
                    onRedo = { vm.redo() },
                    onHint = { doHint() },
                    modifier = Modifier.widthIn(max = 560.dp),
                )
                Spacer(Modifier.height(10.dp))
                NumberPad(
                    game = game, enabled = playable,
                    onDigit = { d ->
                        when (vm.enterDigit(d)) {
                            AppViewModel.MoveResult.Mistake -> feedback.error()
                            AppViewModel.MoveResult.None -> Unit
                            else -> feedback.tap()
                        }
                    },
                    modifier = Modifier.widthIn(max = 560.dp),
                )
                Spacer(Modifier.height(10.dp))
                Text(
                    if (game.selected == null && playable) tr[W.selectCellHint] else " ",
                    style = MaterialTheme.typography.labelSmall, color = p.mutedForeground,
                )
                Spacer(Modifier.height(6.dp))
            }
            SnackbarHost(snackbar, Modifier.align(Alignment.BottomCenter).navigationBarsPadding().padding(bottom = 80.dp))
        }
    }

    if (confirmRestart) {
        AlertDialog(
            onDismissRequest = { confirmRestart = false },
            title = { Text(tr[W.confirmRestart]) },
            text = { Text(tr[W.confirmRestartDesc]) },
            confirmButton = {
                TextButton(onClick = { confirmRestart = false; vm.restart() }) { Text(tr[W.confirm], color = p.destructive) }
            },
            dismissButton = { TextButton(onClick = { confirmRestart = false }) { Text(tr[W.cancel]) } },
            containerColor = p.card,
        )
    }

    if (showAdHint) {
        AlertDialog(
            onDismissRequest = { showAdHint = false },
            icon = { Icon(Icons.Rounded.Lightbulb, null, tint = p.primary) },
            title = { Text(tr[A.watchAdForHint]) },
            text = { Text(tr[A.watchAdForHintDesc]) },
            confirmButton = {
                TextButton(onClick = {
                    showAdHint = false
                    val shown = activity != null && vm.ads.showRewarded(activity) {
                        vm.grantAdHint()
                        if (vm.hint()) toast(tr[W.hintUsed])
                    }
                    if (!shown) toast(tr[A.adNotReady])
                }) { Text(tr[A.watchAd]) }
            },
            dismissButton = {
                TextButton(onClick = { showAdHint = false; vm.pause(); onPaywall() }) { Text(tr[A.premiumName]) }
            },
            containerColor = p.card,
        )
    }
}

@Composable
private fun Hud(game: GameUi, tr: Tr, showTimer: Boolean, maxMistakes: Int?, modifier: Modifier) {
    val p = LocalPalette.current
    Row(
        modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(16.dp))
            .background(p.card)
            .border(1.dp, p.border, RoundedCornerShape(16.dp))
            .padding(horizontal = 16.dp, vertical = 10.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        HudStat(tr[W.time], if (showTimer) formatTime(game.elapsedMs) else "—", Modifier.weight(1f), dim = game.paused && !game.completed)
        val limitHit = maxMistakes != null && game.mistakes >= maxMistakes
        HudStat(
            tr[W.mistakes],
            if (maxMistakes != null) "${game.mistakes} / $maxMistakes" else "${game.mistakes}",
            Modifier.weight(1f), danger = limitHit || (maxMistakes != null && game.mistakes == maxMistakes - 1 && game.mistakes > 0),
        )
        HudStat(tr[W.hintsUsed], "${game.hintsUsed}", Modifier.weight(1f))
    }
}

@Composable
private fun HudStat(label: String, value: String, modifier: Modifier, dim: Boolean = false, danger: Boolean = false) {
    val p = LocalPalette.current
    Column(modifier, horizontalAlignment = Alignment.CenterHorizontally) {
        Text(label, style = MaterialTheme.typography.labelSmall, color = p.mutedForeground, maxLines = 1)
        Text(
            value,
            style = MaterialTheme.typography.titleMedium.copy(fontFeatureSettings = "tnum"),
            fontWeight = FontWeight.SemiBold,
            color = when { danger -> p.conflict; dim -> p.mutedForeground; else -> p.foreground },
        )
    }
}

@Composable
private fun Toolbar(
    game: GameUi, tr: Tr, enabled: Boolean, hintsLeft: Int?, feedback: Feedback,
    onNotes: () -> Unit, onErase: () -> Unit, onUndo: () -> Unit, onRedo: () -> Unit, onHint: () -> Unit,
    modifier: Modifier,
) {
    Row(modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        ToolButton(tr[W.notes], Icons.Rounded.Edit, enabled, game.notesMode, Modifier.weight(1f), feedback, onNotes,
            badge = if (game.notesMode) "ON" else null)
        ToolButton(tr[W.eraser], Icons.Rounded.Backspace, enabled, false, Modifier.weight(1f), feedback, onErase)
        ToolButton(tr[W.undo], Icons.AutoMirrored.Rounded.Undo, enabled && game.canUndo, false, Modifier.weight(1f), feedback, onUndo)
        ToolButton(tr[W.redo], Icons.AutoMirrored.Rounded.Redo, enabled && game.canRedo, false, Modifier.weight(1f), feedback, onRedo)
        ToolButton(tr[W.hint], Icons.Rounded.Lightbulb, enabled, false, Modifier.weight(1f), feedback, onHint,
            badge = hintsLeft?.toString())
    }
}

@Composable
private fun ToolButton(
    label: String, icon: ImageVector, enabled: Boolean, active: Boolean, modifier: Modifier,
    feedback: Feedback, onClick: () -> Unit, badge: String? = null,
) {
    val p = LocalPalette.current
    val interaction = remember { MutableInteractionSource() }
    val pressed by interaction.collectIsPressedAsState()
    val scale by animateFloatAsState(if (pressed) 0.92f else 1f, label = "s")
    val bg by animateColorAsState(if (active) p.primary else p.card, label = "bg")
    val fg = if (active) p.primaryForeground else p.foreground
    Box(modifier) {
        Column(
            Modifier
                .fillMaxWidth()
                .graphicsLayer { scaleX = scale; scaleY = scale }
                .alpha(if (enabled) 1f else 0.4f)
                .clip(RoundedCornerShape(14.dp))
                .background(bg)
                .border(1.dp, if (active) p.primary else p.border, RoundedCornerShape(14.dp))
                .clickable(interaction, null, enabled = enabled) { feedback.tap(); onClick() }
                .padding(vertical = 9.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            Icon(icon, contentDescription = label, tint = fg, modifier = Modifier.size(21.dp))
            Spacer(Modifier.height(3.dp))
            Text(label, fontSize = 11.sp, color = fg, maxLines = 1, fontWeight = FontWeight.Medium)
        }
        if (badge != null) {
            Box(
                Modifier
                    .align(Alignment.TopEnd)
                    .padding(top = 3.dp, end = 4.dp)
                    .clip(RoundedCornerShape(50))
                    .background(if (active) p.primaryForeground else p.primary)
                    .padding(horizontal = 5.dp, vertical = 1.dp),
            ) {
                Text(badge, fontSize = 9.sp, color = if (active) p.primary else p.primaryForeground, fontWeight = FontWeight.Bold)
            }
        }
    }
}

@Composable
private fun NumberPad(game: GameUi, enabled: Boolean, onDigit: (Int) -> Unit, modifier: Modifier) {
    val p = LocalPalette.current
    val counts = IntArray(10)
    for (i in 0 until 81) {
        val v = if (game.puzzle[i] != 0) game.puzzle[i] else game.entries[i]
        counts[v]++
    }
    Row(modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(5.dp)) {
        for (d in 1..9) {
            val complete = counts[d] >= 9
            val canTap = enabled && (!complete || game.notesMode)
            val interaction = remember { MutableInteractionSource() }
            val pressed by interaction.collectIsPressedAsState()
            val scale by animateFloatAsState(if (pressed) 0.9f else 1f, label = "k")
            Box(
                Modifier
                    .weight(1f)
                    .height(60.dp)
                    .graphicsLayer { scaleX = scale; scaleY = scale }
                    .alpha(if (canTap) 1f else 0.38f)
                    .clip(RoundedCornerShape(14.dp))
                    .background(if (game.notesMode) p.accent else p.card)
                    .border(1.dp, p.border, RoundedCornerShape(14.dp))
                    .clickable(interaction, null, enabled = canTap) { onDigit(d) },
                contentAlignment = Alignment.Center,
            ) {
                Text(
                    "$d",
                    fontSize = if (game.notesMode) 20.sp else 26.sp,
                    fontWeight = FontWeight.SemiBold,
                    color = if (complete) p.mutedForeground else if (game.notesMode) p.accentForeground else p.foreground,
                )
                Text(
                    "${(9 - counts[d]).coerceAtLeast(0)}",
                    fontSize = 9.sp,
                    color = p.mutedForeground.copy(alpha = 0.8f),
                    modifier = Modifier.align(Alignment.BottomEnd).padding(end = 5.dp, bottom = 3.dp),
                )
            }
        }
    }
}

@Composable
private fun PausedCover(tr: Tr, onResume: () -> Unit) {
    val p = LocalPalette.current
    Box(
        Modifier.fillMaxSize().clip(RoundedCornerShape(16.dp)).background(p.background.copy(alpha = 0.55f))
            .clickable(onClick = onResume),
        contentAlignment = Alignment.Center,
    ) {
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
            Box(
                Modifier.size(72.dp).clip(RoundedCornerShape(50)).background(p.primary),
                contentAlignment = Alignment.Center,
            ) { Icon(Icons.Rounded.PlayArrow, null, tint = p.primaryForeground, modifier = Modifier.size(40.dp)) }
            Spacer(Modifier.height(12.dp))
            Text(tr[W.resume], style = MaterialTheme.typography.titleLarge, color = p.foreground)
        }
    }
}

@Composable
private fun GameOverCover(tr: Tr, onRestart: () -> Unit, onHome: () -> Unit) {
    val p = LocalPalette.current
    Box(
        Modifier.fillMaxSize().clip(RoundedCornerShape(16.dp)).background(p.background.copy(alpha = 0.82f)).padding(24.dp),
        contentAlignment = Alignment.Center,
    ) {
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
            Icon(Icons.Rounded.Spa, null, tint = p.conflict, modifier = Modifier.size(40.dp))
            Spacer(Modifier.height(8.dp))
            Text(tr[W.mistakeLimit], style = MaterialTheme.typography.headlineSmall, color = p.foreground)
            Spacer(Modifier.height(6.dp))
            Text(tr[A.gameOverDesc], style = MaterialTheme.typography.bodyMedium, color = p.mutedForeground, textAlign = TextAlign.Center)
            Spacer(Modifier.height(18.dp))
            ActionButton(tr[W.restart], onRestart, icon = Icons.Rounded.RestartAlt, style = ButtonStyle.Primary, modifier = Modifier.widthIn(max = 280.dp))
            Spacer(Modifier.height(8.dp))
            ActionButton(tr[W.backHome], onHome, icon = Icons.Rounded.Home, modifier = Modifier.widthIn(max = 280.dp))
        }
    }
}

@Composable
private fun FadeLayer(visible: Boolean, content: @Composable () -> Unit) {
    AnimatedVisibility(visible, enter = fadeIn(), exit = fadeOut()) { content() }
}

@Composable
private fun LoadingGarden(text: String) {
    val p = LocalPalette.current
    val t = androidx.compose.animation.core.rememberInfiniteTransition(label = "load")
    val a by t.animateFloat(
        0.35f, 1f,
        androidx.compose.animation.core.infiniteRepeatable(
            androidx.compose.animation.core.tween(900), androidx.compose.animation.core.RepeatMode.Reverse,
        ),
        label = "a",
    )
    Column(horizontalAlignment = Alignment.CenterHorizontally) {
        Icon(Icons.Rounded.Spa, null, tint = p.primary, modifier = Modifier.size(44.dp).alpha(a))
        Spacer(Modifier.height(10.dp))
        Text(text, style = MaterialTheme.typography.bodyMedium, color = p.mutedForeground)
    }
    Spacer(Modifier.width(0.dp))
}
