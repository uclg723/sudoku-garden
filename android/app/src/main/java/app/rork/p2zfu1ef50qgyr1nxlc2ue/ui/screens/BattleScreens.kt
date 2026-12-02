package app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.screens

import android.app.Activity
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
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.ContentCopy
import androidx.compose.material.icons.rounded.Eco
import androidx.compose.material.icons.rounded.EmojiEvents
import androidx.compose.material.icons.rounded.People
import androidx.compose.material.icons.rounded.Schedule
import androidx.compose.material.icons.rounded.Share
import androidx.compose.material.icons.rounded.Spa
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.graphics.Color
import kotlinx.coroutines.delay
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.platform.LocalClipboardManager
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import app.rork.p2zfu1ef50qgyr1nxlc2ue.data.A
import app.rork.p2zfu1ef50qgyr1nxlc2ue.data.B
import app.rork.p2zfu1ef50qgyr1nxlc2ue.data.Tr
import app.rork.p2zfu1ef50qgyr1nxlc2ue.data.W
import app.rork.p2zfu1ef50qgyr1nxlc2ue.data.formatTime
import app.rork.p2zfu1ef50qgyr1nxlc2ue.multiplayer.BattleConn
import app.rork.p2zfu1ef50qgyr1nxlc2ue.multiplayer.BattleError
import app.rork.p2zfu1ef50qgyr1nxlc2ue.multiplayer.BattleLbRow
import app.rork.p2zfu1ef50qgyr1nxlc2ue.multiplayer.BattleMode
import app.rork.p2zfu1ef50qgyr1nxlc2ue.multiplayer.BattlePhase
import app.rork.p2zfu1ef50qgyr1nxlc2ue.multiplayer.BattleSnapshot
import app.rork.p2zfu1ef50qgyr1nxlc2ue.multiplayer.BattleViewModel
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.AppViewModel
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.components.ActionButton
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.components.BannerAd
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.components.ButtonStyle
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.components.GardenBackdrop
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.components.GardenCard
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.components.BackTopBar
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.battle.SeatAvatar
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.battle.rememberBattleColors
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.components.rememberFeedback
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.theme.LocalPalette

/** The whole battle flow: lobby → room → draft → match → results, driven by the snapshot phase. */
@Composable
fun BattleScreen(vm: BattleViewModel, appVm: AppViewModel, onExit: () -> Unit) {
    val snapshot by vm.snapshot.collectAsStateWithLifecycle()
    val conn by vm.conn.collectAsStateWithLifecycle()
    val fatal by vm.fatal.collectAsStateWithLifecycle()
    val tr by vm.tr.collectAsStateWithLifecycle()
    val settings by vm.settings.collectAsStateWithLifecycle()
    val isPremium by vm.premium.isPremium.collectAsStateWithLifecycle()
    val context = LocalContext.current
    val feedback = rememberFeedback(settings)

    fatal?.let { err ->
        AlertDialog(
            onDismissRequest = { vm.backToLobby() },
            title = { Text(fatalTitle(tr, err)) },
            confirmButton = {
                TextButton(onClick = { vm.backToLobby() }) { Text(tr[W.gotIt]) }
            },
        )
    }

    Box(Modifier.fillMaxSize().statusBarsPadding()) {
        val s = snapshot
        when {
            s == null -> BattleLobbyScreen(vm, onExit = onExit)
            s.battlePhase == BattlePhase.Lobby -> BattleRoomScreen(vm, s, onLeave = onExit)
            s.battlePhase == BattlePhase.Draft -> BattleDraftScreen(vm, s, feedback)
            s.battlePhase == BattlePhase.Playing -> BattleGameScreen(vm, s, feedback)
            else ->
                BattleResultsScreen(vm, s, onPlayAgain = { vm.backToLobby() }, onHome = {
                    vm.close()
                    if (!isPremium && context is Activity) {
                        vm.ads.showInterstitial(context) { onExit() }
                    } else onExit()
                })
        }

        if (s != null && conn != BattleConn.Open) {
            Surface(
                modifier = Modifier
                    .align(Alignment.TopCenter)
                    .padding(top = 8.dp)
                    .clip(RoundedCornerShape(50)),
                color = MaterialTheme.colorScheme.inverseSurface.copy(alpha = 0.9f),
            ) {
                Text(
                    tr[B.reconnecting],
                    modifier = Modifier.padding(horizontal = 16.dp, vertical = 6.dp),
                    style = MaterialTheme.typography.labelMedium,
                    color = MaterialTheme.colorScheme.inverseOnSurface,
                )
            }
        }
    }
}

