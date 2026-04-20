const { getHomePageViewModel } = require("../../services/view-models");
const { syncCustomTabBar } = require("../../utils/tab-bar");

Page({
  data: {
    banner: {},
    features: [],
    metrics: [],
    featuredSitter: {},
    services: []
  },
  onShow() {
    this.setData(getHomePageViewModel());
    syncCustomTabBar(this, 0);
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
