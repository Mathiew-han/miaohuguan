Page({
  data: {
    orderId: ""
  },
  async onLoad(query) {
    const orderId = query.fromOrder || "";

    if (orderId) {
      const { markOrderPaid } = require("../../../services/order-store");
      const { mockPayOrder } = require("../../../services/orders-api");
      try {
        await mockPayOrder(orderId);
      } catch (error) {
        markOrderPaid(orderId);
      }
    }

    this.setData({
      orderId
    });
  },
  goOrderDetail() {
    if (!this.data.orderId) {
      wx.setStorageSync("catCareTabContext", "customer");
      wx.switchTab({
        url: "/pages/orders/index"
      });
      return;
    }

    wx.redirectTo({
      url: `/packages/customer/order-detail/index?id=${this.data.orderId}`
    });
  },
  backHome() {
    wx.switchTab({
      url: "/pages/home/index"
    });
  }
});