// Small helpers to keep the container readable.
private fun fatalTitle(tr: Tr, err: BattleError): String = when (err) {
    BattleError.RoomFull -> tr[B.roomFull]
    BattleError.MatchStarted -> tr[B.matchStarted]
    BattleError.RoomNotFound -> tr[B.roomNotFound]
    BattleError.ConnectionLost -> tr[B.connectionLost]
    BattleError.NoPlayers -> tr[B.soloNone]
}

// ---------- Lobby ----------

@Composable
fun BattleLobbyScreen(vm: BattleViewModel, onExit: () -> Unit) {
    var showLeaderboard by rememberSaveable { mutableStateOf(false) }
    if (showLeaderboard) {
        BattleLeaderboardScreen(vm, onBack = { showLeaderboard = false })
        return
    }
    val tr by vm.tr.collectAsStateWithLifecycle()
    val settings by vm.settings.collectAsStateWithLifecycle()
    val isPremium by vm.premium.isPremium.collectAsStateWithLifecycle()
    val matchmaking by vm.matchmaking.collectAsStateWithLifecycle()
    val queueCount by vm.queueCount.collectAsStateWithLifecycle()
    val p = LocalPalette.current
    val feedback = rememberFeedback(settings)

    var mode by rememberSaveable { mutableStateOf(BattleMode.Race) }
    var difficulty by rememberSaveable { mutableStateOf("medium") }
    var code by rememberSaveable { mutableStateOf("") }
    var pendingAction by remember { mutableStateOf<(() -> Unit)?>(null) }
    var nicknameDraft by remember { mutableStateOf("") }

    // First visit: ask for a nickname before any battle action.
    val needName = settings.nickname.isBlank()
    pendingAction?.let { action ->
        AlertDialog(
            onDismissRequest = { pendingAction = null },
            title = { Text(tr[B.nickname]) },
            text = {
                OutlinedTextField(
                    value = nicknameDraft,
                    onValueChange = { nicknameDraft = it.take(24) },
                    singleLine = true,
                    placeholder = { Text(tr[B.nickname]) },
                )
            },
            confirmButton = {
                TextButton(onClick = {
                    if (nicknameDraft.isNotBlank()) {
                        vm.saveNickname(nicknameDraft)
                        pendingAction = null
                        action()
                    }
                }) { Text(tr[W.next]) }
            },
            dismissButton = {
                TextButton(onClick = { pendingAction = null }) { Text(tr[W.cancel]) }
            },
        )
    }

    fun guarded(action: () -> Unit) {
        if (needName) {
            nicknameDraft = ""
            pendingAction = action
        } else action()
    }

    GardenBackdrop {
        Column(Modifier.fillMaxSize()) {
            Column(
                Modifier
                    .weight(1f)
                    .fillMaxWidth()
                    .verticalScroll(rememberScrollState())
                    .padding(horizontal = 22.dp),
            ) {
                BackTopBar(tr[B.battleTitle], onBack = onExit)
                Spacer(Modifier.height(10.dp))
                Text(
                    tr[B.battleTitle],
                    style = MaterialTheme.typography.headlineLarge,
                    textAlign = TextAlign.Center,
                    modifier = Modifier.fillMaxWidth(),
                )
                Text(
                    tr[B.battleTagline],
                    style = MaterialTheme.typography.bodyMedium,
                    color = p.mutedForeground,
                    textAlign = TextAlign.Center,
                    modifier = Modifier.fillMaxWidth(),
                )
                Spacer(Modifier.height(20.dp))

                Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    ModeCard(
                        title = tr[B.modeRace],
                        desc = tr[B.modeRaceDesc],
                        icon = Icons.Rounded.Schedule,
                        selected = mode == BattleMode.Race,
                        onClick = { feedback.tap(); mode = BattleMode.Race },
                        modifier = Modifier.weight(1f),
                    )
                    ModeCard(
                        title = tr[B.modeGarden],
                        desc = tr[B.modeGardenDesc],
                        icon = Icons.Rounded.Eco,
                        selected = mode == BattleMode.Garden,
                        onClick = { feedback.tap(); mode = BattleMode.Garden },
                        modifier = Modifier.weight(1f),
                    )
                }
                Spacer(Modifier.height(16.dp))

                DifficultyChips(tr, difficulty) { d -> feedback.tap(); difficulty = d }
                Spacer(Modifier.height(20.dp))

                ActionButton(
                    text = tr[B.createRoom],
                    style = ButtonStyle.Primary,
                    feedback = feedback,
                    onClick = { guarded { vm.createRoom(mode, difficulty) } },
                )
                Spacer(Modifier.height(12.dp))

                OutlinedTextField(
                    value = code,
                    onValueChange = { raw ->
                        code = raw.uppercase().filter { it.isLetterOrDigit() }.take(4)
                    },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth(),
                    placeholder = { Text(tr[B.enterCode]) },
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Text),
                )
                Spacer(Modifier.height(12.dp))
                ActionButton(
                    text = tr[B.join],
                    enabled = code.length == 4,
                    style = ButtonStyle.Secondary,
                    feedback = feedback,
                    onClick = { guarded { vm.joinRoom(code) } },
                )
                Spacer(Modifier.height(12.dp))

                ActionButton(
                    text = tr[B.quickMatch],
                    icon = Icons.Rounded.People,
                    style = ButtonStyle.Secondary,
                    feedback = feedback,
                    onClick = { guarded { vm.quickMatch(mode, difficulty) } },
                )
                Spacer(Modifier.height(12.dp))

                ActionButton(
                    text = tr[B.leaderboard],
                    icon = Icons.Rounded.EmojiEvents,
                    style = ButtonStyle.Ghost,
                    onClick = { showLeaderboard = true },
                )
                Spacer(Modifier.height(24.dp))
            }
            if (!isPremium) {
                Box(Modifier.fillMaxWidth().background(p.card).navigationBarsPadding()) { BannerAd() }
            } else {
                Spacer(Modifier.navigationBarsPadding())
            }
        }
    }

    if (matchmaking) {
        var seconds by remember { mutableStateOf(0) }
        LaunchedEffect(Unit) {
            while (true) {
                delay(1_000)
                seconds += 1
            }
        }
        Box(
            Modifier
                .fillMaxSize()
                .background(p.background.copy(alpha = 0.86f)),
            contentAlignment = Alignment.Center,
        ) {
            Column(horizontalAlignment = Alignment.CenterHorizontally) {
                CircularProgressIndicator(color = p.primary)
                Spacer(Modifier.height(16.dp))
                Text(tr[B.quickMatchWaiting], color = p.foreground)
                Spacer(Modifier.height(6.dp))
                Text(
                    listOfNotNull(
                        tr[B.quickSeconds].format(seconds),
                        (tr[B.queueCount].format(queueCount)).takeIf { queueCount > 1 },
                    ).joinToString(" · "),
                    style = MaterialTheme.typography.labelMedium,
                    color = p.mutedForeground,
                )
                Spacer(Modifier.height(18.dp))
                ActionButton(text = tr[B.leave], style = ButtonStyle.Ghost, onClick = { vm.backToLobby() })
            }
        }
    }
}

