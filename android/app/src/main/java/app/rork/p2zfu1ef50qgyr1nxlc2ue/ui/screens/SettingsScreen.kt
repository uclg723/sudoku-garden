package app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.screens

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
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Check
import androidx.compose.material.icons.rounded.Restore
import androidx.compose.material.icons.rounded.School
import androidx.compose.material.icons.rounded.Spa
import androidx.compose.material.icons.rounded.Verified
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import app.rork.p2zfu1ef50qgyr1nxlc2ue.data.A
import app.rork.p2zfu1ef50qgyr1nxlc2ue.data.Lang
import app.rork.p2zfu1ef50qgyr1nxlc2ue.data.ThemeName
import app.rork.p2zfu1ef50qgyr1nxlc2ue.data.W
import app.rork.p2zfu1ef50qgyr1nxlc2ue.monetization.PurchaseOutcome
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.AppViewModel
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.components.BackTopBar
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.components.GardenBackdrop
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.components.GardenCard
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.components.SectionLabel
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.components.rememberFeedback
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.theme.LocalPalette
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.theme.paletteFor
import kotlinx.coroutines.launch

@Composable
fun SettingsScreen(vm: AppViewModel, onBack: () -> Unit, onPaywall: () -> Unit, onTutorial: () -> Unit) {
    val p = LocalPalette.current
    val tr by vm.tr.collectAsStateWithLifecycle()
    val s by vm.settings.collectAsStateWithLifecycle()
    val isPremium by vm.premium.isPremium.collectAsStateWithLifecycle()
    val feedback = rememberFeedback(s)
    val snackbar = remember { SnackbarHostState() }
    val scope = rememberCoroutineScope()
    var confirmReset by remember { mutableStateOf(false) }

    GardenBackdrop {
        Box(Modifier.fillMaxSize()) {
            Column(Modifier.fillMaxSize().statusBarsPadding().navigationBarsPadding()) {
                BackTopBar(tr[W.settings], onBack)
                Column(
                    Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(horizontal = 20.dp),
                    horizontalAlignment = Alignment.CenterHorizontally,
                ) {
                    Column(Modifier.widthIn(max = 520.dp)) {
                        // Premium
                        GardenCard {
                            Row(
                                Modifier.fillMaxWidth().clickable { if (!isPremium) onPaywall() }.padding(16.dp),
                                verticalAlignment = Alignment.CenterVertically,
                            ) {
                                Box(
                                    Modifier.size(44.dp).clip(RoundedCornerShape(14.dp)).background(p.primary.copy(alpha = 0.12f)),
                                    contentAlignment = Alignment.Center,
                                ) { Icon(if (isPremium) Icons.Rounded.Verified else Icons.Rounded.Spa, null, tint = p.primary) }
                                Spacer(Modifier.size(14.dp))
                                Column(Modifier.weight(1f)) {
                                    Text(tr[A.premiumName], style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold, color = p.foreground)
                                    Text(
                                        if (isPremium) tr[A.premiumActive] else tr[A.paywallSubtitle],
                                        style = MaterialTheme.typography.bodySmall, color = p.mutedForeground,
                                    )
                                }
                            }
                        }
                        Spacer(Modifier.height(8.dp))
                        TextButton(onClick = {
                            vm.premium.restore { outcome ->
                                val msg = when (outcome) {
                                    PurchaseOutcome.Success -> tr[A.restored]
                                    PurchaseOutcome.NothingToRestore -> tr[A.nothingToRestore]
                                    PurchaseOutcome.Unavailable -> tr[A.storeUnavailable]
                                    is PurchaseOutcome.Failed -> tr[A.purchaseFailed].format(outcome.message)
                                    PurchaseOutcome.Cancelled -> null
                                }
                                if (msg != null) scope.launch { snackbar.showSnackbar(msg) }
                            }
                        }) {
                            Icon(Icons.Rounded.Restore, null, modifier = Modifier.size(18.dp), tint = p.primary)
                            Spacer(Modifier.size(6.dp))
                            Text(tr[A.restore], color = p.primary)
                        }

                        Spacer(Modifier.height(12.dp))
                        SectionLabel(tr[W.theme])
                        Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                            ThemeName.entries.forEach { t ->
                                val tp = paletteFor(t)
                                val on = s.theme == t
                                Column(
                                    Modifier
                                        .weight(1f)
                                        .clip(RoundedCornerShape(18.dp))
                                        .background(tp.background)
                                        .border(if (on) 2.dp else 1.dp, if (on) p.primary else p.border, RoundedCornerShape(18.dp))
                                        .clickable { feedback.tap(); vm.updateSettings { it.copy(theme = t) } }
                                        .padding(12.dp),
                                    horizontalAlignment = Alignment.CenterHorizontally,
                                ) {
                                    Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                                        listOf(tp.primary, tp.selected, tp.card).forEach {
                                            Box(Modifier.size(14.dp).clip(CircleShape).background(it).border(1.dp, tp.border, CircleShape))
                                        }
                                    }
                                    Spacer(Modifier.height(8.dp))
                                    Text(
                                        when (t) {
                                            ThemeName.Light -> tr[W.lightTheme]
                                            ThemeName.Dark -> tr[W.darkTheme]
                                            ThemeName.Warm -> tr[W.calmWarmTheme]
                                        },
                                        style = MaterialTheme.typography.labelLarge, color = tp.foreground, maxLines = 1,
                                    )
                                }
                            }
                        }

                        Spacer(Modifier.height(18.dp))
                        SectionLabel(tr[W.language])
                        GardenCard {
                            Column {
                                Lang.entries.forEachIndexed { i, l ->
                                    if (i > 0) HorizontalDivider(color = p.border)
                                    Row(
                                        Modifier.fillMaxWidth().clickable { feedback.tap(); vm.updateSettings { it.copy(language = l.code) } }
                                            .padding(horizontal = 18.dp, vertical = 14.dp),
                                        verticalAlignment = Alignment.CenterVertically,
                                    ) {
                                        Text(l.label, style = MaterialTheme.typography.bodyLarge, color = p.foreground, modifier = Modifier.weight(1f))
                                        if (s.lang == l) Icon(Icons.Rounded.Check, null, tint = p.primary)
                                    }
                                }
                            }
                        }

                        Spacer(Modifier.height(18.dp))
                        SectionLabel(tr[W.settings])
                        GardenCard {
                            Column {
                                ToggleRow(tr[W.sound], s.sound) { v -> vm.updateSettings { it.copy(sound = v) } }
                                HorizontalDivider(color = p.border)
                                ToggleRow(tr[W.haptics], s.haptics) { v -> vm.updateSettings { it.copy(haptics = v) } }
                                HorizontalDivider(color = p.border)
                                ToggleRow(tr[W.timer], s.timer) { v -> vm.updateSettings { it.copy(timer = v) } }
                                HorizontalDivider(color = p.border)
                                ToggleRow(tr[W.mistakeLimit], s.mistakeLimit, sub = if (s.mistakeLimit) "${s.maxMistakes}" else tr[W.mistakesOff]) { v ->
                                    vm.updateSettings { it.copy(mistakeLimit = v) }
                                }
                                HorizontalDivider(color = p.border)
                                ToggleRow(tr[W.highlightMatches], s.highlightMatches) { v -> vm.updateSettings { it.copy(highlightMatches = v) } }
                            }
                        }

                        Spacer(Modifier.height(18.dp))
                        GardenCard {
                            Column {
                                LinkRow(tr[W.tutorialTitle], Icons.Rounded.School, p.foreground) { onTutorial() }
                                HorizontalDivider(color = p.border)
                                LinkRow(tr[W.resetStats], null, p.destructive) { confirmReset = true }
                            }
                        }
                        Spacer(Modifier.height(36.dp))
                    }
                }
            }
            SnackbarHost(snackbar, Modifier.align(Alignment.BottomCenter).navigationBarsPadding())
        }
    }

    if (confirmReset) {
        AlertDialog(
            onDismissRequest = { confirmReset = false },
            title = { Text(tr[W.resetStats]) },
            text = { Text(tr[W.resetStatsConfirm]) },
            confirmButton = { TextButton(onClick = { confirmReset = false; vm.resetStats() }) { Text(tr[W.resetStats], color = p.destructive) } },
            dismissButton = { TextButton(onClick = { confirmReset = false }) { Text(tr[W.cancel]) } },
            containerColor = p.card,
        )
    }
}

@Composable
private fun ToggleRow(label: String, checked: Boolean, sub: String? = null, onChange: (Boolean) -> Unit) {
    val p = LocalPalette.current
    Row(
        Modifier.fillMaxWidth().clickable { onChange(!checked) }.padding(horizontal = 18.dp, vertical = 10.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Column(Modifier.weight(1f)) {
            Text(label, style = MaterialTheme.typography.bodyLarge, color = p.foreground)
            if (sub != null) Text(sub, style = MaterialTheme.typography.bodySmall, color = p.mutedForeground)
        }
        Switch(checked = checked, onCheckedChange = onChange, colors = SwitchDefaults.colors(checkedTrackColor = p.primary))
    }
}

@Composable
private fun LinkRow(label: String, icon: ImageVector?, color: androidx.compose.ui.graphics.Color, onClick: () -> Unit) {
    Row(
        Modifier.fillMaxWidth().clickable(onClick = onClick).padding(horizontal = 18.dp, vertical = 16.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        if (icon != null) {
            Icon(icon, null, tint = color, modifier = Modifier.size(20.dp))
            Spacer(Modifier.size(12.dp))
        }
        Text(label, style = MaterialTheme.typography.bodyLarge, color = color, fontWeight = FontWeight.Medium)
    }
}
