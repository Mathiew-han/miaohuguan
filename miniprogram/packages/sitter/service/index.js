const { getSitterWorkbenchOrderDetail } = require("../../../services/view-models");
const { ensureActiveSitterAccess } = require("../common/role-guard");
const { markOrderInService } = require("../../../services/order-store");
const { getSitterOrderDetail, startOrder: startBackendOrder } = require("../../../services/orders-api");
const { chooseMapProvider } = require("../../../utils/map-provider");

function getCurrentLocation() {
  return new Promise((resolve, reject) => {
    wx.getLocation({
      type: "gcj02",
      success: resolve,
      fail: reject
    });
  });
}

function toRadians(value) {
  return (Number(value) * Math.PI) / 180;
}

function getDistanceMeters(from, to) {
  const earthRadius = 6371000;
  const fromLat = toRadians(from.latitude);
  const toLat = toRadians(to.latitude);
  const deltaLat = toRadians(to.latitude - from.latitude);
  const deltaLng = toRadians(to.longitude - from.longitude);
  const a =
    Math.sin(deltaLat / 2) * Math.sin(deltaLat / 2) +
    Math.cos(fromLat) * Math.cos(toLat) * Math.sin(deltaLng / 2) * Math.sin(deltaLng / 2);
  return earthRadius * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function formatDistanceMeters(value) {
  const meters = Math.max(0, Math.round(Number(value) || 0));
  if (meters >= 1000) {
    return `${(meters / 1000).toFixed(1)}km`;
  }
  return `${meters}m`;
}

Page({
  data: {
    detail: null,
    accessDenied: false,
    started: false,
    locationChecking: false,
    locationCheckText: "待校验",
    checks: [
      { label: "到达后确认环境与猫咪状态", done: true },
      { label: "按要求完成投喂与补水", done: false },
      { label: "陪伴互动并整理现场", done: false }
    ]
  },
  async onLoad(query) {
    if (!ensureActiveSitterAccess()) {
      this.setData({
        accessDenied: true
      });
      return;
    }

    let detail;
    try {
      detail = await getSitterOrderDetail(query.id);
    } catch (error) {
      detail = getSitterWorkbenchOrderDetail(query.id);
    }

    this.setData({
      detail
    });
  },
  goOnboarding() {
    wx.redirectTo({
      url: "/pages/sitter-entry/index"
    });
  },
  onPrimaryServiceAction() {
    if (this.data.locationChecking) {
      return;
    }

    if (this.data.started) {
      this.uploadProof();
      return;
    }

    this.startService();
  },
  async startService() {
    if (this.data.started || this.data.locationChecking) {
      return;
    }

    const detail = this.data.detail || {};
    const target = detail.serviceLocation || {};
    if (!target.latitude || !target.longitude) {
      wx.showToast({
        title: "缺少服务地址坐标",
        icon: "none"
      });
      return;
    }

    this.setData({
      locationChecking: true,
      locationCheckText: "定位中"
    });

    try {
      const current = await getCurrentLocation();
      const distance = getDistanceMeters(current, target);
      const radiusMeters = Number(target.radiusMeters || 800);
      if (distance > radiusMeters) {
        this.setData({
          locationChecking: false,
          locationCheckText: "未通过"
        });
        wx.showModal({
          title: "当前位置不一致",
          content: `请到达用户服务地址附近后再开始服务。当前距离约 ${formatDistanceMeters(distance)}。`,
          showCancel: false
        });
        return;
      }

      this.setData({
        started: true,
        locationChecking: false,
        locationCheckText: `已通过 · ${formatDistanceMeters(distance)}`,
        checks: [
          { label: "到达后确认环境与猫咪状态", done: true },
          { label: "按要求完成投喂与补水", done: true },
          { label: "陪伴互动并整理现场", done: false }
        ]
      });
      if (detail.customerOrderId) {
        try {
          await startBackendOrder(detail.customerOrderId, current);
        } catch (error) {
          markOrderInService(detail.customerOrderId);
        }
      }
    } catch (error) {
      this.setData({
        locationChecking: false,
        locationCheckText: "待校验"
      });
      wx.showModal({
        title: "需要定位",
        content: "开始服务前需要确认当前位置与用户服务地址一致，请允许定位后再操作。",
        showCancel: false
      });
    }
  },
  uploadProof() {
    if (!this.data.started) {
      wx.showToast({
        title: "请先开始服务",
        icon: "none"
      });
      return;
    }

    wx.navigateTo({
      url: `/packages/sitter/proof/index?id=${this.data.detail.customerOrderId || this.data.detail.id}`
    });
  },
  chooseNavigationMap() {
    const detail = this.data.detail || {};
    const location = detail.serviceLocation || {};
    chooseMapProvider({
      latitude: Number(location.latitude || detail.latitude),
      longitude: Number(location.longitude || detail.longitude),
      name: `${detail.customerName || detail.maskedName || "客户"}服务地址`,
      address: detail.address || ""
    });
  }
});
