package app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Shapes
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import app.rork.p2zfu1ef50qgyr1nxlc2ue.data.ThemeName

/** "H S% L%" → Color, matching the web tokens. */
private fun hsl(h: Float, s: Float, l: Float) = Color.hsl(h, s / 100f, l / 100f)

@Immutable
data class Palette(
    val isDark: Boolean,
    val background: Color,
    val foreground: Color,
    val card: Color,
    val primary: Color,
    val primaryForeground: Color,
    val secondary: Color,
    val secondaryForeground: Color,
    val muted: Color,
    val mutedForeground: Color,
    val accent: Color,
    val accentForeground: Color,
    val destructive: Color,
    val border: Color,
    val given: Color,
    val givenBg: Color,
    val entered: Color,
    val enteredBg: Color,
    val selected: Color,
    val peer: Color,
    val match: Color,
    val conflict: Color,
    val conflictBg: Color,
    val noteText: Color,
    val boxLine: Color,
    val thinLine: Color,
    val boardBg: Color,
)

val LightPalette = Palette(
    isDark = false,
    background = hsl(40f, 30f, 97f), foreground = hsl(150f, 10f, 18f), card = Color.White,
    primary = hsl(150f, 22f, 38f), primaryForeground = hsl(40f, 30f, 98f),
    secondary = hsl(40f, 24f, 92f), secondaryForeground = hsl(150f, 10f, 22f),
    muted = hsl(40f, 20f, 93f), mutedForeground = hsl(150f, 8f, 42f),
    accent = hsl(150f, 25f, 90f), accentForeground = hsl(150f, 22f, 26f),
    destructive = hsl(0f, 65f, 52f), border = hsl(40f, 18f, 86f),
    given = hsl(150f, 14f, 20f), givenBg = hsl(40f, 26f, 95f),
    entered = hsl(150f, 40f, 30f), enteredBg = Color.White,
    selected = hsl(150f, 30f, 82f), peer = hsl(150f, 22f, 90f), match = hsl(150f, 28f, 78f),
    conflict = hsl(0f, 70f, 45f), conflictBg = hsl(0f, 70f, 92f), noteText = hsl(150f, 8f, 45f),
    boxLine = hsl(150f, 12f, 55f), thinLine = hsl(40f, 18f, 88f), boardBg = Color.White,
)

val DarkPalette = Palette(
    isDark = true,
    background = hsl(160f, 18f, 9f), foreground = hsl(40f, 20f, 92f), card = hsl(160f, 16f, 13f),
    primary = hsl(150f, 28f, 55f), primaryForeground = hsl(160f, 30f, 10f),
    secondary = hsl(160f, 12f, 20f), secondaryForeground = hsl(40f, 20f, 90f),
    muted = hsl(160f, 12f, 18f), mutedForeground = hsl(40f, 12f, 62f),
    accent = hsl(160f, 14f, 22f), accentForeground = hsl(40f, 20f, 90f),
    destructive = hsl(0f, 60f, 58f), border = hsl(160f, 12f, 22f),
    given = hsl(40f, 24f, 88f), givenBg = hsl(160f, 14f, 16f),
    entered = hsl(150f, 36f, 70f), enteredBg = hsl(160f, 16f, 12f),
    selected = hsl(150f, 30f, 26f), peer = hsl(160f, 14f, 18f), match = hsl(150f, 26f, 32f),
    conflict = hsl(0f, 70f, 65f), conflictBg = hsl(0f, 50f, 22f), noteText = hsl(40f, 12f, 58f),
    boxLine = hsl(150f, 18f, 42f), thinLine = hsl(160f, 12f, 22f), boardBg = hsl(160f, 16f, 12f),
)

