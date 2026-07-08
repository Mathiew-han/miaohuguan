const { syncCustomTabBar } = require("../../utils/tab-bar");
const { getSession, setSession, getUserRole, setUserRole, clearSession } = require("../../services/session");
const { getWorkbenchViewModel } = require("../../services/view-models");
const { getExecutableOrders } = require("../../services/order-store");
const { getSitterDeposit, paySitterDeposit, refundSitterDeposit } = require("../../services/sitter-deposit");
const { getSitterWithdraw, requestSitterWithdraw, cancelSitterWithdraw } = require("../../services/sitter-wallet");
const { DEFAULT_AFTERCARE_LOCATION, getLocationDisplay, setSelectedLocation } = require("../../services/location-store");

Page({
  data: {
    role: "customer",
    mode: "aftercare",
    activeAftercareTab: "aftercare",
    navTop: 24,
    navHeight: 32,
    navTotalHeight: 88,
    aftercareContentTop: 88,
    decorCatSrc: "/assets/decor/community-perch-cat.png",
    sitterProfileCoverSrc: "/assets/profile/profile-hero-cat.jpg",
    sitterProfile: {
      name: "喵护官",
      initials: "护",
      avatarUrl: "/assets/avatars/sitter-default.png",
      phoneText: "服务账号已开通",
      intro: "上门传膳、服务凭证和客户评价由这里统一管理",
      statusText: "已入驻"
    },
    sitterMineStats: [
      { value: "¥0", label: "可提现" },
      { value: "¥99", label: "押金" },
      { value: "0", label: "历史接单" }
    ],
    sitterProfileBenefits: [
      { label: "可提现", value: "¥0", action: "withdraw" },
      { label: "押金", value: "¥99", action: "deposit" }
    ],
    sitterWalletRows: [
      { label: "可提现金额", value: "¥0", desc: "已完成订单收入" },
      { label: "押金状态", value: "¥99", desc: "服务保证金" },
      { label: "本月营收", value: "¥0", desc: "按完成服务统计" }
    ],
    sitterActions: [
      { key: "withdraw", title: "提现", desc: "提交结算申请", mark: "提", icon: "/assets/icons/profile/favorites-themed.svg" },
      { key: "deposit", title: "押金", desc: "查看保证金状态", mark: "押", icon: "/assets/icons/profile/settings-themed.svg" },
      { key: "history", title: "历史订单", desc: "查看历史接单", mark: "历", icon: "/assets/icons/profile/orders-themed.svg" }
    ],
    sitterSettings: [
      { title: "可提现金额", desc: "已完成订单收入", action: "withdraw" },
      { title: "押金状态", desc: "服务保证金", action: "deposit" },
      { title: "历史接单", desc: "查看已完成和已忽略订单", action: "history" }
    ],
    aftercareLocationText: DEFAULT_AFTERCARE_LOCATION,
    aftercarePageTitle: "喵护善后",
    aftercareTabs: [
      { key: "aftercare", label: "喵护善后" },
      { key: "memorial", label: "喵护祭祀" }
    ],
    aftercareSections: [
      {
        key: "aftercare",
        title: "宠物善后",
        subtitle: "接送 · 告别 · 火化",
        desc: "适合刚离世后的紧急安排，先确认宠物信息、接送时间、火化方式和纪念物交付。",
        points: ["上门接送", "独立告别", "过程凭证"]
      },
      {
        key: "memorial",
        title: "宠物祭祀",
        subtitle: "纪念 · 寄语 · 留存",
        desc: "适合完成善后后的长期纪念，保留寄语、纪念物、云端相册和定期追思记录。",
        points: ["纪念仪式", "云端寄语", "纪念留存"]
      }
    ],
    aftercareStores: [
      {
        id: "tranquil-islet",
        category: "aftercare",
        name: "XX市XX宠物殡服务馆",
        desc: "善终陪伴 · 上门接送、独立告别、火化安排",
        distance: "X.XXkm",
        priceText: "¥XXX起",
        image: "/assets/brand/login-logo.png",
        rating: [1, 2, 3, 4, 5]
      },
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
    ],
    visibleAftercareSections: [],
    visibleAftercareStores: []
  },
  onLoad() {
    this.refreshAftercareContent("aftercare");
    this.syncNavLayout();
  },
  onShow() {
    this.syncNavLayout();
    const role = getUserRole();
    const tabContext = wx.getStorageSync("catCareTabContext");
    const mode = role === "sitter_active" && tabContext === "sitter" ? "sitterMine" : "aftercare";
    const nextData = { role, mode };
    if (mode === "sitterMine") {
      Object.assign(nextData, this.getSitterMineViewModel());
    } else {
      nextData.aftercareLocationText = getLocationDisplay(DEFAULT_AFTERCARE_LOCATION);
    }
    this.setData(nextData);
    if (mode !== "sitterMine") {
      this.refreshAftercareContent("aftercare");
    }
    syncCustomTabBar(this, mode === "sitterMine" ? 2 : 1);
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
  refreshAftercareContent(activeAftercareTab = this.data.activeAftercareTab || "aftercare") {
    this.setData({
      activeAftercareTab,
      visibleAftercareSections: (this.data.aftercareSections || []).filter((item) => item.key === activeAftercareTab),
      visibleAftercareStores: (this.data.aftercareStores || []).filter((item) => item.category === activeAftercareTab)
    });
  },
  onAftercareTabTap(event) {
    const activeAftercareTab = event.currentTarget.dataset.key || "aftercare";
    this.refreshAftercareContent(activeAftercareTab);
  },
  getSitterMineViewModel() {
    const workbench = getWorkbenchViewModel();
    const month = workbench.month || {};
    const deposit = getSitterDeposit();
    const withdraw = getSitterWithdraw();
    const revenueText = month.revenueText || "¥0";
    const serviceCount = month.serviceCount || 0;
    const session = getSession();
    const sitterName = session.sitterName || session.nickname || "喵护官";
    const sitterAvatarUrl = session.sitterAvatarUrl || session.sitterAvatarFileId || "/assets/avatars/sitter-default.png";
    return {
      sitterProfile: {
        name: sitterName,
        initials: sitterName.slice(0, 1) || "护",
        avatarUrl: sitterAvatarUrl,
        phoneText: "服务账号已开通",
        intro: "上门传膳、服务凭证和客户评价由这里统一管理",
        statusText: deposit.status === "paid" ? "已入驻" : "待托管押金"
      },
      sitterMineStats: [
        { value: revenueText, label: "可提现" },
        { value: deposit.amountText, label: "押金" },
        { value: String(serviceCount), label: "历史接单" }
      ],
      sitterProfileBenefits: [
        { label: withdraw.status === "pending" ? "提现审核" : "可提现", value: withdraw.status === "pending" ? withdraw.amountText : revenueText, action: "withdraw" },
        { label: "押金", value: deposit.status === "refunded" ? "已退回" : deposit.amountText, action: "deposit" }
      ],
      sitterWalletRows: [
        { label: withdraw.status === "pending" ? "提现申请" : "可提现金额", value: withdraw.status === "pending" ? withdraw.amountText : revenueText, desc: withdraw.status === "pending" ? "平台审核中，可撤回后重新提交" : "已完成订单收入" },
        { label: "押金状态", value: deposit.amountText, desc: `服务保证金${deposit.statusText}` },
        { label: "本月营收", value: revenueText, desc: "按完成服务统计" }
      ],
      sitterSettings: [
        { title: withdraw.status === "pending" ? "提现审核中" : "申请提现", desc: withdraw.status === "pending" ? `${withdraw.amountText} 提现申请审核中，可点击撤回` : `当前可提现 ${revenueText}，点击提交提现申请`, action: "withdraw" },
        { title: "押金管理", desc: `${deposit.amountText} 押金${deposit.statusText}，无待执行订单时可退`, action: "deposit" },
        { title: "历史接单", desc: `累计 ${serviceCount} 单，查看历史接单记录`, action: "history" }
      ]
    };
  },
  openSitterOnboarding() {
    wx.navigateTo({
      url: "/pages/sitter-entry/index"
    });
  },
  openSitterWorkbench() {
    wx.navigateTo({
      url: "/packages/sitter/order-pool/index?history=1"
    });
  },
  onSitterMineAction(event) {
    const { action } = event.currentTarget.dataset;
    this.handleSitterAction(action);
  },
  onSitterBenefitTap(event) {
    const { action } = event.currentTarget.dataset;
    this.handleSitterAction(action);
  },
  onSitterSettingTap(event) {
    const { action } = event.currentTarget.dataset;
    this.handleSitterAction(action);
  },
  handleSitterAction(action) {
    if (action === "withdraw") {
      this.requestWithdraw();
      return;
    }
    if (action === "deposit") {
      this.openDeposit();
      return;
    }
    if (action === "history") {
      this.openSitterWorkbench();
    }
  },
  openDeposit() {
    const deposit = getSitterDeposit();
    if (deposit.status === "refunded") {
      wx.showModal({
        title: "押金已退回",
        content: `${deposit.amountText} 押金已退回。重新托管后可以继续接单。`,
        confirmText: "重新托管",
        cancelText: "暂不托管",
        success: (res) => {
          if (!res.confirm) {
            return;
          }
          this.payDepositAgain();
        }
      });
      return;
    }

    if (deposit.status !== "paid") {
      wx.showModal({
        title: "押金未托管",
        content: "托管 99 元履约押金后可继续接单；无待执行订单时可申请退回。",
        confirmText: "托管押金",
        cancelText: "取消",
        success: (res) => {
          if (!res.confirm) {
            return;
          }
          this.payDepositAgain();
        }
      });
      return;
    }

    const executableOrders = getExecutableOrders();
    if (executableOrders.length > 0) {
      wx.showModal({
        title: "暂不可退押金",
        content: `当前还有 ${executableOrders.length} 个需要执行的订单。完成服务并提交凭证后，押金才可申请退回。`,
        showCancel: false
      });
      return;
    }

    wx.showModal({
      title: "申请退回押金",
      content: `当前没有需要执行的订单，可申请退回 ${deposit.amountText} 押金。`,
      confirmText: "退回押金",
      cancelText: "取消",
      success: (res) => {
        if (!res.confirm) {
          return;
        }
        const nextDeposit = refundSitterDeposit();
        this.persistDeposit(nextDeposit);
        this.setData(this.getSitterMineViewModel());
        wx.showToast({
          title: "押金已退回",
          icon: "success"
        });
      }
    });
  },
  payDepositAgain() {
    const nextDeposit = paySitterDeposit();
    this.persistDeposit(nextDeposit);
    this.setData(this.getSitterMineViewModel());
    wx.showToast({
      title: "押金已托管",
      icon: "success"
    });
  },
  persistDeposit(deposit) {
    const session = getSession();
    setSession({
      ...session,
      sitterDeposit: deposit
    });
  },
  requestWithdraw() {
    const withdraw = getSitterWithdraw();
    if (withdraw.status === "pending") {
      wx.showModal({
        title: "提现审核中",
        content: `${withdraw.amountText} 提现申请正在审核，预计 1-3 个工作日到账。是否撤回本次申请？`,
        confirmText: "撤回申请",
        cancelText: "继续等待",
        success: (res) => {
          if (!res.confirm) {
            return;
          }
          cancelSitterWithdraw();
          this.setData(this.getSitterMineViewModel());
          wx.showToast({
            title: "已撤回",
            icon: "success"
          });
        }
      });
      return;
    }

    const workbench = getWorkbenchViewModel();
    const revenueText = (workbench.month || {}).revenueText || "¥0";
    const amount = Number(String(revenueText).replace(/[^\d.]/g, ""));
    if (!amount) {
      wx.showModal({
        title: "暂无可提现金额",
        content: "完成服务并提交凭证后，订单收入会进入可提现金额。",
        showCancel: false
      });
      return;
    }

    wx.showModal({
      title: "申请提现",
      content: `将 ${revenueText} 提现到当前微信账户，提交后进入平台审核。`,
      confirmText: "提交提现",
      cancelText: "取消",
      success: (res) => {
        if (!res.confirm) {
          return;
        }
        requestSitterWithdraw(amount);
        this.setData(this.getSitterMineViewModel());
        wx.showToast({
          title: "已提交提现",
          icon: "success"
        });
      }
    });
  },
  logoutSitter() {
    clearSession();
    setUserRole("customer");
    wx.removeStorageSync("catCareTabContext");
    const app = getApp();
    app.setRole("customer");
    app.setLoggedIn(false);
    this.setData({
      role: "customer",
      mode: "aftercare"
    });
    wx.navigateTo({
      url: "/pages/auth/login/index"
    });
  },
  enterAftercareStore(event) {
    const { id } = event.currentTarget.dataset;
    const store = this.data.aftercareStores.find((item) => item.id === id);
    wx.showToast({
      title: store ? `${store.name}已预留` : "门店主页已预留",
      icon: "none"
    });
  }
});

