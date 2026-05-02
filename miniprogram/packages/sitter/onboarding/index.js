const { getUserRole, setUserRole, getSession, setSession } = require("../../../services/session");
const { chooseAndUploadAvatar, resolveAvatar } = require("../../../services/avatar-cloud");

Page({
  data: {
    role: "customer",
    sitterAvatarUrl: ""
  },
  onShow() {
    const session = getSession();
    this.setData({
      role: getUserRole(),
      sitterAvatarUrl: resolveAvatar(session.sitterAvatarFileId || "", "sitter")
    });
  },
  submitDemo() {
    const session = getSession();
    const app = getApp();
    setUserRole("sitter_pending");
    setSession({
      ...session,
      loggedIn: true,
      role: "sitter_pending",
      sitterId: session.sitterId || "s1"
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
      role: "sitter_active",
      sitterId: session.sitterId || "s1"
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
  },
  async uploadSitterAvatar() {
    const session = getSession();
    const sitterId = session.sitterId || "s1";
    try {
      wx.showLoading({ title: "上传中", mask: true });
      const profile = await chooseAndUploadAvatar("sitter", sitterId);
      const avatarUrl = resolveAvatar(profile.avatarFileId || profile.avatarUrl || "", "sitter");
      setSession({
        ...session,
        sitterId,
        sitterAvatarFileId: profile.avatarFileId || profile.avatarUrl || ""
      });
      this.setData({
        sitterAvatarUrl: avatarUrl
      });
      wx.hideLoading();
      wx.showToast({
        title: "头像已更新",
        icon: "success"
      });
    } catch (error) {
      wx.hideLoading();
      wx.showToast({
        title: "上传失败",
        icon: "none"
      });
    }
  }
});
