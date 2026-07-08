const { getSitterDetailViewModel } = require("../../../services/view-models");
const { fetchSitterDetailViewModel } = require("../../../services/business-api");
const { resolveAvatar } = require("../../../services/avatar-cloud");

const SELECTED_SITTER_KEY = "catCareSelectedSitterId";

const DEFAULT_LOCATION = {
  latitude: 31.2304,
  longitude: 121.4737
};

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

function buildDiaryEntries(detail) {
  const diaryEntries = Array.isArray(detail && detail.diaryEntries) ? detail.diaryEntries : [];
  return diaryEntries.map((item, index) => ({
    id: item.id || `diary-${index}`,
    time: item.time || "已完成",
    text: item.text || "本次服务已完成，照护过程已由喵护官记录。",
    videoTitle: item.videoTitle || "服务视频",
    videoPath: item.videoPath || "",
    videoDuration: item.videoDuration || "",
    petsText: item.petsText || "",
    serviceName: item.serviceName || "上门传膳"
  }));
}

function buildReviewItems(detail) {
  const reviews = Array.isArray(detail && detail.reviews) ? detail.reviews : [];
  if (reviews.length) {
    return reviews.map((item, index) => ({
      id: `review-${index}`,
      user: item.user || "匿名家长",
      rating: item.rating || 5,
      text: item.text || "服务认真，反馈及时。"
    }));
  }

  return [
    {
      id: "review-default-1",
      user: "林女士",
      rating: 5,
      text: "到达、喂食、清洁和离开都会同步，猫咪状态也记录得很清楚。"
    }
  ];
}

function buildGalleryPhotos(detail) {
  const gallery = Array.isArray(detail && detail.gallery) ? detail.gallery : [];
  return gallery
    .filter((item) => typeof item === "string" && (
      item.indexOf("/") === 0 ||
      item.indexOf("http://") === 0 ||
      item.indexOf("https://") === 0 ||
      item.indexOf("wxfile://") === 0
    ))
    .slice(0, 5)
    .map((url, index) => ({
      id: `gallery-${index}`,
      url
    }));
}

Page({
  data: {
    detail: null,
    activeInfoTab: "diary",
    diaryEntries: [],
    reviewItems: [],
    mapLatitude: 31.2304,
    mapLongitude: 121.4737,
    mapScale: 13,
    mapMarkers: [],
    mapCircles: [],
    userLocation: null,
    showUserLocation: false,
    starItems: [],
    topTags: [],
    galleryPhotos: [],
    from: ""
  },
  async onLoad(query = {}) {
    const detail = await fetchSitterDetailViewModel(query.id).catch(() => getSitterDetailViewModel(query.id));
    detail.avatarUrl = resolveAvatar(detail.avatarUrl || "", "sitter");
    const mapState = this.buildMapState(detail);
    const starItems = buildStarItems(detail.rating);
    const topTags = (detail.tags || []).slice(0, 3);
    this.setData({
      detail,
      ...mapState,
      starItems,
      topTags,
      from: query.from || "",
      diaryEntries: buildDiaryEntries(detail),
      reviewItems: buildReviewItems(detail),
      galleryPhotos: buildGalleryPhotos(detail)
    });
  },
  onInfoTabTap(event) {
    this.setData({
      activeInfoTab: event.currentTarget.dataset.tab || "diary"
    });
  },
  buildMapState(detail) {
    const { latitude, longitude } = this.getSitterLocation(detail);
    return {
      mapLatitude: latitude,
      mapLongitude: longitude,
      mapScale: 13,
      mapMarkers: [
        {
          id: 1,
          latitude,
          longitude,
          title: detail.name || "喵护官",
          width: 30,
          height: 30,
          callout: {
            content: detail.locationName || detail.name || "喵护官",
            display: "ALWAYS",
            color: "#4f4460",
            fontSize: 12,
            borderRadius: 14,
            bgColor: "#fff5f8",
            padding: 8
          }
        }
      ],
      mapCircles: [
        {
          latitude,
          longitude,
          radius: 1800,
          color: "#B89FC944",
          fillColor: "#B89FC91A",
          strokeWidth: 1
        }
      ]
    };
  },
  getSitterLocation(detail) {
    const latitude = Number(detail && detail.latitude);
    const longitude = Number(detail && detail.longitude);
    return {
      latitude: Number.isFinite(latitude) ? latitude : DEFAULT_LOCATION.latitude,
      longitude: Number.isFinite(longitude) ? longitude : DEFAULT_LOCATION.longitude
    };
  },
  updateToUserLocation() {
    wx.getLocation({
      type: "gcj02",
      success: (res) => {
        const nextState = {
          userLocation: {
            latitude: res.latitude,
            longitude: res.longitude
          },
          showUserLocation: true,
          mapLatitude: res.latitude,
          mapLongitude: res.longitude,
          mapScale: 14
        };

        this.setData(nextState);
      },
      fail: () => {
        wx.showModal({
          title: "需要定位权限",
          content: "请允许微信定位，用于展示你与喵护官服务范围的位置关系。",
          confirmText: "去设置",
          success: (modal) => {
            if (modal.confirm) {
              wx.openSetting();
            }
          }
        });
      }
    });
  },
  focusSitter() {
    if (!this.data.detail) {
      return;
    }
    const mapState = this.buildMapState(this.data.detail);
    this.setData(mapState);
  },
  chooseSitter() {
    if (!this.data.detail) {
      return;
    }
    const id = this.data.detail.id;
    wx.setStorageSync(SELECTED_SITTER_KEY, id);

    if (this.data.from === "booking") {
      const pages = getCurrentPages();
      const bookingIndex = pages.findIndex((page) => page.route === "packages/customer/booking/index");
      if (bookingIndex >= 0) {
        wx.navigateBack({
          delta: pages.length - 1 - bookingIndex
        });
        return;
      }
    }

    wx.navigateTo({
      url: `/packages/customer/booking/index?sitterId=${id}`
    });
  }
});
