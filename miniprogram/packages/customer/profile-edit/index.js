const { getSession } = require("../../../services/session");
const { resolveAvatar, chooseAndUploadAvatar } = require("../../../services/avatar-cloud");
const { fetchProfileViewModel, saveProfile } = require("../../../services/business-api");

Page({
  data: {
    saving: false,
    uploadingAvatar: false,
    form: {
      nickname: "",
      phone: "",
      intro: "",
      avatarUrl: ""
    }
  },
  async onShow() {
    const session = getSession();
    if (!session.loggedIn) {
      wx.redirectTo({
        url: "/pages/auth/login/index"
      });
      return;
    }

    const profile = await fetchProfileViewModel();
    this.setData({
      form: {
        nickname: profile.name || "",
        phone: profile.phone || "",
        intro: profile.intro || "",
        avatarUrl: profile.avatarUrl || ""
      }
    });
  },
  onInput(event) {
    const field = event.currentTarget.dataset.field;
    this.setData({
      [`form.${field}`]: event.detail.value
    });
  },
  async chooseAvatar() {
    const session = getSession();
    if (!session.loggedIn || !session.userId) {
      wx.showToast({
        title: "请先登录",
        icon: "none"
      });
      return;
    }

    try {
      this.setData({ uploadingAvatar: true });
      wx.showLoading({ title: "上传中", mask: true });
      const profile = await chooseAndUploadAvatar("user", session.userId);
      this.setData({
        uploadingAvatar: false,
        form: {
          ...this.data.form,
          avatarUrl: resolveAvatar(profile.avatarUrl || "", "user")
        }
      });
      wx.hideLoading();
      wx.showToast({
        title: "头像已更新",
        icon: "success"
      });
    } catch (error) {
      this.setData({ uploadingAvatar: false });
      wx.hideLoading();
      wx.showToast({
        title: "上传失败",
        icon: "none"
      });
    }
  },
  async saveProfile() {
    if (this.data.saving) {
      return;
    }

    const nickname = String(this.data.form.nickname || "").trim();
    const phone = String(this.data.form.phone || "").trim();
    const intro = String(this.data.form.intro || "").trim();
    const avatarUrl = String(this.data.form.avatarUrl || "").trim();

    if (!nickname) {
      wx.showToast({
        title: "请输入昵称",
        icon: "none"
      });
      return;
    }

    if (!/^1\d{10}$/.test(phone)) {
      wx.showToast({
        title: "手机号格式不正确",
        icon: "none"
      });
      return;
    }

    this.setData({ saving: true });
    try {
      await saveProfile({
        nickname,
        phone,
        intro,
        avatarUrl
      });
      wx.showToast({
        title: "已保存",
        icon: "success"
      });
      wx.navigateBack({
        delta: 1
      });
    } catch (error) {
      wx.showToast({
        title: error.message || "保存失败",
        icon: "none"
      });
    } finally {
      this.setData({ saving: false });
    }
  },
  goBack() {
    const pages = getCurrentPages();
    if (pages.length > 1) {
      wx.navigateBack({ delta: 1 });
      return;
    }
    wx.switchTab({
      url: "/pages/profile/index"
    });
  }
});
