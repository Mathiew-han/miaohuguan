const { getWorkbenchViewModel } = require("../../../services/view-models");
const { getSitterWorkbench } = require("../../../services/orders-api");
const { ensureActiveSitterAccess } = require("../common/role-guard");

Page({
  data: {
    orders: [],
    history: false
  },
  onLoad(query) {
    this.allowed = ensureActiveSitterAccess();
    this.setData({
      history: query && query.history === "1"
    });
  },
  async onShow() {
    if (!this.allowed) {
      return;
    }

    let data;
    try {
      data = await getSitterWorkbench();
    } catch (error) {
      data = getWorkbenchViewModel();
    }
    this.setData({
      orders: this.data.history ? data.completedOrders : data.poolOrders
    });
  },
  openDetail(event) {
    const { id } = event.currentTarget.dataset;
    const mode = this.data.history ? "completed" : "pool";
    wx.navigateTo({
      url: `/packages/sitter/order-detail/index?id=${id}&mode=${mode}`
    });
  }
});
