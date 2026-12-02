package app.rork.p2zfu1ef50qgyr1nxlc2ue.monetization

import android.app.Activity
import android.app.Application
import android.util.Log
import app.rork.p2zfu1ef50qgyr1nxlc2ue.BuildConfig
import app.rork.p2zfu1ef50qgyr1nxlc2ue.Config
import app.rork.p2zfu1ef50qgyr1nxlc2ue.data.Store
import com.revenuecat.purchases.CustomerInfo
import com.revenuecat.purchases.Package
import com.revenuecat.purchases.PurchaseParams
import com.revenuecat.purchases.Purchases
import com.revenuecat.purchases.PurchasesConfiguration
import com.revenuecat.purchases.getCustomerInfoWith
import com.revenuecat.purchases.getOfferingsWith
import com.revenuecat.purchases.interfaces.UpdatedCustomerInfoListener
import com.revenuecat.purchases.purchaseWith
import com.revenuecat.purchases.restorePurchasesWith
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow

sealed interface PurchaseOutcome {
    data object Success : PurchaseOutcome
    data object Cancelled : PurchaseOutcome
    data object NothingToRestore : PurchaseOutcome
    data object Unavailable : PurchaseOutcome
    data class Failed(val message: String) : PurchaseOutcome
}

/**
 * One-time "Premium" unlock through Google Play Billing via RevenueCat.
 * The unlocked state is cached on the device so offline play keeps working.
 */
class Premium(private val app: Application, private val store: Store) {
    companion object {
        const val ENTITLEMENT = "premium"
        private const val TAG = "Premium"
    }

    private val _isPremium = MutableStateFlow(store.premium)
    val isPremium: StateFlow<Boolean> = _isPremium.asStateFlow()

    private val _price = MutableStateFlow<String?>(null)
    val price: StateFlow<String?> = _price.asStateFlow()

    private var pkg: Package? = null
    private var configured = false

    fun init() {
        val key = Config.allValues["EXPO_PUBLIC_REVENUECAT_ANDROID_API_KEY"].orEmpty()
        if (key.isBlank()) {
            if (BuildConfig.DEBUG) Log.d(TAG, "premium_init skipped reason=no_api_key")
            return
        }
        try {
            Purchases.configure(PurchasesConfiguration.Builder(app, key).build())
            configured = true
            Purchases.sharedInstance.updatedCustomerInfoListener =
                UpdatedCustomerInfoListener { apply(it) }
            refresh()
        } catch (e: Exception) {
            if (BuildConfig.DEBUG) Log.d(TAG, "premium_init failed error=${e.message}")
        }
    }

    fun refresh() {
        if (!configured) return
        Purchases.sharedInstance.getCustomerInfoWith(onError = {}, onSuccess = { apply(it) })
        Purchases.sharedInstance.getOfferingsWith(onError = {}, onSuccess = { offerings ->
            val current = offerings.current
            pkg = current?.lifetime ?: current?.availablePackages?.firstOrNull()
            _price.value = pkg?.product?.price?.formatted
        })
    }

    private fun apply(info: CustomerInfo) {
        val active = info.entitlements[ENTITLEMENT]?.isActive == true
        store.premium = active
        _isPremium.value = active
    }

    fun purchase(activity: Activity, onResult: (PurchaseOutcome) -> Unit) {
        val p = pkg
        if (!configured || p == null) {
            refresh()
            onResult(PurchaseOutcome.Unavailable)
            return
        }
        Purchases.sharedInstance.purchaseWith(
            PurchaseParams.Builder(activity, p).build(),
            onError = { error, userCancelled ->
                onResult(if (userCancelled) PurchaseOutcome.Cancelled else PurchaseOutcome.Failed(error.message))
            },
            onSuccess = { _, info ->
                apply(info)
                onResult(if (_isPremium.value) PurchaseOutcome.Success else PurchaseOutcome.Failed("—"))
            },
        )
    }

    fun restore(onResult: (PurchaseOutcome) -> Unit) {
        if (!configured) {
            onResult(PurchaseOutcome.Unavailable)
            return
        }
        Purchases.sharedInstance.restorePurchasesWith(
            onError = { onResult(PurchaseOutcome.Failed(it.message)) },
            onSuccess = { info ->
                apply(info)
                onResult(if (_isPremium.value) PurchaseOutcome.Success else PurchaseOutcome.NothingToRestore)
            },
        )
    }
}
