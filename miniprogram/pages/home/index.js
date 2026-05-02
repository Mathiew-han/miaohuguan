const { getHomePageViewModel } = require("../../services/view-models");
const { syncCustomTabBar } = require("../../utils/tab-bar");
const { getLocalAssets, ensureHomeAssetsOnCloud, resolveCloudTempUrls } = require("../../services/home-assets-cloud");

Page({
  data: {
    banner: {},
    features: [],
    metrics: [],
    featuredSitter: {},
    services: [],
    homePosterSrc: "/assets/posters/home-poster.png",
    feedCatSrc: "/assets/buttons/feed-cat.png",
    trainingSrc: "/assets/buttons/cat-training.png"
  },
  async onShow() {
    this.setData(getHomePageViewModel());
    await this.syncCloudVisualAssets();
    syncCustomTabBar(this, 0);
  },
  async syncCloudVisualAssets() {
    const localAssets = getLocalAssets();
    this.setData({
      homePosterSrc: localAssets.poster,
      feedCatSrc: localAssets.feedCat,
      trainingSrc: localAssets.training
    });

    try {
      const cloudIds = await ensureHomeAssetsOnCloud();
      const urls = await resolveCloudTempUrls(cloudIds);
      this.setData({
        homePosterSrc: urls.poster,
        feedCatSrc: urls.feedCat,
        trainingSrc: urls.training
      });
    } catch (error) {
      // Keep local fallback when cloud upload or temp URL resolve fails.
    }
  },
  goBooking() {
    wx.navigateTo({
      url: "/packages/customer/booking/index?sitterId=s1"
    });
  },
  goTraining() {
    wx.navigateTo({
      url: `/packages/common/placeholder/index?title=${encodeURIComponent("猫咪洗护")}&desc=${encodeURIComponent("猫咪洗护服务入口已预留，当前为首页快捷按键展示。")}`
    });
  },
  onFeatureTap(event) {
    const feature = event.detail;
    wx.navigateTo({
      url: feature.path
    });
  },
  openFeaturedSitter() {
    wx.navigateTo({
      url: `/packages/customer/sitter-detail/index?id=${this.data.featuredSitter.id}`
    });
  },
  openSitterList() {
    wx.switchTab({
      url: "/pages/sitters/index"
    });
  },
  onServiceTap(event) {
    const { index } = event.currentTarget.dataset;
    const service = this.data.services[index];
    if (service.available) {
      this.goBooking();
      return;
    }
    wx.navigateTo({
      url: `/packages/common/placeholder/index?title=${encodeURIComponent(service.title)}&desc=${encodeURIComponent(service.description)}`
    });
  }
});
