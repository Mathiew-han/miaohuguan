const { getWorkbenchViewModel } = require("../../../services/view-models");
const { ensureActiveSitterAccess } = require("../../../utils/role-guard");

Page({
  data: {
    orders: []
  },
  onLoad() {
    this.allowed = ensureActiveSitterAccess();
  },
  onShow() {
    if (!this.allowed) {
      return;
    }

    const data = getWorkbenchViewModel();
    this.setData({
      orders: data.poolOrders
    });
  },
  openDetail(event) {
    const { id } = event.currentTarget.dataset;
    wx.navigateTo({
      url: `/packages/sitter/order-detail/index?id=${id}&mode=pool`
    });
  }
});
