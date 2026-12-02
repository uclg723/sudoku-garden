package app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.screens

import androidx.activity.compose.BackHandler
import androidx.activity.compose.LocalActivity
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.spring
import androidx.compose.foundation.background
import androidx.compose.foundation.border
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
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.AutoAwesome
import androidx.compose.material.icons.rounded.Home
import androidx.compose.material.icons.rounded.LocalFlorist
import androidx.compose.material.icons.rounded.Refresh
import androidx.compose.material.icons.rounded.Spa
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
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import app.rork.p2zfu1ef50qgyr1nxlc2ue.data.W
import app.rork.p2zfu1ef50qgyr1nxlc2ue.data.formatTime
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.AppViewModel
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.components.ActionButton
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.components.ButtonStyle
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.components.Celebration
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.components.CelebrationMode
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.components.GardenBackdrop
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.components.rememberFeedback
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.theme.LocalPalette

private const val FAST_FINISH_MS = 5 * 60 * 1000L

@Composable
fun CompletionScreen(vm: AppViewModel, onPlayAgain: () -> Unit, onHome: () -> Unit) {
    val p = LocalPalette.current
    val tr by vm.tr.collectAsStateWithLifecycle()
    val settings by vm.settings.collectAsStateWithLifecycle()
    val isPremium by vm.premium.isPremium.collectAsStateWithLifecycle()
    val feedback = rememberFeedback(settings)
    val activity = LocalActivity.current
    val result = vm.lastResult

    LaunchedEffect(result) { if (result == null) onHome() }
    if (result == null) return

    val fast = result.elapsedMs <= FAST_FINISH_MS
    var leaving by remember { mutableStateOf(false) }

    // Free users see one interstitial when they leave the celebration.
    fun leave(next: () -> Unit) {
        if (leaving) return
        leaving = true
        if (!isPremium && activity != null) vm.ads.showInterstitial(activity) { next() } else next()
    }
    BackHandler { leave(onHome) }

    val enter = remember { Animatable(0f) }
    LaunchedEffect(Unit) { enter.animateTo(1f, spring(dampingRatio = Spring.DampingRatioMediumBouncy, stiffness = Spring.StiffnessLow)) }

    GardenBackdrop {
        Celebration(if (fast) CelebrationMode.Fireworks else CelebrationMode.Bloom, stemColor = p.primary.copy(alpha = 0.75f))
        Column(
            Modifier.fillMaxSize().statusBarsPadding().navigationBarsPadding().verticalScroll(rememberScrollState()).padding(22.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.Center,
        ) {
            Column(
                Modifier.widthIn(max = 440.dp).graphicsLayer {
                    alpha = enter.value.coerceIn(0f, 1f)
                    val s = 0.9f + 0.1f * enter.value
                    scaleX = s; scaleY = s
                },
                horizontalAlignment = Alignment.CenterHorizontally,
            ) {
                Spacer(Modifier.height(40.dp))
                Box(
                    Modifier.size(100.dp).clip(CircleShape).background(p.card).border(1.dp, p.primary.copy(alpha = 0.3f), CircleShape),
                    contentAlignment = Alignment.Center,
                ) { Icon(Icons.Rounded.Spa, null, tint = p.primary, modifier = Modifier.size(52.dp)) }
                Spacer(Modifier.height(18.dp))
                Text(tr[W.completedTitle], style = MaterialTheme.typography.headlineMedium, color = p.foreground, textAlign = TextAlign.Center)
                Text(
                    tr[W.completedSubtitle] + if (result.isDaily) " · ${tr[W.dailyTitle]}" else "",
                    style = MaterialTheme.typography.bodyMedium, color = p.mutedForeground,
                )
                Spacer(Modifier.height(12.dp))
                Row(
                    Modifier.clip(RoundedCornerShape(50)).background(p.card).border(1.dp, p.border, RoundedCornerShape(50))
                        .padding(horizontal = 14.dp, vertical = 7.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Icon(if (fast) Icons.Rounded.AutoAwesome else Icons.Rounded.LocalFlorist, null, tint = p.primary, modifier = Modifier.size(16.dp))
                    Spacer(Modifier.size(6.dp))
                    Text(if (fast) tr[W.celebrateFast] else tr[W.celebrateBloom], style = MaterialTheme.typography.labelLarge, color = p.foreground)
                }
                Spacer(Modifier.height(22.dp))
                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    ResultStat(tr[W.time], formatTime(result.elapsedMs), Modifier.weight(1f))
                    ResultStat(tr[W.mistakes], "${result.mistakes}", Modifier.weight(1f))
                    ResultStat(tr[W.hintsUsed], "${result.hintsUsed}", Modifier.weight(1f))
                }
                Spacer(Modifier.height(10.dp))
                Box(
                    Modifier.fillMaxWidth().clip(RoundedCornerShape(16.dp)).background(p.card).border(1.dp, p.border, RoundedCornerShape(16.dp))
                        .padding(14.dp),
                    contentAlignment = Alignment.Center,
                ) { Text(tr.difficulty(result.difficulty), style = MaterialTheme.typography.bodyMedium, color = p.mutedForeground) }
                Spacer(Modifier.height(28.dp))
                ActionButton(tr[W.playAgain], { leave(onPlayAgain) }, icon = Icons.Rounded.Refresh, style = ButtonStyle.Primary, feedback = feedback)
                Spacer(Modifier.height(10.dp))
                ActionButton(tr[W.backHome], { leave(onHome) }, icon = Icons.Rounded.Home, feedback = feedback)
                Spacer(Modifier.height(40.dp))
            }
        }
    }
}

@Composable
private fun ResultStat(label: String, value: String, modifier: Modifier) {
    val p = LocalPalette.current
    Column(
        modifier.clip(RoundedCornerShape(16.dp)).background(p.card).border(1.dp, p.border, RoundedCornerShape(16.dp))
            .padding(vertical = 14.dp, horizontal = 6.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Text(value, style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold, color = p.foreground)
        Text(label, style = MaterialTheme.typography.labelSmall, color = p.mutedForeground, maxLines = 1)
    }
}
