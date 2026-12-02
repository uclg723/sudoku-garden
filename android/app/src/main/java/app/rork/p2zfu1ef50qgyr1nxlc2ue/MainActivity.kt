package app.rork.p2zfu1ef50qgyr1nxlc2ue

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.viewModels
import androidx.compose.runtime.getValue
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.AppViewModel
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.navigation.AppNavigation
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.theme.AppTheme

class MainActivity : ComponentActivity() {
    private val vm: AppViewModel by viewModels()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            val settings by vm.settings.collectAsStateWithLifecycle()
            AppTheme(settings.theme) {
                AppNavigation(vm)
            }
        }
    }

    override fun onResume() {
        super.onResume()
        vm.connectivity.recheck()
        vm.premium.refresh()
    }
}
