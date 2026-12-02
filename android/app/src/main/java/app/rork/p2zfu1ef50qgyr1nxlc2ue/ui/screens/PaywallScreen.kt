package app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.screens

import androidx.activity.compose.LocalActivity
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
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
import androidx.compose.material.icons.rounded.AllInclusive
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.Favorite
import androidx.compose.material.icons.rounded.Lightbulb
import androidx.compose.material.icons.rounded.Spa
import androidx.compose.material.icons.rounded.Verified
import androidx.compose.material.icons.rounded.WifiOff
import androidx.compose.material.icons.rounded.Block
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import app.rork.p2zfu1ef50qgyr1nxlc2ue.data.A
import app.rork.p2zfu1ef50qgyr1nxlc2ue.monetization.PurchaseOutcome
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.AppViewModel
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.components.ActionButton
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.components.ButtonStyle
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.components.GardenBackdrop
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.components.GardenCard
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.theme.LocalPalette
import kotlinx.coroutines.launch

const val TERMS_URL = "https://sudoku-garden-4j8ydgx.rork.app/terms"
const val PRIVACY_URL = "https://sudoku-garden-4j8ydgx.rork.app/privacy"

@Composable
fun PaywallScreen(vm: AppViewModel, onClose: () -> Unit) {
    val p = LocalPalette.current
    val tr by vm.tr.collectAsStateWithLifecycle()
    val isPremium by vm.premium.isPremium.collectAsStateWithLifecycle()
    val price by vm.premium.price.collectAsStateWithLifecycle()
    val activity = LocalActivity.current
    val uri = LocalUriHandler.current
    val snackbar = remember { SnackbarHostState() }
    val scope = rememberCoroutineScope()
    var busy by remember { mutableStateOf(false) }

    LaunchedEffect(Unit) { vm.premium.refresh() }

    fun handle(outcome: PurchaseOutcome) {
        busy = false
        val msg = when (outcome) {
            PurchaseOutcome.Success -> null
            PurchaseOutcome.Cancelled -> null
            PurchaseOutcome.NothingToRestore -> tr[A.nothingToRestore]
            PurchaseOutcome.Unavailable -> tr[A.storeUnavailable]
            is PurchaseOutcome.Failed -> tr[A.purchaseFailed].format(outcome.message)
        }
        if (msg != null) scope.launch { snackbar.showSnackbar(msg) }
    }

    val sway = rememberInfiniteTransition(label = "sway")
    val bob by sway.animateFloat(-4f, 4f, infiniteRepeatable(tween(2200, easing = FastOutSlowInEasing), RepeatMode.Reverse), label = "bob")

    GardenBackdrop {
        Box(Modifier.fillMaxSize()) {
            Column(
                Modifier.fillMaxSize().statusBarsPadding().navigationBarsPadding().verticalScroll(rememberScrollState()).padding(horizontal = 22.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
            ) {
                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.End) {
                    IconButton(onClick = onClose) { Icon(Icons.Rounded.Close, contentDescription = null, tint = p.mutedForeground) }
                }
                Column(Modifier.widthIn(max = 460.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                    Box(
                        Modifier.size(96.dp).graphicsLayer { translationY = bob }.clip(CircleShape)
                            .background(p.primary).border(4.dp, p.accent, CircleShape),
                        contentAlignment = Alignment.Center,
                    ) { Icon(if (isPremium) Icons.Rounded.Verified else Icons.Rounded.Spa, null, tint = p.primaryForeground, modifier = Modifier.size(48.dp)) }
                    Spacer(Modifier.height(18.dp))
                    Text(tr[A.premiumName].uppercase(), style = MaterialTheme.typography.labelLarge, color = p.primary, letterSpacing = 2.sp)
                    Spacer(Modifier.height(4.dp))
                    Text(tr[A.paywallTitle], style = MaterialTheme.typography.headlineMedium, color = p.foreground, textAlign = TextAlign.Center)
                    Spacer(Modifier.height(6.dp))
                    Text(tr[A.paywallSubtitle], style = MaterialTheme.typography.bodyMedium, color = p.mutedForeground, textAlign = TextAlign.Center)
                    Spacer(Modifier.height(22.dp))

                    GardenCard {
                        Column(Modifier.padding(vertical = 6.dp)) {
                            Benefit(Icons.Rounded.Block, tr[A.benefitNoAds])
                            Benefit(Icons.Rounded.WifiOff, tr[A.benefitOffline])
                            Benefit(Icons.Rounded.Lightbulb, tr[A.benefitHints])
                            Benefit(Icons.Rounded.Favorite, tr[A.benefitSupport])
                        }
                    }
                    Spacer(Modifier.height(22.dp))

                    if (isPremium) {
                        Text(tr[A.premiumActive], style = MaterialTheme.typography.titleMedium, color = p.primary, fontWeight = FontWeight.SemiBold)
                    } else {
                        // Billed amount is the largest text on the screen.
                        Text(
                            price ?: tr[A.loadingPrice],
                            style = MaterialTheme.typography.displaySmall.copy(fontSize = if (price != null) 44.sp else 22.sp),
                            color = p.foreground,
                        )
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Icon(Icons.Rounded.AllInclusive, null, tint = p.mutedForeground, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.size(6.dp))
                            Text(tr[A.oneTime], style = MaterialTheme.typography.bodySmall, color = p.mutedForeground)
                        }
                        Spacer(Modifier.height(16.dp))
                        Box(contentAlignment = Alignment.Center) {
                            ActionButton(
                                text = if (busy) " " else price?.let { tr[A.unlockFor].format(it) } ?: tr[A.unlock],
                                onClick = {
                                    if (activity != null && !busy) {
                                        busy = true
                                        vm.premium.purchase(activity) { handle(it) }
                                    }
                                },
                                style = ButtonStyle.Primary,
                                enabled = !busy,
                            )
                            if (busy) CircularProgressIndicator(Modifier.size(24.dp), color = p.primaryForeground, strokeWidth = 2.5.dp)
                        }
                    }
                    Spacer(Modifier.height(8.dp))
                    TextButton(onClick = {
                        if (!busy) { busy = true; vm.premium.restore { o ->
                            handle(o)
                            if (o == PurchaseOutcome.Success) scope.launch { snackbar.showSnackbar(tr[A.restored]) }
                        } }
                    }) { Text(tr[A.restore], color = p.primary, fontWeight = FontWeight.SemiBold) }
                    Row(horizontalArrangement = Arrangement.Center) {
                        TextButton(onClick = { uri.openUri(TERMS_URL) }) { Text(tr[A.terms], color = p.mutedForeground, style = MaterialTheme.typography.labelMedium) }
                        Text("·", color = p.mutedForeground, modifier = Modifier.align(Alignment.CenterVertically))
                        TextButton(onClick = { uri.openUri(PRIVACY_URL) }) { Text(tr[A.privacy], color = p.mutedForeground, style = MaterialTheme.typography.labelMedium) }
                    }
                    Spacer(Modifier.height(24.dp))
                }
            }
            SnackbarHost(snackbar, Modifier.align(Alignment.BottomCenter).navigationBarsPadding())
        }
    }

    // Close automatically once the purchase lands.
    var wasPremium by remember { mutableStateOf(isPremium) }
    LaunchedEffect(isPremium) {
        if (isPremium && !wasPremium) {
            snackbar.showSnackbar(tr[A.purchaseThanks])
            onClose()
        }
        wasPremium = isPremium
    }
}

@Composable
private fun Benefit(icon: ImageVector, text: String) {
    val p = LocalPalette.current
    Row(Modifier.fillMaxWidth().padding(horizontal = 18.dp, vertical = 11.dp), verticalAlignment = Alignment.CenterVertically) {
        Box(Modifier.size(34.dp).clip(RoundedCornerShape(11.dp)).background(p.accent), contentAlignment = Alignment.Center) {
            Icon(icon, null, tint = p.accentForeground, modifier = Modifier.size(18.dp))
        }
        Spacer(Modifier.size(14.dp))
        Text(text, style = MaterialTheme.typography.bodyLarge, color = p.foreground)
    }
}
