const SESSION_KEY = "catCareSession";
const ROLE_KEY = "catCareRole";

function getSession() {
  const session = wx.getStorageSync(SESSION_KEY);
  if (session && typeof session === "object") {
    return session;
  }
  return {
    loggedIn: false,
    role: "customer"
  };
}

function setSession(session) {
  wx.setStorageSync(SESSION_KEY, session);
}

function clearSession() {
  wx.removeStorageSync(SESSION_KEY);
}

function getUserRole() {
  return wx.getStorageSync(ROLE_KEY) || "customer";
}

function setUserRole(role) {
  wx.setStorageSync(ROLE_KEY, role);
}

module.exports = {
  getSession,
  setSession,
  clearSession,
  getUserRole,
  setUserRole
};
