const { getSession, getUserRole, setSession, setUserRole, setToken } = require("../../../services/session");
const { authLogin } = require("../../../services/cloud-api");
const { navigateToPage, switchTabPage } = require("../../../utils/navigation");

Page({
  data: {
    agreed: true,
    navTop: 48,
    navHeight: 32,
    navTotalHeight: 80
  },
  onLoad() {
    this.syncNavLayout();
  },
  onShow() {
    const session = getSession();
    if (session.loggedIn) {
      switchTabPage("/pages/profile/index");
    }
  },
  syncNavLayout() {
    if (!wx.getMenuButtonBoundingClientRect) {
      return;
    }

    try {
      const menuButton = wx.getMenuButtonBoundingClientRect();
      if (!menuButton || !menuButton.top || !menuButton.height) {
        return;
      }
      this.setData({
        navTop: menuButton.top,
        navHeight: menuButton.height,
        navTotalHeight: menuButton.bottom || menuButton.top + menuButton.height
      });
    } catch (error) {
      // Keep fallback metrics.
    }
  },
  goBack() {
    const pages = getCurrentPages();
    if (pages.length > 1) {
      wx.navigateBack();
      return;
    }
    switchTabPage("/pages/profile/index");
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
    this.login("登录/注册");
  },
  async login(channel) {
    if (!this.data.agreed) {
      wx.showToast({
        title: "请先同意协议",
        icon: "none"
      });
      return;
    }

    const app = getApp();
    const role = getUserRole() || "customer";
    let result;
    try {
      result = await authLogin(role);
    } catch (error) {
      wx.showToast({
        title: error.message || "登录失败，请检查后端服务",
        icon: "none"
      });
      return;
    }

    const session = {
      loggedIn: true,
      role: (result.profile && result.profile.role) || role,
      channel,
      userId: result.profile && result.profile.userId,
      userAvatarUrl: result.profile && result.profile.avatarUrl,
      sitterId: (result.profile && result.profile.sitterId) || ""
    };

    setUserRole(session.role);
    setToken(result.token || "");
    setSession(session);
    app.setLoggedIn(true);
    app.setRole(session.role);
    if (result.offline) {
      wx.showToast({
        title: "已离线登录，后端恢复后自动同步",
        icon: "none"
      });
    }
    switchTabPage("/pages/profile/index");
  },
  openPolicy(event) {
    const title = event.currentTarget.dataset.title;
    navigateToPage(`/packages/common/placeholder/index?title=${encodeURIComponent(title)}&desc=${encodeURIComponent("协议内容会在这里统一展示。")}`);
  }
});
