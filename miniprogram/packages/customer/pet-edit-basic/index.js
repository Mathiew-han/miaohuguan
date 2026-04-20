Page({
  data: {
    form: {
      name: "新成员",
      type: "英短",
      age: "1 岁",
      gender: "公猫"
    }
  },
  onInput(event) {
    const field = event.currentTarget.dataset.field;
    this.setData({
      [`form.${field}`]: event.detail.value
    });
  },
  goNext() {
    wx.navigateTo({
      url: "/packages/customer/pet-edit-extra/index"
    });
  }
});
