const { getSession, getUserRole, setSession, setUserRole, setToken } = require("../../../services/session");
const { authLogin } = require("../../../services/cloud-api");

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
  async login(channel) {
    if (!this.data.agreed) {
      wx.showToast({
        title: "请先同意协议",
        icon: "none"
      });
      return;
    }

    try {
      await wx.login();
      const app = getApp();
      const role = getUserRole() || "customer";
      const result = await authLogin(role);

      const session = {
        loggedIn: true,
        role,
        channel,
        userId: result.profile && result.profile.userId,
        userAvatarFileId: result.profile && (result.profile.avatarFileId || result.profile.avatarUrl),
        sitterId: role.indexOf("sitter") === 0 ? "s1" : ""
      };

      setUserRole(role);
      setToken(result.token || "");
      setSession(session);
      app.setLoggedIn(true);
      app.setRole(role);
      wx.switchTab({
        url: "/pages/home/index"
      });
    } catch (error) {
      wx.showToast({
        title: "登录失败，请稍后再试",
        icon: "none"
      });
    }
  },
  openPolicy(event) {
    const title = event.currentTarget.dataset.title;
    wx.navigateTo({
      url: `/packages/common/placeholder/index?title=${encodeURIComponent(title)}&desc=${encodeURIComponent("演示版仅提供协议入口样式，正式内容后续由法务与运营配置。")}`
    });
  }
});
