Page({
  data: {
    orderId: ""
  },
  onLoad(query) {
    const orderId = query.fromOrder || "";

    if (orderId) {
      const { markOrderPaid } = require("../../../services/order-store");
      markOrderPaid(orderId);
    }

    this.setData({
      orderId
    });
  },
  goOrderDetail() {
    if (!this.data.orderId) {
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
