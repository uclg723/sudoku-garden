package app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.battle

import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.FilterVintage
import androidx.compose.material.icons.rounded.LocalFlorist
import androidx.compose.material.icons.rounded.Nature
import androidx.compose.material.icons.rounded.Spa
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.theme.LocalPalette

/** A little flower per seat, like the design mockups. */
val SEAT_ICONS: List<ImageVector> = listOf(
    Icons.Rounded.Spa,
    Icons.Rounded.LocalFlorist,
    Icons.Rounded.FilterVintage,
    Icons.Rounded.Nature,
)

/** Round coloured avatar with the seat's flower. */
@Composable
fun SeatAvatar(color: Color, seat: Int, size: Dp, connected: Boolean = true) {
    val p = LocalPalette.current
    Box(
        Modifier
            .size(size)
            .clip(CircleShape)
            .background(if (connected) color else p.muted),
        contentAlignment = Alignment.Center,
    ) {
        Icon(
            SEAT_ICONS[seat % SEAT_ICONS.size],
            null,
            tint = if (connected) Color.White else p.mutedForeground,
            modifier = Modifier.size(size * 0.55f),
        )
    }
}

/** One live progress bar: seat colour, name · n/total, plus the live rank chip. */
@Composable
fun BattleProgressRow(
    name: String,
    color: Color,
    progress: Int,
    total: Int,
    label: String,
    modifier: Modifier = Modifier,
    rank: Int? = null,
    rankLabel: String? = null,
) {
    val p = LocalPalette.current
    val fraction by animateFloatAsState(
        if (total <= 0) 0f else (progress.toFloat() / total).coerceIn(0f, 1f),
        tween(400),
        label = "progress",
    )
    Column(modifier.fillMaxWidth()) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Box(Modifier.size(10.dp).clip(CircleShape).background(color))
            Text(
                "  $name · $label",
                style = MaterialTheme.typography.labelLarge,
                color = p.foreground,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
                modifier = Modifier.weight(1f),
            )
            if (rank != null && rankLabel != null) {
                val gold = rank == 1
                Text(
                    rankLabel,
                    style = MaterialTheme.typography.labelMedium,
                    fontWeight = FontWeight.Bold,
                    color = if (gold) Color.hsl(45f, 0.85f, 0.35f) else p.mutedForeground,
                    modifier = Modifier
                        .clip(RoundedCornerShape(50))
                        .background(if (gold) Color.hsl(45f, 0.85f, 0.9f) else p.muted.copy(alpha = 0.5f))
                        .padding(horizontal = 8.dp, vertical = 2.dp),
                )
            }
        }
        Box(
            Modifier
                .padding(top = 4.dp)
                .fillMaxWidth()
                .height(10.dp)
                .clip(RoundedCornerShape(50))
                .background(p.muted)
        ) {
            Box(
                Modifier
                    .fillMaxWidth(fraction)
                    .height(10.dp)
                    .clip(RoundedCornerShape(50))
                    .background(color)
            )
        }
    }
}
