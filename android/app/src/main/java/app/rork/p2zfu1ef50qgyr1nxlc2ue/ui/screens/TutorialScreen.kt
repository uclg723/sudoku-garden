package app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.screens

import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.animateDpAsState
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.slideOutHorizontally
import androidx.compose.animation.togetherWith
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
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.Undo
import androidx.compose.material.icons.rounded.Dialpad
import androidx.compose.material.icons.rounded.Edit
import androidx.compose.material.icons.rounded.GridOn
import androidx.compose.material.icons.rounded.Save
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import app.rork.p2zfu1ef50qgyr1nxlc2ue.data.W
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.AppViewModel
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.components.ActionButton
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.components.ButtonStyle
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.components.GardenBackdrop
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.components.rememberFeedback
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.theme.LocalPalette

@Composable
fun TutorialScreen(vm: AppViewModel, onDone: () -> Unit) {
    val p = LocalPalette.current
    val tr by vm.tr.collectAsStateWithLifecycle()
    val settings by vm.settings.collectAsStateWithLifecycle()
    val feedback = rememberFeedback(settings)
    var step by rememberSaveable { mutableIntStateOf(0) }
    val steps = listOf(
        Icons.Rounded.GridOn to tr[W.tutorialStep1],
        Icons.Rounded.Dialpad to tr[W.tutorialStep2],
        Icons.Rounded.Edit to tr[W.tutorialStep3],
        Icons.AutoMirrored.Rounded.Undo to tr[W.tutorialStep4],
        Icons.Rounded.Save to tr[W.tutorialStep5],
    )
    val finish = {
        vm.updateSettings { it.copy(tutorialSeen = true) }
        onDone()
    }

    GardenBackdrop {
        Column(
            Modifier.fillMaxSize().statusBarsPadding().navigationBarsPadding().padding(22.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.End) {
                TextButton(onClick = finish) { Text(tr[W.skip], color = p.mutedForeground) }
            }
            Spacer(Modifier.weight(1f))
            Text(tr[W.tutorialTitle], style = MaterialTheme.typography.headlineMedium, color = p.foreground, textAlign = TextAlign.Center)
            Spacer(Modifier.height(32.dp))
            AnimatedContent(
                targetState = step,
                transitionSpec = {
                    val dir = if (targetState > initialState) 1 else -1
                    (slideInHorizontally { it / 3 * dir } + fadeIn()) togetherWith (slideOutHorizontally { -it / 3 * dir } + fadeOut())
                },
                label = "step",
            ) { i ->
                Column(Modifier.widthIn(max = 420.dp).fillMaxWidth(), horizontalAlignment = Alignment.CenterHorizontally) {
                    Box(
                        Modifier.size(120.dp).clip(RoundedCornerShape(38.dp)).background(p.card)
                            .border(1.dp, p.primary.copy(alpha = 0.25f), RoundedCornerShape(38.dp)),
                        contentAlignment = Alignment.Center,
                    ) { Icon(steps[i].first, null, tint = p.primary, modifier = Modifier.size(54.dp)) }
                    Spacer(Modifier.height(28.dp))
                    Text(
                        steps[i].second, style = MaterialTheme.typography.bodyLarge, color = p.foreground,
                        textAlign = TextAlign.Center, modifier = Modifier.height(96.dp),
                    )
                }
            }
            Spacer(Modifier.weight(1f))
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                steps.indices.forEach { i ->
                    val w by animateDpAsState(if (i == step) 22.dp else 8.dp, label = "w")
                    val c by animateColorAsState(if (i == step) p.primary else p.border, label = "c")
                    Box(Modifier.height(8.dp).width(w).clip(CircleShape).background(c))
                }
            }
            Spacer(Modifier.height(24.dp))
            val last = step == steps.lastIndex
            ActionButton(
                text = if (last) tr[W.gotIt] else tr[W.next],
                onClick = { if (last) finish() else step++ },
                style = ButtonStyle.Primary,
                modifier = Modifier.widthIn(max = 420.dp),
                feedback = feedback,
            )
        }
    }
}
