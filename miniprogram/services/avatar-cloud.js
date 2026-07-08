const { API_BASE_URL } = require("./cloud-config");
const { getToken } = require("./session");

function getAppDefaults() {
  const app = getApp();
  const defaults = (app && app.globalData && app.globalData.avatarDefaults) || {};
  return {
    user: defaults.user || "",
    sitter: defaults.sitter || ""
  };
}

function resolveAvatar(avatarUrl, type) {
  const defaults = getAppDefaults();
  const fallback = type === "sitter" ? defaults.sitter : defaults.user;
  return avatarUrl || fallback || "/assets/avatars/sitter-default.png";
}

async function chooseAndUploadAvatar(targetType, targetId) {
  const chooseRes = await wx.chooseImage({
    count: 1,
    sizeType: ["compressed"],
    sourceType: ["album", "camera"]
  });

  const token = getToken();
  const tempFilePath = chooseRes.tempFilePaths[0];

  return new Promise((resolve, reject) => {
    wx.uploadFile({
      url: `${API_BASE_URL}/media/avatar/upload`,
      filePath: tempFilePath,
      name: "file",
      formData: {
        targetType,
        targetId
      },
      header: token
        ? {
            Authorization: `Bearer ${token}`
          }
        : {},
      success(res) {
        if (res.statusCode < 200 || res.statusCode >= 300) {
          reject(new Error("上传失败"));
          return;
        }

        try {
          const data = JSON.parse(res.data || "{}");
          resolve(data.profile || {});
        } catch (error) {
          reject(error);
        }
      },
      fail: reject
    });
  });
}

module.exports = {
  resolveAvatar,
  chooseAndUploadAvatar
};