@Composable
private fun ModeCard(
    title: String,
    desc: String,
    icon: androidx.compose.ui.graphics.vector.ImageVector,
    selected: Boolean,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val p = LocalPalette.current
    val shape = RoundedCornerShape(18.dp)
    Column(
        modifier
            .clip(shape)
            .background(if (selected) p.accent else p.card)
            .border(1.dp, if (selected) p.primary.copy(alpha = 0.5f) else p.border, shape)
            .clickable(onClick = onClick)
            .padding(14.dp),
    ) {
        Icon(icon, null, tint = p.primary, modifier = Modifier.size(34.dp))
        Spacer(Modifier.height(10.dp))
        Text(title, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
        Spacer(Modifier.height(4.dp))
        Text(desc, style = MaterialTheme.typography.bodySmall, color = p.mutedForeground)
    }
}

@Composable
private fun DifficultyChips(tr: Tr, selected: String, onPick: (String) -> Unit) {
    val p = LocalPalette.current
    val options = listOf("easy", "medium", "hard", "expert")
    Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
        options.forEach { key ->
            val isSel = key == selected
            Box(
                Modifier
                    .weight(1f)
                    .clip(RoundedCornerShape(50))
                    .background(if (isSel) p.primary else p.card)
                    .border(1.dp, if (isSel) p.primary else p.border, RoundedCornerShape(50))
                    .clickable { onPick(key) }
                    .padding(vertical = 10.dp),
                contentAlignment = Alignment.Center,
            ) {
                Text(
                    tr.difficulty(app.rork.p2zfu1ef50qgyr1nxlc2ue.engine.Difficulty.fromKey(key)),
                    style = MaterialTheme.typography.labelLarge,
                    color = if (isSel) p.primaryForeground else p.foreground,
                )
            }
        }
    }
}

