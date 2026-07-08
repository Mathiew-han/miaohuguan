const { getUserRole } = require("../../../services/session");
const { getWorkbenchViewModel } = require("../../../services/view-models");
const { getSitterWorkbench } = require("../../../services/orders-api");

Page({
  data: {
    role: "customer",
    stats: [],
    poolOrders: [],
    servingOrders: [],
    month: {}
  },
  async onShow() {
    const role = getUserRole();
    this.setData({
      role
    });
    if (role === "sitter_active") {
      const data = await getSitterWorkbench().catch(() => getWorkbenchViewModel());
      this.setData(data);
    }
  },
  openOnboarding() {
    wx.redirectTo({
      url: "/pages/sitter-entry/index"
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
