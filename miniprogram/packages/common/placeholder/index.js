Page({
  data: {
    title: "功能预告",
    desc: "该功能即将开放。"
  },
  onLoad(query) {
    this.setData({
      title: decodeURIComponent(query.title || "功能预告"),
      desc: decodeURIComponent(query.desc || "该功能即将开放。")
    });
    wx.setNavigationBarTitle({
      title: decodeURIComponent(query.title || "功能预告")
    });
  },
  navigateBack() {
    wx.navigateBack({
      fail() {
        wx.switchTab({
          url: "/pages/home/index"
        });
      }
    });
  }
});
