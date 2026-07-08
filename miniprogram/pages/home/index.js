const { getHomePageViewModel } = require("../../services/view-models");
const { syncCustomTabBar } = require("../../utils/tab-bar");
const { navigateToPage, switchTabPage } = require("../../utils/navigation");
const { getLocalAssets, resolveHomeAssetUrls } = require("../../services/home-assets-cloud");
const { getUserRole } = require("../../services/session");
const { getSitterDeposit } = require("../../services/sitter-deposit");
const { DEFAULT_LOCATION_NAME, getLocationDisplay, setSelectedLocation } = require("../../services/location-store");

Page({
  data: {
    banner: {},
    features: [],
    metrics: [],
    featuredSitter: {},
    services: [],
    homePosterSrc: "",
    feedCatSrc: "",
    peripheralsSrc: "",
    sitterDecorSrc: "",
    currentLocation: DEFAULT_LOCATION_NAME,
    navTop: 48,
    navHeight: 32,
    brandTop: 92,
    posterOffset: 0,
    posterScale: 1,
    posterOpacity: 1,
    contentLift: 0,
    launchAdVisible: false,
    launchAdCountdown: 3,
    launchAdProgress: 0,
    launchAdTop: 48,
    launchAdHeight: 32
  },
  onPageScroll(event) {
    const scrollTop = Math.max(event.scrollTop || 0, 0);
    const capped = Math.min(scrollTop, 360);
    const posterOffset = Math.round(capped * 0.18);
    const posterScale = 1 + Math.min(capped / 360, 1) * 0.035;
    const posterOpacity = Math.max(0.82, 1 - capped / 1800);
    const contentLift = -Math.round(Math.min(capped, 140) * 0.1);
    const nextState = {
      posterOffset,
      posterScale: Number(posterScale.toFixed(3)),
      posterOpacity: Number(posterOpacity.toFixed(3)),
      contentLift
    };

    if (
      this._lastParallaxState &&
      this._lastParallaxState.posterOffset === nextState.posterOffset &&
      this._lastParallaxState.posterScale === nextState.posterScale &&
      this._lastParallaxState.posterOpacity === nextState.posterOpacity &&
      this._lastParallaxState.contentLift === nextState.contentLift
    ) {
      return;
    }

    this._lastParallaxState = nextState;
    this.setData(nextState);
  },
  onLoad() {
    this.syncLocationNavLayout();
    this.closeLaunchAd();
  },
  async onShow() {
    this.setData({
      ...getHomePageViewModel(),
      currentLocation: getLocationDisplay(DEFAULT_LOCATION_NAME)
    });
    await this.syncCloudVisualAssets();
    syncCustomTabBar(this, 0);
  },
  onHide() {
    this.clearLaunchAdTimers();
  },
  onUnload() {
    this.clearLaunchAdTimers();
  },
  syncLocationNavLayout() {
    const fallback = {
      navTop: 48,
      navHeight: 32,
      brandTop: 92,
      launchAdTop: 48,
      launchAdHeight: 32
    };

    if (!wx.getMenuButtonBoundingClientRect) {
      this.setData(fallback);
      return;
    }

    try {
      const menuButton = wx.getMenuButtonBoundingClientRect();
      if (!menuButton || !menuButton.top || !menuButton.height) {
        this.setData(fallback);
        return;
      }
      this.setData({
        navTop: menuButton.top,
        navHeight: menuButton.height,
        brandTop: menuButton.top + menuButton.height + 18,
        launchAdTop: menuButton.top,
        launchAdHeight: menuButton.height
      });
    } catch (error) {
      this.setData(fallback);
    }
  },
  syncCloudVisualAssets() {
    const localAssets = getLocalAssets();
    this.setData({
      homePosterSrc: localAssets.poster,
      feedCatSrc: localAssets.feedCat,
      peripheralsSrc: localAssets.peripherals,
      sitterDecorSrc: localAssets.sitterDecor
    });
    resolveHomeAssetUrls().then((urls) => {
      this.setData({
        homePosterSrc: urls.poster,
        feedCatSrc: urls.feedCat,
        peripheralsSrc: urls.peripherals,
        sitterDecorSrc: urls.sitterDecor
      });
    });
  },
  tryShowLaunchAd() {
    const app = getApp();
    if (app.globalData.launchAdShown) {
      return;
    }

    app.globalData.launchAdShown = true;
    this.clearLaunchAdTimers();
    this.setData({
      launchAdVisible: true,
      launchAdCountdown: 3,
      launchAdProgress: 0
    });

    let elapsed = 0;
    this._launchAdProgressTimer = setInterval(() => {
      elapsed += 100;
      this.setData({
        launchAdProgress: Math.min(100, Math.round((elapsed / 3000) * 100))
      });
    }, 100);

    this._launchAdCountdownTimer = setInterval(() => {
      const nextCountdown = Math.max(0, this.data.launchAdCountdown - 1);
      this.setData({
        launchAdCountdown: nextCountdown
      });
      if (nextCountdown <= 0) {
        this.closeLaunchAd();
      }
    }, 1000);

    this._launchAdCloseTimer = setTimeout(() => {
      this.closeLaunchAd();
    }, 3400);
  },
  clearLaunchAdTimers() {
    if (this._launchAdCountdownTimer) {
      clearInterval(this._launchAdCountdownTimer);
      this._launchAdCountdownTimer = null;
    }
    if (this._launchAdProgressTimer) {
      clearInterval(this._launchAdProgressTimer);
      this._launchAdProgressTimer = null;
    }
    if (this._launchAdCloseTimer) {
      clearTimeout(this._launchAdCloseTimer);
      this._launchAdCloseTimer = null;
    }
  },
  closeLaunchAd() {
    this.clearLaunchAdTimers();
    if (!this.data.launchAdVisible) {
      return;
    }
    this.setData({
      launchAdVisible: false,
      launchAdCountdown: 0,
      launchAdProgress: 100
    });
  },
  skipLaunchAd() {
    this.closeLaunchAd();
  },
  openLaunchAdTarget() {
    this.closeLaunchAd();
    navigateToPage("/packages/customer/peripherals/index");
  },
  noop() {},
  goBooking() {
    this.closeLaunchAd();
    navigateToPage("/packages/customer/booking/index?sitterId=s1");
  },
  goPeripherals() {
    this.closeLaunchAd();
    navigateToPage("/packages/customer/peripherals/index");
  },
  chooseLocation() {
    wx.chooseLocation({
      success: (res) => {
        const location = setSelectedLocation(res);
        this.setData({
          currentLocation: location.displayName
        });
      },
      fail: (error) => {
        if (error && /cancel/i.test(error.errMsg || "")) {
          return;
        }
        wx.showToast({
          title: "暂未选择位置",
          icon: "none"
        });
      }
    });
  },
  onFeatureTap(event) {
    const feature = event.detail;
    if (feature && (feature.path === "/pages/sitter-entry/index" || feature.path === "/packages/sitter/onboarding/index")) {
      this.openSitterEntry();
      return;
    }
    if (feature && feature.path === "/pages/community/index") {
      wx.setStorageSync("catCareTabContext", "customer");
      switchTabPage(feature.path);
      return;
    }
    this.closeLaunchAd();
    navigateToPage(feature.path);
  },
  openSitterEntry() {
    let role = "customer";
    let deposit = { status: "unpaid" };
    try {
      role = getUserRole();
      deposit = getSitterDeposit();
    } catch (error) {
      role = "customer";
      deposit = { status: "unpaid" };
    }

    if (role === "sitter_active" && deposit.status === "paid") {
      wx.setStorageSync("catCareTabContext", "sitter");
      switchTabPage("/pages/orders/index");
      return;
    }

    this.closeLaunchAd();
    navigateToPage("/pages/sitter-entry/index");
  },
  openFeaturedSitter() {
    navigateToPage(`/packages/customer/sitter-detail/index?id=${this.data.featuredSitter.id}`);
  },
  openSitterList() {
    navigateToPage("/pages/sitters/index");
  },
  onServiceTap(event) {
    const { index } = event.currentTarget.dataset;
    const service = this.data.services[index];
    if (service.available) {
      this.goBooking();
      return;
    }
    navigateToPage(`/packages/common/placeholder/index?title=${encodeURIComponent(service.title)}&desc=${encodeURIComponent(service.description)}`);
  }
});
