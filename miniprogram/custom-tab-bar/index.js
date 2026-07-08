const { getUserRole } = require("../services/session");

const TAB_CONTEXT_KEY = "catCareTabContext";

const CUSTOMER_TABS = [
  {
    text: "首页",
    pagePath: "/pages/home/index",
    iconPath: "/custom-tab-bar/icons/home.png",
    selectedIconPath: "/custom-tab-bar/icons/home-active.png"
  },
  {
    text: "喵护善后",
    pagePath: "/pages/community/index",
    iconPath: "/custom-tab-bar/icons/community.png",
    selectedIconPath: "/custom-tab-bar/icons/community-active.png"
  },
  {
    text: "喵护祭祀",
    pagePath: "/pages/memorial/index",
    iconPath: "/custom-tab-bar/icons/community.png",
    selectedIconPath: "/custom-tab-bar/icons/community-active.png"
  },
  {
    text: "铲屎官",
    pagePath: "/pages/profile/index",
    iconPath: "/custom-tab-bar/icons/profile.png",
    selectedIconPath: "/custom-tab-bar/icons/profile-active.png"
  }
];

const SITTER_TABS = [
  {
    text: "接单",
    pagePath: "/pages/orders/index",
    iconPath: "/custom-tab-bar/icons/home.png",
    selectedIconPath: "/custom-tab-bar/icons/home-active.png"
  },
  {
    text: "客户评价",
    pagePath: "/pages/profile/index",
    iconPath: "/custom-tab-bar/icons/profile.png",
    selectedIconPath: "/custom-tab-bar/icons/profile-active.png"
  },
  {
    text: "我的",
    pagePath: "/pages/community/index",
    iconPath: "/custom-tab-bar/icons/community.png",
    selectedIconPath: "/custom-tab-bar/icons/community-active.png"
  }
];

function getRoleTabs(route) {
  const isSitterRoute = SITTER_TABS.some((item) => item.pagePath === route);
  const tabContext = wx.getStorageSync(TAB_CONTEXT_KEY);
  const shouldUseSitterTabs = getUserRole() === "sitter_active" && isSitterRoute && tabContext === "sitter";
  return shouldUseSitterTabs ? SITTER_TABS : CUSTOMER_TABS;
}

Component({
  data: {
    selected: 0,
    list: CUSTOMER_TABS
  },
  lifetimes: {
    attached() {
      this.syncByRoute();
    }
  },
  pageLifetimes: {
    show() {
      this.syncByRoute();
    }
  },
  methods: {
    syncByRoute(fallbackSelected) {
      const pages = getCurrentPages();
      const current = pages[pages.length - 1];
      if (!current || !current.route) {
        return;
      }
      const route = `/${current.route}`;
      const list = getRoleTabs(route);
      const selected = list.findIndex((item) => item.pagePath === route);
      const nextSelected = selected >= 0 ? selected : Number(fallbackSelected);
      const normalizedSelected = Number.isInteger(nextSelected) ? nextSelected : this.data.selected;
      if (selected >= 0 || list !== this.data.list || normalizedSelected !== this.data.selected) {
        this.setData({
          list,
          selected: normalizedSelected
        });
      }
    },
    onSwitchTab(event) {
      const { path, index } = event.currentTarget.dataset;
      const pages = getCurrentPages();
      const current = pages[pages.length - 1];
      const currentPath = current && current.route ? `/${current.route}` : "";
      if (index === this.data.selected && currentPath === path) {
        return;
      }
      wx.setStorageSync(TAB_CONTEXT_KEY, this.data.list === SITTER_TABS ? "sitter" : "customer");
      wx.switchTab({
        url: path
      });
    }
  }
});
