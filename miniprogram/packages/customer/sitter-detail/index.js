const { getSitterDetailViewModel } = require("../../../services/view-models");
const { hasAmapKey, buildAmapStaticMapUrl } = require("../services/amap");
const { listSitters } = require("../../../services/cloud-api");
const { resolveAvatar } = require("../../../services/avatar-cloud");

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function buildStarItems(rating) {
  const score = clamp(Number(rating || 0), 0, 5);
  return [1, 2, 3, 4, 5].map((index) => {
    const fill = clamp((score - (index - 1)) * 100, 0, 100);
    return { key: index, fill: fill.toFixed(1) };
  });
}

Page({
  data: {
    detail: null,
    amapStaticMapUrl: "",
    amapReady: false,
    starItems: [],
    topTags: [],
    guarantees: [
      { icon: "证", title: "实名认证" },
      { icon: "学", title: "平台培训" },
      { icon: "盾", title: "服务保障" },
      { icon: "伞", title: "客服保障" }
    ],
    myServices: [
      { label: "食具清洁", icon: "/assets/icons/services/bowl-clean.svg" },
      { label: "添粮换水", icon: "/assets/icons/services/feed-water.svg" },
      { label: "铲屎添沙", icon: "/assets/icons/services/litter.svg" },
      { label: "健康检测", icon: "/assets/icons/services/health.svg" },
      { label: "环境巡查", icon: "/assets/icons/services/patrol.svg" },
      { label: "门窗通风", icon: "/assets/icons/services/window.svg" }
    ]
  },
  async onLoad(query) {
    const detail = getSitterDetailViewModel(query.id);
    detail.avatarUrl = resolveAvatar(detail.avatarUrl || "", "sitter");
    try {
      const res = await listSitters();
      const cloudSitter = (res.items || []).find((item) => item._id === detail.id || item.id === detail.id);
      if (cloudSitter) {
        detail.avatarUrl = resolveAvatar(cloudSitter.avatarFileId || cloudSitter.avatarUrl || "", "sitter");
      }
    } catch (error) {
      // keep fallback avatar
    }
    const amapReady = hasAmapKey();
    const amapStaticMapUrl = buildAmapStaticMapUrl({
      longitude: detail.longitude,
      latitude: detail.latitude,
      markerLabel: detail.name || "宠托师"
    });
    const starItems = buildStarItems(detail.rating);
    const topTags = (detail.tags || []).slice(0, 3);
    this.setData({
      detail,
      amapReady,
      amapStaticMapUrl,
      starItems,
      topTags
    });
  }
});
