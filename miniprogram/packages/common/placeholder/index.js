Page({
  data: {
    title: "功能预告",
    desc: "该功能已在架构中预留，当前为设计占位页。"
  },
  onLoad(query) {
    this.setData({
      title: decodeURIComponent(query.title || "功能预告"),
      desc: decodeURIComponent(query.desc || "该功能已在架构中预留，当前为设计占位页。")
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
