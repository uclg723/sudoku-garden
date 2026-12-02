package app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.screens

import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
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
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.BarChart
import androidx.compose.material.icons.rounded.CalendarMonth
import androidx.compose.material.icons.rounded.Eco
import androidx.compose.material.icons.rounded.Groups
import androidx.compose.material.icons.rounded.PlayArrow
import androidx.compose.material.icons.rounded.Settings
import androidx.compose.material.icons.rounded.Spa
import androidx.compose.material.icons.rounded.Verified
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import app.rork.p2zfu1ef50qgyr1nxlc2ue.data.A
import app.rork.p2zfu1ef50qgyr1nxlc2ue.data.B
import app.rork.p2zfu1ef50qgyr1nxlc2ue.data.W
import app.rork.p2zfu1ef50qgyr1nxlc2ue.data.formatTime
import app.rork.p2zfu1ef50qgyr1nxlc2ue.engine.todayDateStr
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.AppViewModel
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.StartRequest
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.components.ActionButton
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.components.BannerAd
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.components.ButtonStyle
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.components.GardenBackdrop
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.components.rememberFeedback
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.theme.LocalPalette
import java.util.Calendar

@Composable
fun HomeScreen(
    vm: AppViewModel,
    onStart: (StartRequest) -> Unit,
    onNewGame: () -> Unit,
    onBattle: () -> Unit,
    onStats: () -> Unit,
    onSettings: () -> Unit,
    onPaywall: () -> Unit,
) {
    val p = LocalPalette.current
    val tr by vm.tr.collectAsStateWithLifecycle()
    val settings by vm.settings.collectAsStateWithLifecycle()
    val saved by vm.saved.collectAsStateWithLifecycle()
    val dailyDone by vm.dailyDone.collectAsStateWithLifecycle()
    val isPremium by vm.premium.isPremium.collectAsStateWithLifecycle()
    val feedback = rememberFeedback(settings)

    LaunchedEffect(Unit) { vm.refreshHome() }

    val sway = rememberInfiniteTransition(label = "sway")
    val angle by sway.animateFloat(
        -6f, 6f,
        infiniteRepeatable(tween(2600, easing = FastOutSlowInEasing), RepeatMode.Reverse),
        label = "angle",
    )

    GardenBackdrop {
        Column(Modifier.fillMaxSize()) {
            Column(
                Modifier
                    .weight(1f)
                    .fillMaxWidth()
                    .verticalScroll(rememberScrollState())
                    .statusBarsPadding()
                    .padding(horizontal = 22.dp, vertical = 24.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.Center,
            ) {
                Column(Modifier.widthIn(max = 460.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                    Spacer(Modifier.height(24.dp))
                    Box(
                        Modifier
                            .size(92.dp)
                            .clip(RoundedCornerShape(30.dp))
                            .background(p.primary.copy(alpha = 0.12f))
                            .border(1.dp, p.primary.copy(alpha = 0.22f), RoundedCornerShape(30.dp)),
                        contentAlignment = Alignment.Center,
                    ) {
                        Icon(
                            Icons.Rounded.Spa, null, tint = p.primary,
                            modifier = Modifier.size(46.dp).graphicsLayer { rotationZ = angle },
                        )
                    }
                    Spacer(Modifier.height(18.dp))
                    Text(tr[W.appName], style = MaterialTheme.typography.headlineLarge, color = p.foreground, textAlign = TextAlign.Center)
                    Text(tr[W.tagline], style = MaterialTheme.typography.bodyMedium, color = p.mutedForeground)
                    Spacer(Modifier.height(14.dp))
                    PremiumChip(isPremium = isPremium, label = if (isPremium) tr[A.premiumName] else tr[A.removeAds], onClick = onPaywall)
                    Spacer(Modifier.height(26.dp))

                    Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        saved?.let { s ->
                            ActionButton(
                                text = tr[W.continueGame],
                                onClick = { onStart(StartRequest.Continue) },
                                icon = Icons.Rounded.PlayArrow,
                                style = ButtonStyle.Primary,
                                trailing = "${tr.difficulty(s.difficulty)} · ${formatTime(s.elapsedMs)}",
                                feedback = feedback,
                            )
                        }
                        ActionButton(
                            text = tr[W.newGame],
                            onClick = onNewGame,
                            icon = Icons.Rounded.Eco,
                            style = if (saved == null) ButtonStyle.Primary else ButtonStyle.Secondary,
                            feedback = feedback,
                        )
                        ActionButton(
                            text = tr[W.dailyChallenge],
                            onClick = { onStart(StartRequest.Daily) },
                            icon = Icons.Rounded.CalendarMonth,
                            enabled = !dailyDone,
                            trailing = if (dailyDone) tr[W.dailyDoneToday] else todayDateStr(),
                            feedback = feedback,
                        )
                        ActionButton(
                            text = tr[B.battleTitle],
                            onClick = onBattle,
                            icon = Icons.Rounded.Groups,
                            trailing = tr[B.battleTagline],
                            feedback = feedback,
                        )
                        ActionButton(tr[W.statistics], onStats, icon = Icons.Rounded.BarChart, feedback = feedback)
                        ActionButton(tr[W.settings], onSettings, icon = Icons.Rounded.Settings, feedback = feedback)
                    }
                    Spacer(Modifier.height(28.dp))
                    Text(
                        "${tr[W.appName]} · ${Calendar.getInstance().get(Calendar.YEAR)}",
                        style = MaterialTheme.typography.labelSmall,
                        color = p.mutedForeground.copy(alpha = 0.7f),
                    )
                }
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
private fun PremiumChip(isPremium: Boolean, label: String, onClick: () -> Unit) {
    val p = LocalPalette.current
    Row(
        Modifier
            .clip(RoundedCornerShape(50))
            .background(if (isPremium) p.accent else p.primary.copy(alpha = 0.1f))
            .clickable(onClick = onClick)
            .padding(horizontal = 14.dp, vertical = 7.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Icon(if (isPremium) Icons.Rounded.Verified else Icons.Rounded.Spa, null, tint = p.primary, modifier = Modifier.size(16.dp))
        Spacer(Modifier.size(6.dp))
        Text(label, style = MaterialTheme.typography.labelLarge, color = p.accentForeground, fontWeight = FontWeight.SemiBold)
    }
}
