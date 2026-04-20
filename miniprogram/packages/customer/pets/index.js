const { getPetsViewModel } = require("../../../services/view-models");

Page({
  data: {
    pets: []
  },
  onShow() {
    this.setData({
      pets: getPetsViewModel()
    });
  },
  addPet() {
    wx.navigateTo({
      url: "/packages/customer/pet-edit-basic/index"
    });
  },
  editPet() {
    wx.navigateTo({
      url: "/packages/customer/pet-edit-basic/index"
    });
  }
});
