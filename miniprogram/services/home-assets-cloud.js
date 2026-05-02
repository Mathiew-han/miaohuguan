const STORAGE_KEY = "catCareHomeCloudAssetsV1";

const LOCAL_ASSETS = {
  poster: "/assets/posters/home-poster.png",
  feedCat: "/assets/buttons/feed-cat.png",
  training: "/assets/buttons/cat-training.png"
};

function getLocalAssets() {
  return { ...LOCAL_ASSETS };
}

function getCachedCloudAssets() {
  const cached = wx.getStorageSync(STORAGE_KEY);
  if (cached && typeof cached === "object") {
    return cached;
  }
  return null;
}

function setCachedCloudAssets(value) {
  wx.setStorageSync(STORAGE_KEY, value || {});
}

function extFromPath(path) {
  const text = String(path || "");
  const idx = text.lastIndexOf(".");
  return idx > -1 ? text.slice(idx + 1) : "png";
}

async function uploadAsset(localPath, cloudKey) {
  const ext = extFromPath(localPath);
  const cloudPath = `assets/home/${cloudKey}_${Date.now()}.${ext}`;
  const res = await wx.cloud.uploadFile({
    cloudPath,
    filePath: localPath
  });
  return res.fileID;
}

async function ensureHomeAssetsOnCloud() {
  const cached = getCachedCloudAssets();
  if (cached && cached.poster && cached.feedCat && cached.training) {
    return cached;
  }

  const poster = await uploadAsset(LOCAL_ASSETS.poster, "poster");
  const feedCat = await uploadAsset(LOCAL_ASSETS.feedCat, "feed-cat");
  const training = await uploadAsset(LOCAL_ASSETS.training, "training");

  const payload = { poster, feedCat, training };
  setCachedCloudAssets(payload);
  return payload;
}

async function resolveCloudTempUrls(fileIds) {
  const list = [fileIds.poster, fileIds.feedCat, fileIds.training].filter(Boolean);
  if (!list.length) {
    return getLocalAssets();
  }

  const res = await wx.cloud.getTempFileURL({
    fileList: list
  });

  const map = {};
  (res.fileList || []).forEach((item) => {
    map[item.fileID] = item.tempFileURL;
  });

  return {
    poster: map[fileIds.poster] || LOCAL_ASSETS.poster,
    feedCat: map[fileIds.feedCat] || LOCAL_ASSETS.feedCat,
    training: map[fileIds.training] || LOCAL_ASSETS.training
  };
}

module.exports = {
  getLocalAssets,
  ensureHomeAssetsOnCloud,
  resolveCloudTempUrls
};