// ---------- Waiting room ----------

@Composable
fun BattleRoomScreen(vm: BattleViewModel, s: BattleSnapshot, onLeave: () -> Unit) {
    val tr by vm.tr.collectAsStateWithLifecycle()
    val isPremium by vm.premium.isPremium.collectAsStateWithLifecycle()
    val settings by vm.settings.collectAsStateWithLifecycle()
    val p = LocalPalette.current
    val colors = rememberBattleColors(s.players.size)
    val feedback = rememberFeedback(settings)
    val clipboard = LocalClipboardManager.current
    val context = LocalContext.current
    val meIsHost = s.you == s.hostId

    GardenBackdrop {
        Column(Modifier.fillMaxSize()) {
            Column(
                Modifier
                    .weight(1f)
                    .fillMaxWidth()
                    .verticalScroll(rememberScrollState())
                    .padding(horizontal = 22.dp),
            ) {
                BackTopBar(tr[B.battleTitle], onBack = { vm.leave(); onLeave() })
                Spacer(Modifier.height(8.dp))

                // The code card, with copy + share.
                GardenCard {
                    Column(
                        Modifier.fillMaxWidth().padding(20.dp),
                        horizontalAlignment = Alignment.CenterHorizontally,
                    ) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Text(tr[B.roomCode], style = MaterialTheme.typography.labelLarge, color = p.mutedForeground)
                            Spacer(Modifier.width(8.dp))
                            IconButton(onClick = { clipboard.setText(AnnotatedString(s.code)); feedback.tap() }) {
                                Icon(Icons.Rounded.ContentCopy, null, tint = p.mutedForeground, modifier = Modifier.size(18.dp))
                            }
                            IconButton(onClick = {
                                val send = android.content.Intent(android.content.Intent.ACTION_SEND).apply {
                                    type = "text/plain"
                                    putExtra(
                                        android.content.Intent.EXTRA_TEXT,
                                        "${tr[B.battleTitle]} · ${tr[B.roomCode]}: ${s.code}",
                                    )
                                }
                                context.startActivity(android.content.Intent.createChooser(send, null))
                            }) {
                                Icon(Icons.Rounded.Share, null, tint = p.mutedForeground, modifier = Modifier.size(18.dp))
                            }
                        }
                        Text(
                            s.code,
                            style = MaterialTheme.typography.displaySmall,
                            fontWeight = FontWeight.Bold,
                            color = p.primary,
                        )
                        Text(
                            "${modeName(tr, s.mode)} · ${tr.difficulty(app.rork.p2zfu1ef50qgyr1nxlc2ue.engine.Difficulty.fromKey(s.difficulty))}",
                            style = MaterialTheme.typography.bodyMedium,
                            color = p.mutedForeground,
                        )
                    }
                }
                Spacer(Modifier.height(14.dp))

                // Player seats.
                GardenCard {
                    Column(Modifier.fillMaxWidth().padding(vertical = 6.dp)) {
                        s.players.forEachIndexed { i, pl ->
                            Row(
                                Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 10.dp),
                                verticalAlignment = Alignment.CenterVertically,
                            ) {
                                SeatAvatar(colors[i], i, 38.dp, connected = pl.connected)
                                Spacer(Modifier.width(12.dp))
                                Text(
                                    seatName(pl.name, pl.id == s.you, pl.host, tr),
                                    style = MaterialTheme.typography.bodyLarge,
                                    fontWeight = FontWeight.SemiBold,
                                    modifier = Modifier.weight(1f),
                                )
                                if (pl.connected) {
                                    Icon(
                                        Icons.Rounded.Eco,
                                        null,
                                        tint = p.primary,
                                        modifier = Modifier.size(20.dp).graphicsLayer { alpha = 0.9f },
                                    )
                                }
                            }
                        }
                    }
                }
                Spacer(Modifier.height(14.dp))

                // Waiting counter.
                Box(
                    Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(16.dp))
                        .border(1.dp, p.border, RoundedCornerShape(16.dp))
                        .padding(16.dp),
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Icon(Icons.Rounded.People, null, tint = p.primary)
                        Spacer(Modifier.width(10.dp))
                        Text(
                            tr[B.waitingPlayers].format(s.players.size, 4),
                            style = MaterialTheme.typography.bodyLarge,
                            fontWeight = FontWeight.SemiBold,
                        )
                    }
                }
                Spacer(Modifier.height(14.dp))

                if (s.mode == BattleMode.Garden) {
                    GardenCard {
                        Row(Modifier.fillMaxWidth().padding(16.dp), verticalAlignment = Alignment.CenterVertically) {
                            Icon(Icons.Rounded.Spa, null, tint = p.primary, modifier = Modifier.size(30.dp))
                            Spacer(Modifier.width(12.dp))
                            Column {
                                Text(
                                    tr[B.playersLabel].format(s.players.size, 9 / s.players.size),
                                    style = MaterialTheme.typography.bodyMedium,
                                    fontWeight = FontWeight.SemiBold,
                                )
                                Text(tr[B.draftNote], style = MaterialTheme.typography.bodySmall, color = p.mutedForeground)
                            }
                        }
                    }
                    Spacer(Modifier.height(16.dp))
                }

                if (meIsHost) {
                    ActionButton(
                        text = tr[B.startBattle],
                        style = ButtonStyle.Primary,
                        enabled = s.players.size >= 2,
                        trailing = if (s.players.size < 2) tr[B.waitingHost] else null,
                        feedback = feedback,
                        onClick = { vm.start() },
                    )
                } else {
                    Box(Modifier.fillMaxWidth(), contentAlignment = Alignment.Center) {
                        Text(tr[B.waitingHost], color = p.mutedForeground, style = MaterialTheme.typography.bodyLarge)
                    }
                }
                Spacer(Modifier.height(12.dp))
                ActionButton(
                    text = tr[B.leave],
                    style = ButtonStyle.Ghost,
                    onClick = { vm.leave(); onLeave() },
                )
                Spacer(Modifier.height(16.dp))
            }
            if (!isPremium) {
                Box(Modifier.fillMaxWidth().background(p.card).navigationBarsPadding()) { BannerAd() }
            } else {
                Spacer(Modifier.navigationBarsPadding())
            }
        }
    }
}

