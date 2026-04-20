const { getSession, getUserRole, setSession, setUserRole } = require("../../../services/session");

Page({
  data: {
    agreed: true
  },
  onShow() {
    const session = getSession();
    if (session.loggedIn) {
      wx.switchTab({
        url: "/pages/home/index"
      });
    }
  },
  toggleAgreement() {
    this.setData({
      agreed: !this.data.agreed
    });
  },
  onWechatLogin() {
    this.login("微信快捷登录");
  },
  onPhoneLogin() {
    this.login("手机号登录");
  },
  goHome() {
    wx.switchTab({
      url: "/pages/home/index"
    });
  },
  login(channel) {
    if (!this.data.agreed) {
      wx.showToast({
        title: "请先同意协议",
        icon: "none"
      });
      return;
    }

    const app = getApp();
    const role = getUserRole() || "customer";
    const session = {
      loggedIn: true,
      role,
      channel
    };
    setUserRole(role);
    setSession(session);
    app.setLoggedIn(true);
    app.setRole(role);
    wx.switchTab({
      url: "/pages/home/index"
    });
  },
  openPolicy(event) {
    const title = event.currentTarget.dataset.title;
    wx.navigateTo({
      url: `/packages/common/placeholder/index?title=${encodeURIComponent(title)}&desc=${encodeURIComponent("演示版仅提供协议入口样式，正式内容后续由法务与运营配置。")}`
    });
  }
});
