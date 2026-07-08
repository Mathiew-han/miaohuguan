const { getCommunityArticle } = require("../../../services/community-content");

Page({
  data: {
    article: null
  },
  onLoad(query) {
    this.setData({
      article: getCommunityArticle(query.id)
    });
  },
  copySource(event) {
    const { url } = event.currentTarget.dataset;
    if (!url) {
      return;
    }
    wx.setClipboardData({
      data: url,
      success() {
        wx.showToast({
          title: "链接已复制",
          icon: "none"
        });
      }
    });
  }
});