@Composable
fun modeName(tr: Tr, mode: BattleMode): String = if (mode == BattleMode.Race) tr[B.modeRace] else tr[B.modeGarden]

fun diffName(tr: Tr, difficulty: String): String = when (difficulty) {
    "easy" -> tr[W.easy]
    "hard" -> tr[W.hard]
    "expert" -> tr[W.expert]
    else -> tr[W.medium]
}

// ---------- The weekly leaderboard: one board scored on time, difficulty, hints ----------

@Composable
fun BattleLeaderboardScreen(vm: BattleViewModel, onBack: () -> Unit) {
    val tr by vm.tr.collectAsStateWithLifecycle()
    val settings by vm.settings.collectAsStateWithLifecycle()
    val p = LocalPalette.current
    var rows by remember { mutableStateOf<List<BattleLbRow>?>(null) }
    var refresh by remember { mutableStateOf(0) }

    LaunchedEffect(refresh) {
        rows = null
        rows = vm.leaderboard()
    }

    GardenBackdrop {
        Column(Modifier.fillMaxSize().padding(horizontal = 22.dp)) {
            BackTopBar(tr[B.leaderboard], onBack = onBack)
            Spacer(Modifier.height(6.dp))
            Text(
                tr[B.lbWeekly],
                style = MaterialTheme.typography.labelMedium,
                color = p.mutedForeground,
                textAlign = TextAlign.Center,
                modifier = Modifier.fillMaxWidth(),
            )
            Spacer(Modifier.height(12.dp))

            val list = rows
            when {
                list == null -> Box(Modifier.fillMaxWidth().weight(1f), contentAlignment = Alignment.Center) {
                    CircularProgressIndicator(color = p.primary)
                }
                list.isEmpty() -> Box(Modifier.fillMaxWidth().weight(1f), contentAlignment = Alignment.Center) {
                    Text(
                        tr[B.lbEmpty],
                        style = MaterialTheme.typography.bodyLarge,
                        color = p.mutedForeground,
                        textAlign = TextAlign.Center,
                    )
                }
                else -> Column(
                    Modifier.weight(1f).fillMaxWidth().verticalScroll(rememberScrollState()),
                    verticalArrangement = Arrangement.spacedBy(6.dp),
                ) {
                    list.forEach { row ->
                        val mine = row.playerId == settings.playerId
                        GardenCard(
                            if (mine)
                                Modifier
                                    .fillMaxWidth()
                                    .border(1.dp, p.primary, RoundedCornerShape(16.dp))
                            else Modifier.fillMaxWidth(),
                        ) {
                            Row(
                                Modifier.fillMaxWidth().padding(horizontal = 14.dp, vertical = 8.dp),
                                verticalAlignment = Alignment.CenterVertically,
                            ) {
                                Text(
                                    "${row.rank}",
                                    style = MaterialTheme.typography.titleMedium,
                                    fontWeight = FontWeight.Bold,
                                    color = if (row.rank <= 3) Color.hsl(45f, 0.70f, 0.4f) else p.mutedForeground,
                                    modifier = Modifier.width(32.dp),
                                )
                                Column(Modifier.weight(1f)) {
                                    Text(
                                        if (mine) "${row.name} · ${tr[B.you]}" else row.name,
                                        style = MaterialTheme.typography.bodyLarge,
                                        fontWeight = FontWeight.SemiBold,
                                        maxLines = 1,
                                    )
                                    Text(
                                        listOf(
                                            diffName(tr, row.difficulty),
                                            formatTime(row.finishMs),
                                            tr[B.hintsShort].format(row.hints),
                                        ).joinToString(" · "),
                                        style = MaterialTheme.typography.labelSmall,
                                        color = p.mutedForeground,
                                    )
                                }
                                Text(
                                    "%.1f".format(row.score / 1000.0) + tr[B.lbPts],
                                    style = MaterialTheme.typography.titleSmall,
                                    fontWeight = FontWeight.Bold,
                                    color = if (row.rank <= 3) Color.hsl(45f, 0.70f, 0.4f)
                                    else MaterialTheme.colorScheme.onSurface,
                                )
                                if (row.rank == 1) {
                                    Icon(
                                        Icons.Rounded.EmojiEvents,
                                        null,
                                        tint = Color.hsl(45f, 0.85f, 0.5f),
                                        modifier = Modifier.size(22.dp),
                                    )
                                }
                            }
                        }
                    }
                    Spacer(Modifier.height(16.dp))
                    ActionButton(tr[A.retry], { refresh++ }, style = ButtonStyle.Ghost)
                    Spacer(Modifier.height(24.dp))
                }
            }
        }
    }
}

