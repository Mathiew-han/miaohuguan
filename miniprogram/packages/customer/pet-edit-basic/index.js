const { savePet } = require("../../../services/business-api");

Page({
  data: {
    form: {
      petType: "cat",
      name: "",
      birthday: "",
      gender: "female",
      weight: "",
      breed: "",
      tag: ""
    },
    typeOptions: [
      { value: "cat", label: "猫咪" },
      { value: "dog", label: "狗狗" },
      { value: "other", label: "其他" }
    ],
    genderOptions: [
      { value: "male", label: "弟弟" },
      { value: "female", label: "妹妹" }
    ]
  },
  onInput(event) {
    const field = event.currentTarget.dataset.field;
    this.setData({
      [`form.${field}`]: event.detail.value
    });
  },
  onOptionTap(event) {
    const { field, value } = event.currentTarget.dataset;
    this.setData({
      [`form.${field}`]: value
    });
  },
  chooseAvatar() {
    wx.showToast({
      title: "头像上传已预留",
      icon: "none"
    });
  },
  chooseBirthday() {
    wx.showToast({
      title: "生日选择已预留",
      icon: "none"
    });
  },
  chooseTags() {
    wx.showToast({
      title: "标签选择已预留",
      icon: "none"
    });
  },
  async savePet() {
    const form = this.data.form || {};
    const name = String(form.name || "").trim();
    const breed = String(form.breed || "").trim();

    if (!name || !breed) {
      wx.showToast({
        title: "请填写名字和品种",
        icon: "none"
      });
      return;
    }

    wx.showLoading({
      title: "保存中",
      mask: true
    });

    try {
      await savePet({
        name,
        petType: form.petType,
        species: form.petType,
        birthday: form.birthday,
        gender: form.gender === "male" ? "公猫" : form.gender === "female" ? "母猫" : form.gender,
        weightKg: form.weight,
        breed,
        tag: form.tag,
        personality: form.tag || "暂无特殊照护说明"
      });
      wx.hideLoading();
      wx.showToast({
        title: "已保存",
        icon: "success"
      });
      setTimeout(() => {
        wx.navigateBack({
          delta: 1,
          fail() {
            wx.navigateTo({
              url: "/packages/customer/pets/index"
            });
          }
        });
      }, 400);
    } catch (error) {
      wx.hideLoading();
      wx.showToast({
        title: error.message || "保存失败",
        icon: "none"
      });
    }
  }
});
