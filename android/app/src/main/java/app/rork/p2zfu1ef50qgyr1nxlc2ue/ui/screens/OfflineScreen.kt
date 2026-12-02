package app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.screens

import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Refresh
import androidx.compose.material.icons.rounded.Spa
import androidx.compose.material.icons.rounded.WifiOff
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import app.rork.p2zfu1ef50qgyr1nxlc2ue.data.A
import app.rork.p2zfu1ef50qgyr1nxlc2ue.monetization.PurchaseOutcome
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.AppViewModel
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.components.ActionButton
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.components.ButtonStyle
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.components.GardenBackdrop
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.components.rememberFeedback
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.theme.LocalPalette
import kotlinx.coroutines.launch

/** Full-screen gate for free users without a connection. */
@Composable
fun OfflineScreen(vm: AppViewModel, onUnlock: () -> Unit) {
    val p = LocalPalette.current
    val tr by vm.tr.collectAsStateWithLifecycle()
    val settings by vm.settings.collectAsStateWithLifecycle()
    val feedback = rememberFeedback(settings)
    val snackbar = remember { SnackbarHostState() }
    val scope = rememberCoroutineScope()

    val breathe = rememberInfiniteTransition(label = "breathe")
    val s by breathe.animateFloat(0.94f, 1.06f, infiniteRepeatable(tween(1800, easing = FastOutSlowInEasing), RepeatMode.Reverse), label = "s")

    GardenBackdrop {
        Box(Modifier.fillMaxSize()) {
            Column(
                Modifier.fillMaxSize().statusBarsPadding().navigationBarsPadding().padding(28.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = androidx.compose.foundation.layout.Arrangement.Center,
            ) {
                Box(
                    Modifier.size(112.dp).graphicsLayer { scaleX = s; scaleY = s }.clip(CircleShape).background(p.muted),
                    contentAlignment = Alignment.Center,
                ) { Icon(Icons.Rounded.WifiOff, null, tint = p.primary, modifier = Modifier.size(50.dp)) }
                Spacer(Modifier.height(26.dp))
                Text(tr[A.offlineTitle], style = MaterialTheme.typography.headlineMedium, color = p.foreground, textAlign = TextAlign.Center)
                Spacer(Modifier.height(10.dp))
                Text(
                    tr[A.offlineBody], style = MaterialTheme.typography.bodyLarge, color = p.mutedForeground,
                    textAlign = TextAlign.Center, modifier = Modifier.widthIn(max = 380.dp),
                )
                Spacer(Modifier.height(30.dp))
                Column(Modifier.widthIn(max = 380.dp)) {
                    ActionButton(
                        text = tr[A.retry], icon = Icons.Rounded.Refresh, style = ButtonStyle.Secondary,
                        onClick = { vm.connectivity.recheck() }, feedback = feedback,
                    )
                    Spacer(Modifier.height(12.dp))
                    ActionButton(
                        text = tr[A.unlock], icon = Icons.Rounded.Spa, style = ButtonStyle.Primary,
                        onClick = onUnlock, feedback = feedback,
                    )
                }
                Spacer(Modifier.height(8.dp))
                TextButton(onClick = {
                    vm.premium.restore { o ->
                        val msg = when (o) {
                            PurchaseOutcome.Success -> tr[A.restored]
                            PurchaseOutcome.NothingToRestore -> tr[A.nothingToRestore]
                            PurchaseOutcome.Cancelled -> null
                            PurchaseOutcome.Unavailable -> tr[A.storeUnavailable]
                            is PurchaseOutcome.Failed -> tr[A.purchaseFailed].format(o.message)
                        }
                        if (msg != null) scope.launch { snackbar.showSnackbar(msg) }
                    }
                }) { Text(tr[A.restore], color = p.primary, fontWeight = FontWeight.SemiBold) }
            }
            SnackbarHost(snackbar, Modifier.align(Alignment.BottomCenter).navigationBarsPadding())
        }
    }
}
