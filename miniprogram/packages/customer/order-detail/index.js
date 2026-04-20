const { getOrderDetailViewModel } = require("../../../services/view-models");

Page({
  data: {
    detail: null,
    primaryAction: "查看详情"
  },
  onLoad(query) {
    const detail = getOrderDetailViewModel(query.id || "o1001");
    this.setData({
      detail,
      primaryAction: this.getPrimaryAction(detail.status)
    });
  },
  getPrimaryAction(status) {
    if (status === "待支付") {
      return "立即支付";
    }
    if (status === "待接单") {
      return "提醒查看";
    }
    if (status === "待评价") {
      return "去评价";
    }
    if (status === "退款中") {
      return "查看退款进度";
    }
    return "联系平台";
  },
  handlePrimary() {
    wx.showToast({
      title: "演示版为静态交互",
      icon: "none"
    });
  }
});
