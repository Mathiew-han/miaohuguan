const { getAddressesViewModel } = require("../../../services/view-models");

Page({
  data: {
    addresses: []
  },
  onShow() {
    this.setData({
      addresses: getAddressesViewModel()
    });
  },
  addAddress() {
    wx.showToast({
      title: "演示版仅展示样式",
      icon: "none"
    });
  }
});
