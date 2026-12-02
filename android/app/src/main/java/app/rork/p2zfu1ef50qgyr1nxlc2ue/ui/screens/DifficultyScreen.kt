package app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.screens

import androidx.compose.animation.animateColorAsState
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
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Eco
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import app.rork.p2zfu1ef50qgyr1nxlc2ue.data.A
import app.rork.p2zfu1ef50qgyr1nxlc2ue.data.W
import app.rork.p2zfu1ef50qgyr1nxlc2ue.data.formatTime
import app.rork.p2zfu1ef50qgyr1nxlc2ue.engine.Difficulty
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.AppViewModel
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.components.ActionButton
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.components.BackTopBar
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.components.ButtonStyle
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.components.GardenBackdrop
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.components.GardenCard
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.components.SectionLabel
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.components.rememberFeedback
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.theme.LocalPalette

@Composable
fun DifficultyScreen(vm: AppViewModel, onBack: () -> Unit, onStart: (Difficulty, Boolean) -> Unit) {
    val p = LocalPalette.current
    val tr by vm.tr.collectAsStateWithLifecycle()
    val settings by vm.settings.collectAsStateWithLifecycle()
    val stats by vm.stats.collectAsStateWithLifecycle()
    val feedback = rememberFeedback(settings)
    var selected by rememberSaveable { mutableStateOf(Difficulty.Easy) }
    var practice by rememberSaveable { mutableStateOf(false) }

    GardenBackdrop {
        Column(Modifier.fillMaxSize().statusBarsPadding().navigationBarsPadding()) {
            BackTopBar(tr[W.newGameTitle], onBack)
            Column(
                Modifier.weight(1f).fillMaxWidth().verticalScroll(rememberScrollState()).padding(horizontal = 20.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
            ) {
                Column(Modifier.widthIn(max = 480.dp)) {
                    SectionLabel(tr[W.difficulty])
                    Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        Difficulty.entries.forEachIndexed { idx, d ->
                            val on = d == selected
                            val bg by animateColorAsState(if (on) p.accent else p.card, label = "bg")
                            val border by animateColorAsState(if (on) p.primary else p.border, label = "border")
                            val best = stats.of(d).bestMs
                            Row(
                                Modifier
                                    .fillMaxWidth()
                                    .clip(RoundedCornerShape(18.dp))
                                    .background(bg)
                                    .border(if (on) 2.dp else 1.dp, border, RoundedCornerShape(18.dp))
                                    .clickable { feedback.tap(); selected = d }
                                    .padding(horizontal = 18.dp, vertical = 16.dp),
                                verticalAlignment = Alignment.CenterVertically,
                            ) {
                                Column(Modifier.weight(1f)) {
                                    Text(tr.difficulty(d), style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold, color = p.foreground)
                                    if (best != null) {
                                        Text("${tr[W.bestTime]} ${formatTime(best)}", style = MaterialTheme.typography.bodySmall, color = p.mutedForeground)
                                    }
                                }
                                Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                                    repeat(4) { i ->
                                        Box(
                                            Modifier.size(9.dp).clip(CircleShape)
                                                .background(if (i <= idx) p.primary else p.border)
                                        )
                                    }
                                }
                            }
                        }
                    }
                    Spacer(Modifier.height(20.dp))
                    GardenCard {
                        Row(
                            Modifier.fillMaxWidth().clickable { practice = !practice }.padding(horizontal = 18.dp, vertical = 14.dp),
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            Column(Modifier.weight(1f)) {
                                Text(tr[W.practiceMode], style = MaterialTheme.typography.titleSmall, color = p.foreground)
                                Text(tr[A.practiceDesc], style = MaterialTheme.typography.bodySmall, color = p.mutedForeground)
                            }
                            Spacer(Modifier.width(12.dp))
                            Switch(
                                checked = practice, onCheckedChange = { practice = it },
                                colors = SwitchDefaults.colors(checkedTrackColor = p.primary),
                            )
                        }
                    }
                }
            }
            Box(Modifier.fillMaxWidth().padding(20.dp), contentAlignment = Alignment.Center) {
                ActionButton(
                    text = tr[W.start],
                    onClick = { onStart(selected, practice) },
                    icon = Icons.Rounded.Eco,
                    style = ButtonStyle.Primary,
                    modifier = Modifier.widthIn(max = 480.dp),
                    feedback = feedback,
                )
            }
        }
    }
}
