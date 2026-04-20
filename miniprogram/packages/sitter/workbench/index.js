const { getUserRole } = require("../../../services/session");
const { getWorkbenchViewModel } = require("../../../services/view-models");

Page({
  data: {
    role: "customer",
    stats: [],
    poolOrders: [],
    servingOrders: [],
    month: {}
  },
  onShow() {
    const role = getUserRole();
    this.setData({
      role
    });
    if (role === "sitter_active") {
      this.setData(getWorkbenchViewModel());
    }
  },
  openOnboarding() {
    wx.redirectTo({
      url: "/packages/sitter/onboarding/index"
    });
  },
  openPool() {
    wx.navigateTo({
      url: "/packages/sitter/order-pool/index"
    });
  },
  openPoolDetail(event) {
    const { id } = event.currentTarget.dataset;
    wx.navigateTo({
      url: `/packages/sitter/order-detail/index?id=${id}&mode=pool`
    });
  },
  openService(event) {
    const { id } = event.currentTarget.dataset;
    wx.navigateTo({
      url: `/packages/sitter/service/index?id=${id}`
    });
  }
});
