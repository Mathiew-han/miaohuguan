const { getSession, getUserRole } = require("./services/session");
const { CLOUD_ENV_ID } = require("./services/cloud-config");
const { getDefaultAvatars } = require("./services/cloud-api");

App({
  globalData: {
    theme: {
      brand: "#B89FC9",
      accent: "#F2E4D8",
      canvas: "#F9F7F2",
      secondary: "#C6C2CF"
    },
    session: {
      loggedIn: false,
      role: "customer"
    },
    avatarDefaults: {
      user: "",
      sitter: ""
    }
  },
  onLaunch() {
    if (wx.cloud) {
      wx.cloud.init({
        env: CLOUD_ENV_ID,
        traceUser: true
      });
    } else {
      console.warn("当前基础库不支持云能力，请升级微信客户端基础库。");
    }
    this.globalData.session = getSession();
    this.globalData.session.role = getUserRole();
    this.bootstrapCloudDefaults();
  },
  async bootstrapCloudDefaults() {
    try {
      const res = await getDefaultAvatars();
      this.globalData.avatarDefaults = {
        user: res.userDefaultAvatar || "",
        sitter: res.sitterDefaultAvatar || ""
      };
    } catch (error) {
      this.globalData.avatarDefaults = {
        user: "",
        sitter: ""
      };
    }
  },
  setRole(role) {
    this.globalData.session.role = role;
  },
  setLoggedIn(loggedIn) {
    this.globalData.session.loggedIn = loggedIn;
  }
});
