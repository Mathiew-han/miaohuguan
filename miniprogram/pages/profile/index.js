const { getSession, getUserRole, setUserRole, clearSession } = require("../../services/session");
const { syncCustomTabBar } = require("../../utils/tab-bar");
const { navigateToPage, switchTabPage } = require("../../utils/navigation");
const { fetchProfileViewModel } = require("../../services/business-api");

Page({
  data: {
    user: null,
    role: "customer",
    profileMode: "customer",
    profileHeroSrc: "/assets/profile/profile-hero-cat.jpg",
    defaultAvatarSrc: "/assets/avatars/sitter-default.png",
    sitterReviews: [
      { user: "沈女士", rating: "5.0", text: "时间准，沟通细，视频里猫咪状态很好。" },
      { user: "赵先生", rating: "5.0", text: "连续约了三次，整体非常专业。" },
      { user: "周女士", rating: "4.8", text: "到家前会再次确认，很有边界感。" }
    ],
    sitterReviewStats: [
      { value: "4.9", label: "综合评分" },
      { value: "216", label: "累计好评" },
      { value: "97%", label: "复约意愿" }
    ],
    quickActions: [
      { title: "我的订单", icon: "/assets/icons/profile/orders-themed.svg", path: "/pages/orders/index", tab: true },
      { title: "我的宠物", icon: "/assets/icons/features/pet-profile.svg", path: "/packages/customer/pets/index", tab: false },
      {
        title: "地址管理",
        icon: "/assets/icons/profile/address-themed.svg",
        path: "/packages/customer/addresses/index",
        tab: false
      }
    ],
    settings: [
      { title: "联系客服", action: "contact" },
      { title: "隐私与协议", path: "/packages/customer/privacy/index" },
      { title: "账号安全", path: "/packages/customer/settings/index" }
    ]
  },
  async onShow() {
    const session = getSession();
    const user = session.loggedIn ? await fetchProfileViewModel() : null;
    const role = session.loggedIn ? getUserRole() : "customer";
    const profileMode = session.loggedIn && role === "sitter_active" && wx.getStorageSync("catCareTabContext") === "sitter" ? "reviews" : "customer";
    this.setData({
      user,
      role,
      profileMode
    });
    syncCustomTabBar(this, profileMode === "reviews" ? 1 : 3);
  },
  requireLogin() {
    const session = getSession();
    if (session.loggedIn) {
      return true;
    }
    navigateToPage("/pages/auth/login/index");
    return false;
  },
  openProfileEdit() {
    if (!this.requireLogin()) {
      return;
    }

    navigateToPage("/packages/customer/profile-edit/index");
  },
  onQuickTap(event) {
    const { action, path, tab } = event.currentTarget.dataset;
    if (action === "contact") {
      if (wx.openCustomerServiceChat) {
        wx.openCustomerServiceChat({
          extInfo: {},
          corpId: "",
          fail: () => {
            wx.showToast({
              title: "请通过微信客服入口联系平台",
              icon: "none"
            });
          }
        });
        return;
      }
      wx.showToast({
        title: "请通过微信客服入口联系平台",
        icon: "none"
      });
      return;
    }
    if (path === "/packages/customer/privacy/index" || path === "/packages/customer/settings/index") {
      navigateToPage(path);
      return;
    }
    if (!this.requireLogin()) {
      return;
    }
    if (path === "/pages/orders/index") {
      wx.setStorageSync("catCareTabContext", "customer");
    }
    if (Number(tab) === 1) {
      switchTabPage(path);
      return;
    }
    navigateToPage(path);
  },
  goLogin() {
    navigateToPage("/pages/auth/login/index");
  },
  logout() {
    clearSession();
    setUserRole("customer");
    const app = getApp();
    app.setRole("customer");
    app.setLoggedIn(false);
    this.setData({
      user: null,
      role: "customer",
      profileMode: "customer"
    });
    navigateToPage("/pages/auth/login/index");
  }
});
