package app.rork.p2zfu1ef50qgyr1nxlc2ue

import android.app.Application
import app.rork.p2zfu1ef50qgyr1nxlc2ue.data.Store
import app.rork.p2zfu1ef50qgyr1nxlc2ue.monetization.Ads
import app.rork.p2zfu1ef50qgyr1nxlc2ue.monetization.Connectivity
import app.rork.p2zfu1ef50qgyr1nxlc2ue.monetization.Premium

class SudokuApp : Application() {
    lateinit var store: Store
        private set
    lateinit var premium: Premium
        private set
    lateinit var ads: Ads
        private set
    lateinit var connectivity: Connectivity
        private set

    override fun onCreate() {
        super.onCreate()
        store = Store(this)
        premium = Premium(this, store)
        ads = Ads(this)
        connectivity = Connectivity(this)
        premium.init()
        // Premium users never see ads, so don't even start the SDK for them.
        if (!store.premium) ads.init()
    }
}
