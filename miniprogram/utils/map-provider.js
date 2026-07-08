const MAP_PROVIDER_LABELS = {
  amap: "高德地图",
  tencent: "腾讯地图",
  baidu: "百度地图",
  other: "其他地图"
};

const PROVIDER_OPTIONS = [
  { key: "amap", label: "高德地图" },
  { key: "tencent", label: "腾讯地图" },
  { key: "baidu", label: "百度地图" },
  { key: "other", label: "其他地图" }
];

function copyAddress(address, provider) {
  if (!address) {
    return;
  }

  wx.setClipboardData({
    data: address,
    success: () => {
      wx.showToast({
        title: provider && provider !== "tencent" ? `${MAP_PROVIDER_LABELS[provider]}地址已复制` : "地址已复制",
        icon: "none"
      });
    }
  });
}

function openServiceLocation(options) {
  const safeOptions = options || {};
  const provider = safeOptions.provider || "tencent";
  const latitude = Number(safeOptions.latitude || 0);
  const longitude = Number(safeOptions.longitude || 0);
  const address = safeOptions.address || "";
  const name = safeOptions.name || "服务地址";

  if (!latitude || !longitude) {
    copyAddress(address, provider);
    return;
  }

  if (provider !== "tencent") {
    copyAddress(address, provider);
  }

  wx.openLocation({
    latitude,
    longitude,
    scale: 17,
    name,
    address
  });
}

function chooseMapProvider(options) {
  wx.showActionSheet({
    itemList: PROVIDER_OPTIONS.map((item) => item.label),
    success: (res) => {
      const selected = PROVIDER_OPTIONS[res.tapIndex];
      if (!selected) {
        return;
      }
      openServiceLocation(Object.assign({}, options, {
        provider: selected.key
      }));
    }
  });
}

module.exports = {
  openServiceLocation,
  chooseMapProvider
};
