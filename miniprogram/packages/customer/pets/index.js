const { fetchPetsViewModel } = require("../../../services/business-api");

Page({
  data: {
    pets: []
  },
  async onShow() {
    this.setData({
      pets: await fetchPetsViewModel()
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
