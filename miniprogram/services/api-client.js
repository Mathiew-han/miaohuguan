const { API_BASE_URL } = require("./cloud-config");
const {
  getToken,
  setToken,
  getSession,
  setSession,
  getUserRole,
  setUserRole
} = require("./session");

const DEFAULT_TIMEOUT_MS = 3500;
const LOGIN_TIMEOUT_MS = 2500;

function isLocalToken(token) {
  return !token || String(token).indexOf("local-token-") === 0;
}

function createOfflineLoginResult(role, reason) {
  const resolvedRole = role || "customer";
  const now = Date.now();
  const userId = resolvedRole === "sitter_active" ? "u_sitter_demo" : "u_demo";
  return {
    offline: true,
    reason: reason || "backend_unavailable",
    token: `local-token-${resolvedRole}-${now}`,
    profile: {
      userId,
      sitterId: resolvedRole === "sitter_active" ? "s1" : "",
      nickname: resolvedRole === "sitter_active" ? "林知夏" : "林安然",
      initials: "林",
      role: resolvedRole,
      avatarUrl: ""
    }
  };
}

function request(path, options = {}) {
  const token = getToken();
  return new Promise((resolve, reject) => {
    wx.request({
      url: `${API_BASE_URL}${path}`,
      method: options.method || "GET",
      data: options.data || undefined,
      timeout: options.timeout || DEFAULT_TIMEOUT_MS,
      header: {
        "content-type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(options.header || {})
      },
      success(res) {
        const ok = res.statusCode >= 200 && res.statusCode < 300;
        if (!ok) {
          const message = (res.data && res.data.message) || "请求失败";
          const error = new Error(message);
          error.statusCode = res.statusCode;
          error.response = res.data;
          reject(error);
          return;
        }
        resolve(res.data || {});
      },
      fail: reject
    });
  });
}

async function login(role) {
  const resolvedRole = role || getUserRole() || "customer";
  let result;
  try {
    result = await request("/auth/login", {
      method: "POST",
      timeout: LOGIN_TIMEOUT_MS,
      data: {
        code: `miniapp-${resolvedRole}-${Date.now()}`,
        role: resolvedRole
      }
    });
  } catch (error) {
    result = createOfflineLoginResult(resolvedRole, error && error.message);
  }
  const profile = result.profile || {};

  setUserRole(profile.role || resolvedRole);
  setToken(result.token || "");
  setSession({
    ...getSession(),
    loggedIn: true,
    role: profile.role || resolvedRole,
    userId: profile.userId || "",
    sitterId: profile.sitterId || "",
    userAvatarUrl: profile.avatarUrl || ""
  });

  const app = typeof getApp === "function" ? getApp() : null;
  if (app && app.globalData) {
    app.globalData.session = getSession();
  }

  return result;
}

async function ensureBackendSession(role) {
  const token = getToken();
  const session = getSession();
  const expectedRole = role || getUserRole() || (session && session.role) || "customer";
  if (!isLocalToken(token) && session && session.loggedIn && (!role || session.role === expectedRole)) {
    return session;
  }

  await login(expectedRole);
  return getSession();
}

async function requestWithAuth(path, options = {}) {
  const role = options.role || getUserRole() || "customer";
  await ensureBackendSession(role);
  try {
    return await request(path, options);
  } catch (error) {
    if (error && error.statusCode === 401) {
      await login(role);
      return request(path, options);
    }
    throw error;
  }
}

module.exports = {
  request,
  requestWithAuth,
  login,
  ensureBackendSession
};
