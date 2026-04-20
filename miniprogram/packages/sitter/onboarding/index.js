const { getUserRole, setUserRole, getSession, setSession } = require("../../../services/session");

Page({
  data: {
    role: "customer"
  },
  onShow() {
    this.setData({
      role: getUserRole()
    });
  },
  submitDemo() {
    const session = getSession();
    const app = getApp();
    setUserRole("sitter_pending");
    setSession({
      ...session,
      loggedIn: true,
      role: "sitter_pending"
    });
    app.setRole("sitter_pending");
    app.setLoggedIn(true);
    this.setData({
      role: "sitter_pending"
    });
  },
  approveDemo() {
    const session = getSession();
    const app = getApp();
    setUserRole("sitter_active");
    setSession({
      ...session,
      loggedIn: true,
      role: "sitter_active"
    });
    app.setRole("sitter_active");
    app.setLoggedIn(true);
    this.setData({
      role: "sitter_active"
    });
  },
  openWorkbench() {
    wx.navigateTo({
      url: "/packages/sitter/workbench/index"
    });
  }
});
