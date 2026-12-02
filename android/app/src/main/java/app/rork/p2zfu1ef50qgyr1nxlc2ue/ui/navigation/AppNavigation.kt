package app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.navigation

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.slideInVertically
import androidx.compose.animation.slideOutHorizontally
import androidx.compose.animation.slideOutVertically
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.navigation.NavHostController
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import app.rork.p2zfu1ef50qgyr1nxlc2ue.multiplayer.BattleViewModel
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.AppViewModel
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.StartRequest
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.screens.BattleScreen
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.screens.CompletionScreen
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.screens.DifficultyScreen
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.screens.GameScreen
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.screens.HomeScreen
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.screens.OfflineScreen
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.screens.PaywallScreen
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.screens.SettingsScreen
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.screens.StatisticsScreen
import app.rork.p2zfu1ef50qgyr1nxlc2ue.ui.screens.TutorialScreen

private object Routes {
    const val HOME = "home"
    const val TUTORIAL = "tutorial"
    const val DIFFICULTY = "difficulty"
    const val GAME = "game"
    const val COMPLETE = "complete"
    const val STATS = "stats"
    const val SETTINGS = "settings"
    const val PAYWALL = "paywall"
    const val BATTLE = "battle"
}

@Composable
fun AppNavigation(vm: AppViewModel) {
    val nav = rememberNavController()
    val isPremium by vm.premium.isPremium.collectAsStateWithLifecycle()
    val online by vm.connectivity.online.collectAsStateWithLifecycle()
    val start = remember { if (vm.settings.value.tutorialSeen) Routes.HOME else Routes.TUTORIAL }
    val entry by nav.currentBackStackEntryAsState()
    val onPaywall = entry?.destination?.route == Routes.PAYWALL

    fun startGame(req: StartRequest) {
        if (vm.start(req)) nav.navigate(Routes.GAME) { launchSingleTop = true }
    }

    Box(Modifier.fillMaxSize()) {
        NavHost(
            navController = nav,
            startDestination = start,
            enterTransition = { slideInHorizontally(tween(320)) { it / 5 } + fadeIn(tween(320)) },
            exitTransition = { fadeOut(tween(200)) },
            popEnterTransition = { fadeIn(tween(260)) },
            popExitTransition = { slideOutHorizontally(tween(280)) { it / 5 } + fadeOut(tween(280)) },
        ) {
            composable(Routes.TUTORIAL) {
                TutorialScreen(vm, onDone = {
                    if (!nav.popBackStack()) nav.navigate(Routes.HOME) { popUpTo(Routes.TUTORIAL) { inclusive = true } }
                })
            }
            composable(Routes.HOME) {
                HomeScreen(
                    vm,
                    onStart = { startGame(it) },
                    onNewGame = { nav.navigate(Routes.DIFFICULTY) },
                    onBattle = { nav.navigate(Routes.BATTLE) },
                    onStats = { nav.navigate(Routes.STATS) },
                    onSettings = { nav.navigate(Routes.SETTINGS) },
                    onPaywall = { nav.navigate(Routes.PAYWALL) },
                )
            }
            composable(Routes.DIFFICULTY) {
                DifficultyScreen(vm, onBack = { nav.popBackStack() }, onStart = { d, practice ->
                    if (vm.start(StartRequest.New(d, practice))) {
                        nav.navigate(Routes.GAME) { popUpTo(Routes.HOME) }
                    }
                })
            }
            composable(Routes.GAME) {
                GameScreen(
                    vm,
                    onHome = { nav.popToHome() },
                    onCompleted = { nav.navigate(Routes.COMPLETE) { popUpTo(Routes.HOME) } },
                    onPaywall = { nav.navigate(Routes.PAYWALL) },
                )
            }
            composable(Routes.COMPLETE) {
                CompletionScreen(
                    vm,
                    onPlayAgain = { nav.navigate(Routes.DIFFICULTY) { popUpTo(Routes.HOME) } },
                    onHome = { nav.popToHome() },
                )
            }
            composable(Routes.BATTLE) {
                val battleVm: BattleViewModel = viewModel()
                BattleScreen(battleVm, vm, onExit = { nav.popBackStack() })
            }
            composable(Routes.STATS) { StatisticsScreen(vm, onBack = { nav.popBackStack() }) }
            composable(Routes.SETTINGS) {
                SettingsScreen(
                    vm,
                    onBack = { nav.popBackStack() },
                    onPaywall = { nav.navigate(Routes.PAYWALL) },
                    onTutorial = { nav.navigate(Routes.TUTORIAL) },
                )
            }
            composable(
                Routes.PAYWALL,
                enterTransition = { slideInVertically(tween(360)) { it } },
                popExitTransition = { slideOutVertically(tween(300)) { it } },
            ) { PaywallScreen(vm, onClose = { nav.popBackStack() }) }
        }

        // Free version needs a connection; the paywall stays reachable on top of it.
        AnimatedVisibility(
            visible = !isPremium && !online && !onPaywall,
            enter = fadeIn(tween(250)),
            exit = fadeOut(tween(250)),
        ) {
            OfflineScreen(vm, onUnlock = { nav.navigate(Routes.PAYWALL) })
        }
    }
}

private fun NavHostController.popToHome() {
    if (!popBackStack(Routes.HOME, inclusive = false)) {
        navigate(Routes.HOME) { popUpTo(0) }
    }
}
