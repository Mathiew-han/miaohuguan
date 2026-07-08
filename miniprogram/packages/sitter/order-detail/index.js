const { getSitterWorkbenchOrderDetail } = require("../../../services/view-models");
const { ensureActiveSitterAccess } = require("../common/role-guard");
const { markOrderAccepted } = require("../../../services/order-store");
const { getSitterOrderDetail, acceptOrder: acceptBackendOrder } = require("../../../services/orders-api");
const { chooseMapProvider } = require("../../../utils/map-provider");

Page({
  data: {
    detail: null,
    mode: "pool",
    accessDenied: false
  },
  async onLoad(query) {
    if (!ensureActiveSitterAccess()) {
      this.setData({
        accessDenied: true
      });
      return;
    }

    let detail;
    try {
      detail = await getSitterOrderDetail(query.id);
    } catch (error) {
      detail = getSitterWorkbenchOrderDetail(query.id);
    }

    this.setData({
      detail,
      mode: query.mode || "pool"
    });
  },
  goOnboarding() {
    wx.redirectTo({
      url: "/pages/sitter-entry/index"
    });
  },
  async acceptOrder() {
    if (this.data.mode === "pool" && this.data.detail && this.data.detail.customerOrderId) {
      try {
        await acceptBackendOrder(this.data.detail.customerOrderId);
      } catch (error) {
        markOrderAccepted(this.data.detail.customerOrderId);
      }
    }

    wx.navigateTo({
      url: `/packages/sitter/service/index?id=${this.data.detail.customerOrderId || this.data.detail.id}`
    });
  },
  rejectOrder() {
    if (this.data.mode !== "pool") {
      wx.navigateBack({ delta: 1 });
      return;
    }
    wx.showToast({
      title: "已忽略此单",
      icon: "none"
    });
    setTimeout(() => {
      wx.navigateBack({ delta: 1 });
    }, 350);
  },
  chooseNavigationMap() {
    const detail = this.data.detail || {};
    const location = detail.serviceLocation || {};
    const latitude = Number(location.latitude || detail.latitude);
    const longitude = Number(location.longitude || detail.longitude);
    const address = detail.address || "";
    const name = `${detail.customerName || detail.maskedName || "客户"}服务地址`;

    chooseMapProvider({
      latitude,
      longitude,
      name,
      address
    });
  }
});
