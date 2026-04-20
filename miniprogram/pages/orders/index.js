const { getOrdersViewModel } = require("../../services/view-models");

Page({
  data: {
    activeTab: "all",
    tabs: [
      { key: "all", label: "全部订单" },
      { key: "pendingPayment", label: "待支付" },
      { key: "pendingAccept", label: "待接单" },
      { key: "service", label: "待服务" },
      { key: "review", label: "待评价" },
      { key: "refund", label: "待退款" }
    ],
    orders: []
  },
  onShow() {
    this.refresh();
  },
  refresh() {
    this.setData({
      orders: getOrdersViewModel(this.data.activeTab)
    });
  },
  onTabTap(event) {
    this.setData({
      activeTab: event.currentTarget.dataset.key
    });
    this.refresh();
  },
  openDetail(event) {
    const { id } = event.currentTarget.dataset;
    wx.navigateTo({
      url: `/packages/customer/order-detail/index?id=${id}`
    });
  },
  onPrimaryTap(event) {
    const { status, id } = event.currentTarget.dataset;
    if (status === "待支付") {
      wx.navigateTo({
        url: `/packages/customer/payment-success/index?fromOrder=${id}`
      });
      return;
    }
    wx.showToast({
      title: "演示版为静态交互",
      icon: "none"
    });
  },
  onGoHome() {
    wx.switchTab({
      url: "/pages/home/index"
    });
  }
});
