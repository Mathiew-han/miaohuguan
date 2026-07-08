const { syncCustomTabBar } = require("../../utils/tab-bar");
const { DEFAULT_AFTERCARE_LOCATION, getLocationDisplay, setSelectedLocation } = require("../../services/location-store");

Page({
  data: {
    navTop: 24,
    navHeight: 32,
    navTotalHeight: 88,
    aftercareContentTop: 88,
    aftercareLocationText: DEFAULT_AFTERCARE_LOCATION,
    aftercarePageTitle: "喵护祭祀",
    visibleAftercareSections: [
      {
        key: "memorial",
        title: "宠物祭祀",
        subtitle: "纪念 · 寄语 · 留存",
        desc: "适合完成善后后的长期纪念，保留寄语、纪念物、云端相册和定期追思记录。",
        points: ["纪念仪式", "云端寄语", "纪念留存"]
      }
    ],
    visibleAftercareStores: [
      {
        id: "beibei-memory",
        category: "memorial",
        name: "XX市XX宠物殡服务馆",
        desc: "纪念仪式、云端寄语、纪念留存可选",
        distance: "XX.XXkm",
        priceText: "¥XXX起",
        image: "/assets/profile/profile-hero-cat.jpg",
        rating: [1, 2, 3, 4, 5]
      }
    ]
  },
  onLoad() {
    this.syncNavLayout();
  },
  onShow() {
    wx.setStorageSync("catCareTabContext", "customer");
    this.syncNavLayout();
    this.setData({
      aftercareLocationText: getLocationDisplay(DEFAULT_AFTERCARE_LOCATION)
    });
    syncCustomTabBar(this, 2);
  },
  syncNavLayout() {
    const menuButton = wx.getMenuButtonBoundingClientRect ? wx.getMenuButtonBoundingClientRect() : null;
    if (!menuButton || !menuButton.top || !menuButton.height) {
      return;
    }

    this.setData({
      navTop: menuButton.top,
      navHeight: menuButton.height,
      navTotalHeight: menuButton.bottom + 12,
      aftercareContentTop: menuButton.bottom + 28
    });
  },
  chooseAftercareLocation() {
    wx.chooseLocation({
      success: (res) => {
        const location = setSelectedLocation(res);
        this.setData({
          aftercareLocationText: location.displayName
        });
      },
      fail: (error) => {
        if (error && /cancel/i.test(error.errMsg || "")) {
          return;
        }
        wx.showToast({
          title: "暂未选择位置",
          icon: "none"
        });
      }
    });
  },
  enterAftercareStore(event) {
    const { id } = event.currentTarget.dataset;
    const store = this.data.visibleAftercareStores.find((item) => item.id === id);
    wx.showToast({
      title: store ? `${store.name}已预留` : "门店主页已预留",
      icon: "none"
    });
  }
});
