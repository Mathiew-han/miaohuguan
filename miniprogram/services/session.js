const SESSION_KEY = "catCareSession";
const ROLE_KEY = "catCareRole";
const TOKEN_KEY = "catCareToken";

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
  wx.removeStorageSync(TOKEN_KEY);
}

function getUserRole() {
  return wx.getStorageSync(ROLE_KEY) || "customer";
}

function setUserRole(role) {
  wx.setStorageSync(ROLE_KEY, role);
}

function getToken() {
  return wx.getStorageSync(TOKEN_KEY) || "";
}

function setToken(token) {
  wx.setStorageSync(TOKEN_KEY, token || "");
}

module.exports = {
  getSession,
  setSession,
  clearSession,
  getUserRole,
  setUserRole,
  getToken,
  setToken
};
