const { getOrdersViewModel, getWorkbenchViewModel } = require("../../services/view-models");
const { getUserRole } = require("../../services/session");
const { listOrders, getSitterWorkbench } = require("../../services/orders-api");
const { syncCustomTabBar } = require("../../utils/tab-bar");

const DEFAULT_NAV = {
  navTop: 48,
  navHeight: 32,
  navTotalHeight: 80
};

Page({
  data: {
    role: "customer",
    isSitterMode: false,
    pageTitle: "我的订单",
    summaryEyebrow: "服务进度",
    summaryTitle: "照护订单",
    summaryMetricClass: "",
    navTop: DEFAULT_NAV.navTop,
    navHeight: DEFAULT_NAV.navHeight,
    navTotalHeight: DEFAULT_NAV.navTotalHeight,
    activeTab: "all",
    activeSitterTab: "pool",
    tabs: [
      { key: "all", label: "全部订单" },
      { key: "pendingPayment", label: "待支付" },
      { key: "pendingAccept", label: "待接单" },
      { key: "service", label: "待服务" },
      { key: "review", label: "待评价" },
      { key: "refund", label: "待退款" }
    ],
    sitterTabs: [
      { key: "pool", label: "可接订单" },
      { key: "serving", label: "服务中" }
    ],
    orders: [],
    sitterOrders: [],
    orderStats: [
      { value: "0", label: "当前订单" },
      { value: "0", label: "待处理" },
      { value: "0", label: "待服务" }
    ],
    sitterOrderStats: [
      { value: "0", label: "可接订单" },
      { value: "0", label: "服务中" }
    ]
  },
  onLoad() {
    this.syncNavLayout();
  },
  onShow() {
    let role = "customer";
    try {
      role = getUserRole();
    } catch (error) {
      role = "customer";
    }
    const tabContext = wx.getStorageSync("catCareTabContext");
    const isSitterMode = role === "sitter_active" && tabContext === "sitter";
    this.setData({
      role,
      isSitterMode,
      pageTitle: isSitterMode ? "接单" : "我的订单",
      summaryEyebrow: isSitterMode ? "接单中心" : "服务进度",
      summaryTitle: isSitterMode ? "接单" : "照护订单",
      summaryMetricClass: isSitterMode ? "orders-summary__metrics--sitter" : ""
    });
    this.refresh();
    syncCustomTabBar(this, isSitterMode ? 0 : 3);
  },
  syncNavLayout() {
    if (!wx.getMenuButtonBoundingClientRect) {
      this.setData(DEFAULT_NAV);
      return;
    }

    try {
      const menuButton = wx.getMenuButtonBoundingClientRect();
      if (!menuButton || !menuButton.top || !menuButton.height) {
        this.setData(DEFAULT_NAV);
        return;
      }
      this.setData({
        navTop: menuButton.top,
        navHeight: menuButton.height,
        navTotalHeight: menuButton.bottom || menuButton.top + menuButton.height
      });
    } catch (error) {
      this.setData(DEFAULT_NAV);
    }
  },
  navigateBack() {
    wx.switchTab({
      url: "/pages/home/index"
    });
  },
  async refresh() {
    if (this.data.isSitterMode) {
      this.refreshSitterOrders();
      return;
    }

    try {
      const data = await listOrders(this.data.activeTab, "customer");
      const allData = this.data.activeTab === "all" ? data : await listOrders("all", "customer");
      const orders = data.items;
      const allOrders = allData.items;
      const pendingCount = allOrders.filter((item) => item.status === "待支付" || item.status === "待接单").length;
      const serviceCount = allOrders.filter((item) => item.status === "待服务").length;
      this.setData({
        orders,
        orderStats: [
          { value: String(allOrders.length), label: "全部订单" },
          { value: String(pendingCount), label: "待处理" },
          { value: String(serviceCount), label: "待服务" }
        ]
      });
    } catch (error) {
      const orders = getOrdersViewModel(this.data.activeTab);
      const allOrders = getOrdersViewModel("all");
      const pendingCount = allOrders.filter((item) => item.status === "待支付" || item.status === "待接单").length;
      const serviceCount = allOrders.filter((item) => item.status === "待服务").length;
      this.setData({
        orders,
        orderStats: [
          { value: String(allOrders.length), label: "全部订单" },
          { value: String(pendingCount), label: "待处理" },
          { value: String(serviceCount), label: "待服务" }
        ]
      });
    }
  },
  async refreshSitterOrders() {
    try {
      const data = await getSitterWorkbench();
      const poolOrders = data.poolOrders || [];
      const servingOrders = data.servingOrders || [];
      const sitterOrders = this.data.activeSitterTab === "serving" ? servingOrders : poolOrders;
      this.setData({
        sitterOrders,
        sitterOrderStats: [
          { value: String(poolOrders.length), label: "可接订单" },
          { value: String(servingOrders.length), label: "服务中" }
        ]
      });
    } catch (error) {
      const data = getWorkbenchViewModel();
      const poolOrders = data.poolOrders || [];
      const servingOrders = data.servingOrders || [];
      const sitterOrders = this.data.activeSitterTab === "serving" ? servingOrders : poolOrders;
      this.setData({
        sitterOrders,
        sitterOrderStats: [
          { value: String(poolOrders.length), label: "可接订单" },
          { value: String(servingOrders.length), label: "服务中" }
        ]
      });
    }
  },
  onTabTap(event) {
    this.setData({
      activeTab: event.currentTarget.dataset.key
    });
    this.refresh();
  },
  onSitterTabTap(event) {
    this.setData({
      activeSitterTab: event.currentTarget.dataset.key
    });
    this.refreshSitterOrders();
  },
  openDetail(event) {
    const { id } = event.currentTarget.dataset;
    wx.navigateTo({
      url: `/packages/customer/order-detail/index?id=${id}`
    });
  },
  openSitterDetail(event) {
    const { id, mode } = event.currentTarget.dataset;
    wx.navigateTo({
      url: `/packages/sitter/order-detail/index?id=${id}&mode=${mode || "pool"}`
    });
  },
  onSitterPrimaryTap(event) {
    const { id, mode } = event.currentTarget.dataset;
    if (mode === "serving") {
      wx.navigateTo({
        url: `/packages/sitter/service/index?id=${id}`
      });
      return;
    }

    wx.navigateTo({
      url: `/packages/sitter/order-detail/index?id=${id}&mode=pool`
    });
  },
  onPrimaryTap(event) {
    const { status, id } = event.currentTarget.dataset;
    if (status === "待支付") {
      wx.navigateTo({
        url: `/packages/customer/payment-success/index?fromOrder=${id}`
      });
      return;
    }
    if (status === "待评价") {
      wx.navigateTo({
        url: `/packages/customer/order-detail/index?id=${id}`
      });
      return;
    }
    wx.showToast({
      title: "已收到操作",
      icon: "none"
    });
  },
  onGoHome() {
    wx.switchTab({
      url: "/pages/home/index"
    });
  },
  onGoWorkbench() {
    wx.navigateTo({
      url: "/packages/sitter/workbench/index"
    });
  }
});
