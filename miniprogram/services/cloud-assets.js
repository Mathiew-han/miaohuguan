const CLOUD_FILE_PREFIX = "cloud://cloudbase-d1gcq7iphefe233ca.636c-cloudbase-d1gcq7iphefe233ca-1435850696/assets";

const CLOUD_ASSET_FILE_IDS = {
  homePoster: fileId("posters/home-poster.jpg"),
  feedCat: fileId("buttons/feed-cat.png"),
  petPeripherals: fileId("buttons/pet-peripherals.png"),
  catCarrier: fileId("buttons/cat-carrier.png"),
  sitterDecor: fileId("decor/sitter-onboarding-cat.png"),
  communityPerchCat: fileId("decor/community-perch-cat.png"),
  profileHeroCat: fileId("profile/profile-hero-cat.jpg"),
  sitterDefaultAvatar: fileId("avatars/sitter-default.png")
};

function fileId(path) {
  return `${CLOUD_FILE_PREFIX}/${path}`;
}

function getAssetKeyByFileId(fileID) {
  return Object.keys(CLOUD_ASSET_FILE_IDS).find((key) => CLOUD_ASSET_FILE_IDS[key] === fileID) || "unknown";
}

async function resolveCloudAssetUrls(keys) {
  const assetKeys = Array.isArray(keys) ? keys : Object.keys(CLOUD_ASSET_FILE_IDS);
  const fileList = assetKeys.map((key) => CLOUD_ASSET_FILE_IDS[key]).filter(Boolean);

  if (!wx.cloud || !fileList.length) {
    return {};
  }

  try {
    const res = await wx.cloud.getTempFileURL({ fileList });
    const urlByFileId = {};
    (res.fileList || []).forEach((item) => {
      if (item.fileID && item.tempFileURL) {
        urlByFileId[item.fileID] = item.tempFileURL;
      }
    });
    const unresolved = (res.fileList || []).filter((item) => !item.tempFileURL || item.status !== 0);
    if (unresolved.length) {
      console.warn(
        "云资源临时地址解析失败",
        unresolved.map((item) => ({
          assetKey: getAssetKeyByFileId(item.fileID),
          fileID: item.fileID,
          status: item.status,
          errMsg: item.errMsg || "",
          hasTempFileURL: Boolean(item.tempFileURL)
        }))
      );
    }

    return assetKeys.reduce((result, key) => {
      const id = CLOUD_ASSET_FILE_IDS[key] || "";
      result[key] = urlByFileId[id] || "";
      return result;
    }, {});
  } catch (error) {
    console.warn("云资源临时地址解析异常", error);
    return {};
  }
}

module.exports = {
  resolveCloudAssetUrls
};
