const { bindAvatar } = require("./cloud-api");

function getAppDefaults() {
  const app = getApp();
  const defaults = (app && app.globalData && app.globalData.avatarDefaults) || {};
  return {
    user: defaults.user || "",
    sitter: defaults.sitter || ""
  };
}

function resolveAvatar(avatarFileId, type) {
  const defaults = getAppDefaults();
  const fallback = type === "sitter" ? defaults.sitter : defaults.user;
  return avatarFileId || fallback || "/assets/pets-service-image/1.png";
}

function inferExt(filePath) {
  const text = String(filePath || "");
  const idx = text.lastIndexOf(".");
  if (idx < 0) {
    return "png";
  }
  const ext = text.slice(idx + 1).toLowerCase();
  if (["jpg", "jpeg", "png", "webp"].includes(ext)) {
    return ext;
  }
  return "png";
}

async function chooseAndUploadAvatar(targetType, targetId) {
  const chooseRes = await wx.chooseImage({
    count: 1,
    sizeType: ["compressed"],
    sourceType: ["album", "camera"]
  });
  const tempFilePath = chooseRes.tempFilePaths[0];
  const ext = inferExt(tempFilePath);
  const cloudPath = `avatars/${targetType}/${targetId}_${Date.now()}.${ext}`;

  const uploadRes = await wx.cloud.uploadFile({
    cloudPath,
    filePath: tempFilePath
  });
  const avatarFileId = uploadRes.fileID;
  const bindRes = await bindAvatar(targetType, targetId, avatarFileId);
  return bindRes.profile;
}

module.exports = {
  resolveAvatar,
  chooseAndUploadAvatar
};
