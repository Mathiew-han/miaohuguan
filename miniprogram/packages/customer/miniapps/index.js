const { getMiniappPromotionsViewModel } = require("../../../services/view-models");

Page({
  data: {
    hero: {},
    apps: [],
    partners: []
  },
  onLoad() {
    this.setData(getMiniappPromotionsViewModel());
  },
  onAppTap(event) {
    const app = this.data.apps.find((item) => item.id === event.currentTarget.dataset.id);
    if (!app) {
      return;
    }
    if (app.appId) {
      wx.navigateToMiniProgram({
        appId: app.appId,
        path: app.path || "",
        fail() {
          wx.showToast({
            title: "暂未配置跳转",
            icon: "none"
          });
        }
      });
      return;
    }
    wx.showToast({
      title: "善后咨询已记录",
      icon: "none"
    });
  },
  onPartnerTap() {
    wx.showToast({
      title: "善后咨询已记录",
      icon: "none"
    });
  }
});
