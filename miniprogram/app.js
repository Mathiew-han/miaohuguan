const { getSession, getUserRole } = require("./services/session");
const { getDefaultAvatars } = require("./services/cloud-api");

App({
  globalData: {
    theme: {
      brand: "#B89FC9",
      accent: "#FFF5F8",
      canvas: "#FFF5F8",
      secondary: "#C6C2CF"
    },
    session: {
      loggedIn: false,
      role: "customer"
    },
    avatarDefaults: {
      user: "",
      sitter: ""
    },
    launchAdShown: false
  },
  onLaunch() {
    if (wx.cloud) {
      wx.cloud.init({
        env: "cloudbase-d1gcq7iphefe233ca",
        traceUser: true
      });
    }
    this.globalData.session = getSession();
    this.globalData.session.role = getUserRole();
    this.bootstrapCloudDefaults();
  },
  async bootstrapCloudDefaults() {
    let cloudDefaults = {};
    try {
      cloudDefaults = await getDefaultAvatars();
    } catch (error) {
      cloudDefaults = {};
    }
    this.globalData.avatarDefaults = {
      user: cloudDefaults.user || cloudDefaults.userDefaultAvatar || "",
      sitter: cloudDefaults.sitter || cloudDefaults.sitterDefaultAvatar || "/assets/avatars/sitter-default.png"
    };
  },
  setRole(role) {
    this.globalData.session.role = role;
  },
  setLoggedIn(loggedIn) {
    this.globalData.session.loggedIn = loggedIn;
  }
});