private fun seatName(name: String, isYou: Boolean, isHost: Boolean, tr: Tr): String {
    var out = if (isYou) "$name · ${tr[B.you]}" else name
    if (isHost) out += " (${tr[B.host]})"
    return out
}

// ---------- The digit draft ----------

@Composable
fun BattleDraftScreen(vm: BattleViewModel, s: BattleSnapshot, feedback: app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.components.Feedback) {
    val tr by vm.tr.collectAsStateWithLifecycle()
    val p = LocalPalette.current
    val colors = rememberBattleColors(s.players.size)
    val draft = s.draft ?: return
    val currentId = draft.order.getOrNull(draft.idx)
    val isMyTurn = currentId == s.you
    val now by vm.now.collectAsStateWithLifecycle()
    val secondsLeft = vm.draftSecondsLeft(s)
    val currentName = s.players.firstOrNull { it.id == currentId }?.name ?: ""

    GardenBackdrop {
        Column(
            Modifier
                .fillMaxSize()
                .padding(horizontal = 22.dp),
        ) {
            BackTopBar(tr[B.battleTitle], onBack = { vm.leave() })
            Spacer(Modifier.height(6.dp))

            Text(
                if (isMyTurn) tr[B.draftTurn] else tr[B.draftWaiting].format(currentName),
                style = MaterialTheme.typography.headlineMedium,
                textAlign = TextAlign.Center,
                modifier = Modifier.fillMaxWidth(),
            )
            Spacer(Modifier.height(4.dp))
            Text(
                tr[B.playersLabel].format(s.players.size, 9 / s.players.size),
                style = MaterialTheme.typography.bodySmall,
                color = p.mutedForeground,
                textAlign = TextAlign.Center,
                modifier = Modifier.fillMaxWidth(),
            )
            Spacer(Modifier.height(16.dp))

            // Turn order with the countdown over the active seat.
            Box(
                Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(18.dp))
                    .background(p.accent.copy(alpha = 0.6f))
                    .padding(vertical = 12.dp, horizontal = 10.dp),
            ) {
                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.Center, verticalAlignment = Alignment.CenterVertically) {
                    s.players.forEachIndexed { i, pl ->
                        val active = pl.id == currentId
                        Column(horizontalAlignment = Alignment.CenterHorizontally) {
                            if (active) {
                                Text(
                                    "$secondsLeft",
                                    style = MaterialTheme.typography.titleMedium,
                                    color = p.primary,
                                    fontWeight = FontWeight.Bold,
                                )
                            }
                            SeatAvatar(colors[i], i, if (active) 44.dp else 36.dp, connected = pl.connected)
                            Text(
                                if (pl.id == s.you) tr[B.you] else pl.name,
                                style = MaterialTheme.typography.labelSmall,
                                maxLines = 1,
                            )
                        }
                        if (i < s.players.size - 1) {
                            Text("  →  ", color = p.mutedForeground)
                        }
                    }
                }
            }
            Spacer(Modifier.height(18.dp))

            // The 9 digits, taken ones marked with their owner's flower.
            GardenCard {
                Column(Modifier.fillMaxWidth().padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    for (row in 0 until 3) {
                        Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                            for (col in 0 until 3) {
                                val digit = row * 3 + col + 1
                                val ownerIdx = s.players.indexOfFirst { digit in it.digits }
                                val taken = ownerIdx >= 0
                                val canPick = isMyTurn && !taken
                                Box(
                                    Modifier
                                        .weight(1f)
                                        .aspectRatio(1f)
                                        .clip(CircleShape)
                                        .background(
                                            when {
                                                taken -> colors[ownerIdx].copy(alpha = 0.16f)
                                                canPick -> p.accent
                                                else -> p.muted.copy(alpha = 0.5f)
                                            }
                                        )
                                        .border(
                                            1.dp,
                                            when {
                                                taken -> colors[ownerIdx]
                                                canPick -> p.primary.copy(alpha = 0.4f)
                                                else -> p.border
                                            },
                                            CircleShape,
                                        )
                                        .clickable(enabled = canPick) { feedback.tap(); vm.pick(digit) },
                                    contentAlignment = Alignment.Center,
                                ) {
                                    if (taken) {
                                        Column(horizontalAlignment = Alignment.CenterHorizontally) {
                                            Icon(
                                                app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.battle.SEAT_ICONS[ownerIdx % 4],
                                                null,
                                                tint = colors[ownerIdx],
                                                modifier = Modifier.size(20.dp),
                                            )
                                        }
                                    }
                                    Text(
                                        "$digit",
                                        style = MaterialTheme.typography.displaySmall,
                                        fontWeight = FontWeight.SemiBold,
                                        color = if (taken) colors[ownerIdx] else p.foreground,
                                    )
                                }
                            }
                        }
                    }
                }
            }
            Spacer(Modifier.height(16.dp))

            // My digits so far.
            val my = s.players.firstOrNull { it.id == s.you }?.digits ?: emptyList()
            if (my.isNotEmpty()) {
                Box(Modifier.fillMaxWidth(), contentAlignment = Alignment.Center) {
                    Row(
                        Modifier
                            .clip(RoundedCornerShape(50))
                            .background(p.accent)
                            .padding(horizontal = 16.dp, vertical = 8.dp),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Icon(Icons.Rounded.Spa, null, tint = p.primary, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.width(8.dp))
                        Text(
                            "${tr[B.myDigits]}: ${my.sorted().joinToString(" ")}",
                            style = MaterialTheme.typography.labelLarge,
                            fontWeight = FontWeight.SemiBold,
                        )
                    }
                }
            }
            Spacer(Modifier.height(8.dp))
            Text(
                tr[B.autoPickNote],
                style = MaterialTheme.typography.bodySmall,
                color = p.mutedForeground,
                textAlign = TextAlign.Center,
                modifier = Modifier.fillMaxWidth(),
            )
        }
    }
}
