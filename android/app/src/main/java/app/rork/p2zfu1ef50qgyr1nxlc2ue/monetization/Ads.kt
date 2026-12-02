package app.rork.p2zfu1ef50qgyr1nxlc2ue.monetization

import android.app.Activity
import android.app.Application
import android.os.Handler
import android.os.Looper
import android.util.Log
import app.rork.p2zfu1ef50qgyr1nxlc2ue.BuildConfig
import com.google.android.gms.ads.AdError
import com.google.android.gms.ads.AdRequest
import com.google.android.gms.ads.FullScreenContentCallback
import com.google.android.gms.ads.LoadAdError
import com.google.android.gms.ads.MobileAds
import com.google.android.gms.ads.interstitial.InterstitialAd
import com.google.android.gms.ads.interstitial.InterstitialAdLoadCallback
import com.google.android.gms.ads.rewarded.RewardedAd
import com.google.android.gms.ads.rewarded.RewardedAdLoadCallback
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow

/**
 * AdMob ad units. These are Google's public TEST IDs: swap them for the
 * app's real AdMob IDs (and the app ID in AndroidManifest.xml) before release.
 */
object AdUnits {
    const val BANNER = "ca-app-pub-3940256099942544/9214589741"
    const val INTERSTITIAL = "ca-app-pub-3940256099942544/1033173712"
    const val REWARDED = "ca-app-pub-3940256099942544/5224354917"
}

/** Loads and shows the full-screen ads. Callers skip it for premium users. */
class Ads(private val app: Application) {
    private val main = Handler(Looper.getMainLooper())
    private var interstitial: InterstitialAd? = null
    private var rewarded: RewardedAd? = null
    private var loadingInterstitial = false
    private var loadingRewarded = false
    private var initialized = false

    private val _rewardedReady = MutableStateFlow(false)
    val rewardedReady: StateFlow<Boolean> = _rewardedReady.asStateFlow()

    fun init() {
        if (initialized) return
        initialized = true
        Thread {
            MobileAds.initialize(app) {
                main.post { preload() }
            }
        }.start()
    }

    fun preload() {
        if (!initialized) return
        loadInterstitial()
        loadRewarded()
    }

    private fun log(msg: String) {
        if (BuildConfig.DEBUG) Log.d("Ads", msg)
    }

    private fun loadInterstitial() {
        if (interstitial != null || loadingInterstitial) return
        loadingInterstitial = true
        InterstitialAd.load(app, AdUnits.INTERSTITIAL, AdRequest.Builder().build(),
            object : InterstitialAdLoadCallback() {
                override fun onAdLoaded(ad: InterstitialAd) {
                    interstitial = ad; loadingInterstitial = false
                    log("interstitial_loaded")
                }

                override fun onAdFailedToLoad(error: LoadAdError) {
                    loadingInterstitial = false
                    log("interstitial_failed code=${error.code}")
                }
            })
    }

    private fun loadRewarded() {
        if (rewarded != null || loadingRewarded) return
        loadingRewarded = true
        RewardedAd.load(app, AdUnits.REWARDED, AdRequest.Builder().build(),
            object : RewardedAdLoadCallback() {
                override fun onAdLoaded(ad: RewardedAd) {
                    rewarded = ad; loadingRewarded = false; _rewardedReady.value = true
                    log("rewarded_loaded")
                }

                override fun onAdFailedToLoad(error: LoadAdError) {
                    loadingRewarded = false
                    log("rewarded_failed code=${error.code}")
                }
            })
    }

    /** Shows the interstitial if one is ready; [onDone] always runs once. */
    fun showInterstitial(activity: Activity, onDone: () -> Unit) {
        val ad = interstitial
        if (ad == null) {
            loadInterstitial(); onDone(); return
        }
        interstitial = null
        var finished = false
        val finish = { if (!finished) { finished = true; loadInterstitial(); onDone() } }
        ad.fullScreenContentCallback = object : FullScreenContentCallback() {
            override fun onAdDismissedFullScreenContent() = finish()
            override fun onAdFailedToShowFullScreenContent(error: AdError) = finish()
        }
        ad.show(activity)
    }

    /** Shows a rewarded video. Returns false if none is ready. */
    fun showRewarded(activity: Activity, onReward: () -> Unit): Boolean {
        val ad = rewarded ?: run { loadRewarded(); return false }
        rewarded = null
        _rewardedReady.value = false
        var earned = false
        ad.fullScreenContentCallback = object : FullScreenContentCallback() {
            override fun onAdDismissedFullScreenContent() {
                loadRewarded()
                if (earned) onReward()
            }

            override fun onAdFailedToShowFullScreenContent(error: AdError) {
                loadRewarded()
            }
        }
        ad.show(activity) { earned = true }
        return true
    }
}