val WarmPalette = Palette(
    isDark = false,
    background = hsl(32f, 42f, 95f), foreground = hsl(30f, 25f, 22f), card = hsl(36f, 50f, 97f),
    primary = hsl(25f, 55f, 48f), primaryForeground = hsl(36f, 50f, 97f),
    secondary = hsl(32f, 40f, 90f), secondaryForeground = hsl(30f, 25f, 24f),
    muted = hsl(32f, 38f, 91f), mutedForeground = hsl(30f, 18f, 48f),
    accent = hsl(32f, 44f, 88f), accentForeground = hsl(25f, 55f, 38f),
    destructive = hsl(8f, 70f, 52f), border = hsl(32f, 34f, 84f),
    given = hsl(30f, 30f, 26f), givenBg = hsl(36f, 46f, 93f),
    entered = hsl(20f, 60f, 42f), enteredBg = hsl(36f, 50f, 97f),
    selected = hsl(30f, 50f, 86f), peer = hsl(32f, 42f, 90f), match = hsl(28f, 50f, 82f),
    conflict = hsl(8f, 75f, 48f), conflictBg = hsl(8f, 60f, 90f), noteText = hsl(30f, 18f, 50f),
    boxLine = hsl(30f, 28f, 55f), thinLine = hsl(32f, 34f, 86f), boardBg = hsl(36f, 50f, 97f),
)

fun paletteFor(theme: ThemeName) = when (theme) {
    ThemeName.Light -> LightPalette
    ThemeName.Dark -> DarkPalette
    ThemeName.Warm -> WarmPalette
}

val LocalPalette = staticCompositionLocalOf { LightPalette }

/** Serif display face for headings, like the web app's garden feel. */
val DisplayFamily = FontFamily.Serif

private val AppTypography = Typography().let { t ->
    t.copy(
        displaySmall = t.displaySmall.copy(fontFamily = DisplayFamily, fontWeight = FontWeight.SemiBold),
        headlineLarge = t.headlineLarge.copy(fontFamily = DisplayFamily, fontWeight = FontWeight.SemiBold),
        headlineMedium = t.headlineMedium.copy(fontFamily = DisplayFamily, fontWeight = FontWeight.SemiBold),
        headlineSmall = t.headlineSmall.copy(fontFamily = DisplayFamily, fontWeight = FontWeight.SemiBold),
        titleLarge = TextStyle(fontFamily = DisplayFamily, fontWeight = FontWeight.SemiBold, fontSize = 22.sp, lineHeight = 28.sp),
    )
}

private val AppShapes = Shapes(
    small = RoundedCornerShape(10.dp),
    medium = RoundedCornerShape(14.dp),
    large = RoundedCornerShape(20.dp),
    extraLarge = RoundedCornerShape(28.dp),
)

@Composable
fun AppTheme(themeName: ThemeName, content: @Composable () -> Unit) {
    val p = paletteFor(themeName)
    val scheme = if (p.isDark) {
        darkColorScheme(
            primary = p.primary, onPrimary = p.primaryForeground,
            secondary = p.secondary, onSecondary = p.secondaryForeground,
            secondaryContainer = p.accent, onSecondaryContainer = p.accentForeground,
            background = p.background, onBackground = p.foreground,
            surface = p.background, onSurface = p.foreground,
            surfaceVariant = p.muted, onSurfaceVariant = p.mutedForeground,
            surfaceContainer = p.card, surfaceContainerHigh = p.card, surfaceContainerHighest = p.muted,
            surfaceContainerLow = p.card, surfaceContainerLowest = p.background,
            outline = p.border, outlineVariant = p.border, error = p.destructive,
        )
    } else {
        lightColorScheme(
            primary = p.primary, onPrimary = p.primaryForeground,
            secondary = p.secondary, onSecondary = p.secondaryForeground,
            secondaryContainer = p.accent, onSecondaryContainer = p.accentForeground,
            background = p.background, onBackground = p.foreground,
            surface = p.background, onSurface = p.foreground,
            surfaceVariant = p.muted, onSurfaceVariant = p.mutedForeground,
            surfaceContainer = p.card, surfaceContainerHigh = p.card, surfaceContainerHighest = p.muted,
            surfaceContainerLow = p.card, surfaceContainerLowest = p.background,
            outline = p.border, outlineVariant = p.border, error = p.destructive,
        )
    }
    CompositionLocalProvider(LocalPalette provides p) {
        MaterialTheme(colorScheme = scheme, typography = AppTypography, shapes = AppShapes, content = content)
    }
}
