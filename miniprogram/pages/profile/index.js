const { getProfileViewModel } = require("../../services/view-models");
const { getSession, getUserRole, setSession, setUserRole, clearSession } = require("../../services/session");
const { syncCustomTabBar } = require("../../utils/tab-bar");

function placeholderPath(title, desc) {
  return `/packages/common/placeholder/index?title=${encodeURIComponent(title)}&desc=${encodeURIComponent(desc)}`;
}

Page({
  data: {
    user: null,
    role: "customer",
    roleOptions: [
      { key: "customer", label: "普通用户" },
      { key: "sitter_pending", label: "审核中宠托师" },
      { key: "sitter_active", label: "已通过宠托师" }
    ],
    quickActions: [
      { title: "我的订单", path: "/pages/orders/index", tab: false },
      { title: "我的宠物", path: "/packages/customer/pets/index", tab: false },
      { title: "我的收藏", path: placeholderPath("我的收藏", "收藏列表已为后续商品与宠托师收藏预留位置。"), tab: false }
    ],
    settings: [
      { title: "地址管理", path: "/packages/customer/addresses/index" },
      { title: "联系客服", path: placeholderPath("联系客服", "后续可接入企业微信、客服会话或电话热线。") },
      { title: "隐私与协议", path: placeholderPath("隐私与协议", "正式版本由法务与运营在后台统一维护协议内容。") },
      { title: "账号安全", path: "/packages/customer/settings/index" }
    ]
  },
  onShow() {
    const session = getSession();
    const user = session.loggedIn ? getProfileViewModel() : null;
    this.setData({
      user,
      role: getUserRole()
    });
    syncCustomTabBar(this, 3);
  },
  onSelectRole(event) {
    const role = event.currentTarget.dataset.role;
    const session = getSession();
    setUserRole(role);
    setSession({
      ...session,
      loggedIn: true,
      role
    });
    const app = getApp();
    app.setRole(role);
    app.setLoggedIn(true);
    this.setData({
      role,
      user: getProfileViewModel()
    });
  },
  onQuickTap(event) {
    const { path, tab } = event.currentTarget.dataset;
    if (Number(tab) === 1) {
      wx.switchTab({ url: path });
      return;
    }
    wx.navigateTo({ url: path });
  },
  goLogin() {
    wx.navigateTo({
      url: "/pages/auth/login/index"
    });
  },
  openWorkbench() {
    if (this.data.role === "sitter_active") {
      wx.navigateTo({
        url: "/packages/sitter/workbench/index"
      });
      return;
    }
    wx.navigateTo({
      url: "/packages/sitter/onboarding/index"
    });
  },
  logout() {
    clearSession();
    setUserRole("customer");
    const app = getApp();
    app.setRole("customer");
    app.setLoggedIn(false);
    this.setData({
      user: null,
      role: "customer"
    });
    wx.navigateTo({
      url: "/pages/auth/login/index"
    });
  }
});
