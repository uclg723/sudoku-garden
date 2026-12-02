package app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.components

import android.view.SoundEffectConstants
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.spring
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowBack
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import app.rork.p2zfu1ef50qgyr1nxlc2ue.data.Settings
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.theme.LocalPalette

/** Sound + haptic feedback that respects the user's settings. */
class Feedback(private val tap: () -> Unit, private val buzz: (Boolean) -> Unit) {
    fun tap() = tap.invoke()
    fun success() = buzz(false)
    fun error() = buzz(true)
}

@Composable
fun rememberFeedback(settings: Settings): Feedback {
    val view = LocalView.current
    val haptic = LocalHapticFeedback.current
    return remember(settings.sound, settings.haptics, view, haptic) {
        Feedback(
            tap = {
                if (settings.sound) view.playSoundEffect(SoundEffectConstants.CLICK)
                if (settings.haptics) haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
            },
            buzz = { strong ->
                if (settings.haptics) haptic.performHapticFeedback(
                    if (strong) HapticFeedbackType.LongPress else HapticFeedbackType.TextHandleMove
                )
            },
        )
    }
}

/** Soft garden backdrop: two radial glows on the theme background. */
@Composable
fun GardenBackdrop(modifier: Modifier = Modifier, content: @Composable () -> Unit) {
    val p = LocalPalette.current
    Box(
        modifier
            .fillMaxSize()
            .background(p.background)
            .drawBehind {
                drawCircle(
                    Brush.radialGradient(
                        listOf(p.primary.copy(alpha = if (p.isDark) 0.16f else 0.12f), p.primary.copy(alpha = 0f)),
                        center = Offset(size.width * 0.1f, size.height * 0.05f),
                        radius = size.width * 0.9f,
                    ),
                    radius = size.width * 0.9f,
                    center = Offset(size.width * 0.1f, size.height * 0.05f),
                )
                drawCircle(
                    Brush.radialGradient(
                        listOf(p.accent.copy(alpha = 0.55f), p.accent.copy(alpha = 0f)),
                        center = Offset(size.width * 0.95f, size.height * 0.95f),
                        radius = size.width * 0.8f,
                    ),
                    radius = size.width * 0.8f,
                    center = Offset(size.width * 0.95f, size.height * 0.95f),
                )
            }
    ) { content() }
}

enum class ButtonStyle { Primary, Secondary, Ghost, Danger }

/** Big rounded menu button with press-scale feedback, like the web ActionButton. */
@Composable
fun ActionButton(
    text: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    icon: ImageVector? = null,
    style: ButtonStyle = ButtonStyle.Secondary,
    enabled: Boolean = true,
    trailing: String? = null,
    feedback: Feedback? = null,
    fillWidth: Boolean = true,
) {
    val p = LocalPalette.current
    val interaction = remember { MutableInteractionSource() }
    val pressed by interaction.collectIsPressedAsState()
    val scale by animateFloatAsState(if (pressed && enabled) 0.97f else 1f, spring(stiffness = 900f), label = "press")
    val (bg, fg) = when (style) {
        ButtonStyle.Primary -> p.primary to p.primaryForeground
        ButtonStyle.Secondary -> p.card to p.foreground
        ButtonStyle.Ghost -> p.background.copy(alpha = 0f) to p.foreground
        ButtonStyle.Danger -> p.destructive to p.primaryForeground
    }
    val shape = RoundedCornerShape(18.dp)
    Row(
        modifier
            .then(if (fillWidth) Modifier.fillMaxWidth() else Modifier)
            .heightIn(min = 58.dp)
            .graphicsLayer { scaleX = scale; scaleY = scale }
            .alpha(if (enabled) 1f else 0.5f)
            .clip(shape)
            .background(bg)
            .then(if (style == ButtonStyle.Secondary) Modifier.border(1.dp, p.border, shape) else Modifier)
            .clickable(interactionSource = interaction, indication = null, enabled = enabled) {
                feedback?.tap(); onClick()
            }
            .padding(horizontal = 20.dp, vertical = 14.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        if (icon != null) {
            Icon(icon, null, tint = if (style == ButtonStyle.Secondary) p.primary else fg, modifier = Modifier.size(22.dp))
            Spacer(Modifier.width(14.dp))
        }
        Text(text, color = fg, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold, modifier = Modifier.weight(1f))
        if (trailing != null) {
            // Bounded share of the row, so a long caption wraps instead of
            // squeezing the title into one letter per line.
            Text(
                trailing,
                color = fg.copy(alpha = 0.75f),
                style = MaterialTheme.typography.bodySmall,
                textAlign = TextAlign.End,
                modifier = Modifier.weight(1f, fill = false),
            )
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun BackTopBar(title: String, onBack: () -> Unit, actions: @Composable RowScope.() -> Unit = {}) {
    val p = LocalPalette.current
    TopAppBar(
        title = { Text(title, style = MaterialTheme.typography.titleLarge) },
        navigationIcon = {
            IconButton(onClick = onBack) { Icon(Icons.AutoMirrored.Rounded.ArrowBack, contentDescription = null) }
        },
        actions = actions,
        colors = TopAppBarDefaults.topAppBarColors(
            containerColor = p.background.copy(alpha = 0f),
            scrolledContainerColor = p.background,
            titleContentColor = p.foreground,
            navigationIconContentColor = p.foreground,
            actionIconContentColor = p.foreground,
        ),
    )
}

/** Rounded card surface with a hairline border. */
@Composable
fun GardenCard(modifier: Modifier = Modifier, content: @Composable () -> Unit) {
    val p = LocalPalette.current
    val shape = RoundedCornerShape(20.dp)
    Box(
        modifier
            .fillMaxWidth()
            .clip(shape)
            .background(p.card)
            .border(1.dp, p.border, shape)
    ) { content() }
}

@Composable
fun SectionLabel(text: String, modifier: Modifier = Modifier) {
    Text(
        text.uppercase(),
        style = MaterialTheme.typography.labelMedium,
        color = LocalPalette.current.mutedForeground,
        modifier = modifier.padding(start = 6.dp, bottom = 8.dp, top = 4.dp),
    )
}

@Composable
fun Pill(text: String, modifier: Modifier = Modifier, strong: Boolean = false) {
    val p = LocalPalette.current
    Row(
        modifier
            .clip(RoundedCornerShape(50))
            .background(if (strong) p.primary else p.accent)
            .padding(horizontal = 10.dp, vertical = 4.dp),
        horizontalArrangement = Arrangement.Center,
    ) {
        Text(text, style = MaterialTheme.typography.labelMedium, color = if (strong) p.primaryForeground else p.accentForeground)
    }
}
