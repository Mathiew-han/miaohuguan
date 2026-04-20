Page({
  data: {
    personality: "慢热，见陌生人会先躲起来。",
    photos: ["正脸照", "环境照"]
  },
  onInput(event) {
    this.setData({
      personality: event.detail.value
    });
  },
  addPhoto() {
    const photos = this.data.photos.concat(`照片 ${this.data.photos.length + 1}`);
    this.setData({
      photos: photos.slice(0, 4)
    });
  },
  savePet() {
    wx.showToast({
      title: "已保存演示稿",
      icon: "success"
    });
    setTimeout(() => {
      wx.navigateBack({
        delta: 2,
        fail() {
          wx.navigateTo({
            url: "/packages/customer/pets/index"
          });
        }
      });
    }, 400);
  }
});
