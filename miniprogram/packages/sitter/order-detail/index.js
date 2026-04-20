const { getSitterWorkbenchOrderDetail } = require("../../../services/view-models");
const { ensureActiveSitterAccess } = require("../../../utils/role-guard");
const { markOrderAccepted } = require("../../../services/order-store");

Page({
  data: {
    detail: null,
    mode: "pool",
    accessDenied: false
  },
  onLoad(query) {
    if (!ensureActiveSitterAccess()) {
      this.setData({
        accessDenied: true
      });
      return;
    }

    this.setData({
      detail: getSitterWorkbenchOrderDetail(query.id),
      mode: query.mode || "pool"
    });
  },
  goOnboarding() {
    wx.redirectTo({
      url: "/packages/sitter/onboarding/index"
    });
  },
  acceptOrder() {
    if (this.data.mode === "pool" && this.data.detail && this.data.detail.customerOrderId) {
      markOrderAccepted(this.data.detail.customerOrderId);
    }

    wx.navigateTo({
      url: `/packages/sitter/service/index?id=${this.data.detail.id}`
    });
  },
  rejectOrder() {
    wx.showToast({
      title: "已标记为拒单演示",
      icon: "none"
    });
  }
});
