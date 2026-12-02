package app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.screens

import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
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
import androidx.compose.material.icons.rounded.LocalFireDepartment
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
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import app.rork.p2zfu1ef50qgyr1nxlc2ue.data.W
import app.rork.p2zfu1ef50qgyr1nxlc2ue.data.formatTime
import app.rork.p2zfu1ef50qgyr1nxlc2ue.engine.Difficulty
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.AppViewModel
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.components.BackTopBar
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.components.GardenBackdrop
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.components.GardenCard
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.components.SectionLabel
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.theme.LocalPalette
import kotlin.math.roundToInt

@Composable
fun StatisticsScreen(vm: AppViewModel, onBack: () -> Unit) {
    val p = LocalPalette.current
    val tr by vm.tr.collectAsStateWithLifecycle()
    val stats by vm.stats.collectAsStateWithLifecycle()

    GardenBackdrop {
        Column(Modifier.fillMaxSize().statusBarsPadding().navigationBarsPadding()) {
            BackTopBar(tr[W.statistics], onBack)
            Column(
                Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(horizontal = 20.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
            ) {
                Column(Modifier.widthIn(max = 520.dp)) {
                    if (stats.gamesStarted == 0) {
                        GardenCard {
                            Column(Modifier.fillMaxWidth().padding(28.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                                Icon(Icons.Rounded.Spa, null, tint = p.primary, modifier = Modifier.size(40.dp))
                                Spacer(Modifier.height(10.dp))
                                Text(tr[W.noStatsYet], style = MaterialTheme.typography.bodyMedium, color = p.mutedForeground)
                            }
                        }
                        Spacer(Modifier.height(16.dp))
                    }

                    // Completion ring + streak hero
                    GardenCard {
                        Row(Modifier.fillMaxWidth().padding(18.dp), verticalAlignment = Alignment.CenterVertically) {
                            RateRing(stats.completionRate)
                            Spacer(Modifier.size(18.dp))
                            Column(Modifier.weight(1f)) {
                                Text(tr[W.completionRate], style = MaterialTheme.typography.labelMedium, color = p.mutedForeground)
                                Text("${stats.gamesCompleted} / ${stats.gamesStarted}", style = MaterialTheme.typography.headlineSmall, color = p.foreground)
                                Spacer(Modifier.height(6.dp))
                                Row(verticalAlignment = Alignment.CenterVertically) {
                                    Icon(Icons.Rounded.LocalFireDepartment, null, tint = p.primary, modifier = Modifier.size(18.dp))
                                    Spacer(Modifier.size(4.dp))
                                    Text(
                                        "${tr[W.currentStreak]}: ${stats.dailyCurrentStreak}",
                                        style = MaterialTheme.typography.bodySmall, color = p.foreground,
                                    )
                                }
                            }
                        }
                    }
                    Spacer(Modifier.height(10.dp))
                    Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        StatTile(tr[W.gamesStarted], "${stats.gamesStarted}", Modifier.weight(1f))
                        StatTile(tr[W.gamesCompleted], "${stats.gamesCompleted}", Modifier.weight(1f))
                    }
                    Spacer(Modifier.height(10.dp))
                    Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        StatTile(tr[W.longestStreak], "${stats.dailyLongestStreak}", Modifier.weight(1f))
                        StatTile(tr[W.hintsUsed], "${stats.totalHintsUsed}", Modifier.weight(1f))
                    }

                    Spacer(Modifier.height(22.dp))
                    SectionLabel(tr[W.difficulty])
                    val maxPlayed = Difficulty.entries.maxOf { stats.of(it).played }.coerceAtLeast(1)
                    Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        Difficulty.entries.forEach { d ->
                            val ds = stats.of(d)
                            GardenCard {
                                Column(Modifier.fillMaxWidth().padding(16.dp)) {
                                    Row(verticalAlignment = Alignment.CenterVertically) {
                                        Text(tr.difficulty(d), style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold, color = p.foreground, modifier = Modifier.weight(1f))
                                        Text("${ds.completed} / ${ds.played}", style = MaterialTheme.typography.labelLarge, color = p.mutedForeground)
                                    }
                                    Spacer(Modifier.height(8.dp))
                                    Bar(ds.played.toFloat() / maxPlayed, if (ds.played == 0) 0f else ds.completed.toFloat() / ds.played)
                                    Spacer(Modifier.height(10.dp))
                                    Row {
                                        MiniStat(tr[W.bestTime], ds.bestMs?.let(::formatTime) ?: "—", Modifier.weight(1f))
                                        MiniStat(tr[W.averageTime], ds.averageMs?.let(::formatTime) ?: "—", Modifier.weight(1f))
                                    }
                                }
                            }
                        }
                    }
                    Spacer(Modifier.height(32.dp))
                }
            }
        }
    }
}

@Composable
private fun RateRing(rate: Float) {
    val p = LocalPalette.current
    var target by remember { mutableStateOf(0f) }
    LaunchedEffect(rate) { target = rate }
    val v by animateFloatAsState(target, tween(900), label = "ring")
    Box(Modifier.size(84.dp), contentAlignment = Alignment.Center) {
        androidx.compose.foundation.Canvas(Modifier.fillMaxSize()) {
            val stroke = 10.dp.toPx()
            val inset = stroke / 2
            val arcSize = androidx.compose.ui.geometry.Size(size.width - stroke, size.height - stroke)
            val tl = androidx.compose.ui.geometry.Offset(inset, inset)
            drawArc(p.accent, 0f, 360f, false, tl, arcSize, style = androidx.compose.ui.graphics.drawscope.Stroke(stroke))
            drawArc(
                p.primary, -90f, 360f * v, false, tl, arcSize,
                style = androidx.compose.ui.graphics.drawscope.Stroke(stroke, cap = androidx.compose.ui.graphics.StrokeCap.Round),
            )
        }
        Text("${(rate * 100).roundToInt()}%", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold, color = p.foreground)
    }
}

@Composable
private fun Bar(played: Float, completed: Float) {
    val p = LocalPalette.current
    val w by animateFloatAsState(played.coerceIn(0f, 1f), tween(700), label = "bar")
    Box(Modifier.fillMaxWidth().height(10.dp).clip(RoundedCornerShape(50)).background(p.muted)) {
        Box(Modifier.fillMaxWidth(w).fillMaxHeight().clip(RoundedCornerShape(50)).background(p.primary.copy(alpha = 0.3f))) {
            Box(Modifier.fillMaxWidth(completed.coerceIn(0f, 1f)).fillMaxHeight().clip(RoundedCornerShape(50)).background(p.primary))
        }
    }
}

@Composable
private fun StatTile(label: String, value: String, modifier: Modifier) {
    val p = LocalPalette.current
    Box(modifier) {
        GardenCard {
            Column(Modifier.fillMaxWidth().padding(16.dp)) {
                Text(value, style = MaterialTheme.typography.headlineSmall, color = p.foreground)
                Text(label, style = MaterialTheme.typography.labelMedium, color = p.mutedForeground, maxLines = 1)
            }
        }
    }
}

@Composable
private fun MiniStat(label: String, value: String, modifier: Modifier) {
    val p = LocalPalette.current
    Column(modifier) {
        Text(label, style = MaterialTheme.typography.labelSmall, color = p.mutedForeground)
        Text(value, style = MaterialTheme.typography.titleSmall, color = p.foreground, fontWeight = FontWeight.SemiBold)
    }
}
