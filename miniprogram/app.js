const { getSession, getUserRole } = require("./services/session");

App({
  globalData: {
    theme: {
      brand: "#F08A24",
      accent: "#FFD2A2",
      canvas: "#FFF3E8"
    },
    session: {
      loggedIn: false,
      role: "customer"
    }
  },
  onLaunch() {
    this.globalData.session = getSession();
    this.globalData.session.role = getUserRole();
  },
  setRole(role) {
    this.globalData.session.role = role;
  },
  setLoggedIn(loggedIn) {
    this.globalData.session.loggedIn = loggedIn;
  }
});
