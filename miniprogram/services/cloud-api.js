const { CLOUD_API_FUNCTION_NAME } = require("./cloud-config");

async function callApi(action, payload = {}) {
  const res = await wx.cloud.callFunction({
    name: CLOUD_API_FUNCTION_NAME,
    data: {
      action,
      ...payload
    }
  });

  const result = (res && res.result) || {};
  if (!result.ok) {
    throw new Error(result.message || "云函数调用失败");
  }

  return result;
}

function authLogin(role) {
  return callApi("authLogin", { role });
}

function getUserProfile(userId, role) {
  return callApi("getUserProfile", { userId, role });
}

function listOrders(userId, role) {
  return callApi("listOrders", { userId, role });
}

function listSitters() {
  return callApi("listSitters");
}

function createOrder(userId, role, payload) {
  return callApi("createOrder", { userId, role, payload });
}

function bindAvatar(targetType, targetId, avatarFileId) {
  return callApi("bindAvatar", { targetType, targetId, avatarFileId });
}

function getDefaultAvatars() {
  return callApi("getDefaultAvatars");
}

module.exports = {
  callApi,
  authLogin,
  getUserProfile,
  listOrders,
  listSitters,
  createOrder,
  bindAvatar,
  getDefaultAvatars
};
