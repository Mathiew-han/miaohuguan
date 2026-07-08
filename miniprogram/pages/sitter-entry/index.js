const { getSession, setSession, getUserRole, setUserRole } = require("../../services/session");
const { getSitterDeposit, paySitterDeposit } = require("../../services/sitter-deposit");
const { submitSitterOnboarding } = require("../../services/business-api");

const DEFAULT_NAV = {
  navTop: 48,
  navHeight: 32,
  navTotalHeight: 80
};

const READY_STATE = {
  label: "待提交",
  title: "入驻喵护官",
  desc: "填写个人信息、选择头像并上传展示照片后，可托管押金开通接单侧。",
  actionText: "入驻喵护官",
  toneClass: "sitter-entry-state--ready",
  approved: false
};

function safeSession() {
  try {
    return getSession() || {
      loggedIn: false,
      role: "customer"
    };
  } catch (error) {
    return {
      loggedIn: false,
      role: "customer"
    };
  }
}

function safeRole() {
  try {
    return getUserRole() || "customer";
  } catch (error) {
    return "customer";
  }
}

function safeDeposit() {
  try {
    return getSitterDeposit();
  } catch (error) {
    return {
      amount: 99,
      amountText: "¥99",
      status: "unpaid",
      statusText: "未托管"
    };
  }
}

function getRoleState(role) {
  const deposit = safeDeposit();
  if (role === "sitter_active" && deposit.status === "paid") {
    return {
      label: "已通过",
      title: "你已获得喵护官角色",
      desc: deposit.amountText + " 押金" + deposit.statusText + "，可以进入接单页查看可接订单和服务中订单。",
      actionText: "进入接单",
      toneClass: "sitter-entry-state--approved",
      approved: true
    };
  }

  return READY_STATE;
}

function setAppRole(role) {
  try {
    const app = getApp();
    if (app && app.setRole) {
      app.setRole(role);
    }
    if (app && app.setLoggedIn) {
      app.setLoggedIn(true);
    }
  } catch (error) {
    // App role sync is best-effort.
  }
}

Page({
  data: {
    navTop: DEFAULT_NAV.navTop,
    navHeight: DEFAULT_NAV.navHeight,
    navTotalHeight: DEFAULT_NAV.navTotalHeight,
    role: "customer",
    sitterAvatarUrl: "",
    hasSitterAvatarUpload: false,
    sitterDisplayPhotos: [],
    onboardingFormVisible: false,
    agreementChecked: false,
    formReady: false,
    sitterForm: {
      name: "",
      phone: "",
      serviceArea: "",
      serviceAddress: "",
      serviceLatitude: 0,
      serviceLongitude: 0,
      intro: ""
    },
    roleLabel: READY_STATE.label,
    roleTitle: READY_STATE.title,
    roleDesc: READY_STATE.desc,
    roleActionText: READY_STATE.actionText,
    roleToneClass: READY_STATE.toneClass,
    isApprovedSitter: false
  },
  onLoad() {
    this.syncNavLayout();
  },
  onShow() {
    this.refreshRoleState();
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
  refreshRoleState() {
    const session = safeSession();
    const role = safeRole();
    const state = getRoleState(role);
    const avatarUrl = session.sitterAvatarUrl || "";
    const displayPhotos = Array.isArray(session.sitterDisplayPhotos) ? session.sitterDisplayPhotos.slice(0, 5) : [];
    this.setData({
      role,
      sitterAvatarUrl: avatarUrl,
      hasSitterAvatarUpload: Boolean(avatarUrl),
      sitterDisplayPhotos: displayPhotos,
      roleLabel: state.label,
      roleTitle: state.title,
      roleDesc: state.desc,
      roleActionText: state.actionText,
      roleToneClass: state.toneClass,
      isApprovedSitter: Boolean(state.approved)
    });
  },
  navigateBack() {
    const pages = getCurrentPages();
    if (pages.length > 1) {
      wx.navigateBack({ delta: 1 });
      return;
    }
    wx.switchTab({
      url: "/pages/home/index"
    });
  },
  chooseAvatar() {
    wx.chooseImage({
      count: 1,
      sizeType: ["compressed"],
      sourceType: ["album", "camera"],
      success: (res) => {
        const tempFilePath = res.tempFilePaths && res.tempFilePaths[0] ? res.tempFilePaths[0] : "";
        if (!tempFilePath) {
          wx.showToast({
            title: "未选择头像",
            icon: "none"
          });
          return;
        }
        const session = safeSession();
        const nextReady = this.isFormComplete(this.data.sitterForm, true, this.data.sitterDisplayPhotos);
        setSession(Object.assign({}, session, {
          sitterId: session.sitterId || "s1",
          sitterAvatarUrl: tempFilePath
        }));
        this.setData({
          sitterAvatarUrl: tempFilePath,
          hasSitterAvatarUpload: true,
          formReady: nextReady,
          agreementChecked: nextReady ? this.data.agreementChecked : false
        });
        wx.showToast({
          title: "头像已选择",
          icon: "success"
        });
      },
      fail: (error) => {
        if (error && /cancel/i.test(error.errMsg || "")) {
          return;
        }
        wx.showToast({
          title: "头像选择失败",
          icon: "none"
        });
      }
    });
  },
  chooseDisplayPhotos() {
    const currentPhotos = Array.isArray(this.data.sitterDisplayPhotos) ? this.data.sitterDisplayPhotos : [];
    const remainCount = Math.max(0, 5 - currentPhotos.length);
    if (!remainCount) {
      wx.showToast({
        title: "最多上传五张",
        icon: "none"
      });
      return;
    }
    wx.chooseImage({
      count: remainCount,
      sizeType: ["compressed"],
      sourceType: ["album", "camera"],
      success: (res) => {
        const picked = Array.isArray(res.tempFilePaths) ? res.tempFilePaths.filter(Boolean) : [];
        if (!picked.length) {
          wx.showToast({
            title: "未选择展示照片",
            icon: "none"
          });
          return;
        }
        const nextPhotos = currentPhotos.concat(picked).slice(0, 5);
        const session = safeSession();
        const nextReady = this.isFormComplete(this.data.sitterForm, this.data.hasSitterAvatarUpload, nextPhotos);
        setSession(Object.assign({}, session, {
          sitterId: session.sitterId || "s1",
          sitterDisplayPhotos: nextPhotos
        }));
        this.setData({
          sitterDisplayPhotos: nextPhotos,
          formReady: nextReady,
          agreementChecked: nextReady ? this.data.agreementChecked : false
        });
        wx.showToast({
          title: "展示照片已添加",
          icon: "success"
        });
      },
      fail: (error) => {
        if (error && /cancel/i.test(error.errMsg || "")) {
          return;
        }
        wx.showToast({
          title: "展示照片上传失败",
          icon: "none"
        });
      }
    });
  },
  removeDisplayPhoto(event) {
    const index = Number(event.currentTarget.dataset.index);
    const currentPhotos = Array.isArray(this.data.sitterDisplayPhotos) ? this.data.sitterDisplayPhotos : [];
    if (!Number.isInteger(index) || index < 0 || index >= currentPhotos.length) {
      return;
    }
    const nextPhotos = currentPhotos.filter((_, itemIndex) => itemIndex !== index);
    const session = safeSession();
    const nextReady = this.isFormComplete(this.data.sitterForm, this.data.hasSitterAvatarUpload, nextPhotos);
    setSession(Object.assign({}, session, {
      sitterDisplayPhotos: nextPhotos
    }));
    this.setData({
      sitterDisplayPhotos: nextPhotos,
      formReady: nextReady,
      agreementChecked: nextReady ? this.data.agreementChecked : false
    });
  },
  showOnboardingForm() {
    this.setData({
      onboardingFormVisible: true
    });
    this.refreshFormReady();
  },
  closeOnboardingForm() {
    this.setData({
      onboardingFormVisible: false
    });
  },
  stopModalTap() {},
  preventTouchMove() {},
  toggleAgreement() {
    if (!this.data.formReady) {
      wx.showToast({
        title: "请先完整填写资料",
        icon: "none"
      });
      return;
    }
    this.setData({
      agreementChecked: !this.data.agreementChecked
    });
  },
  openSitterAgreement() {
    wx.showModal({
      title: "入住喵护官协议书",
      content: "请确认头像、展示照片、服务区域和个人信息真实有效，并同意平台基于订单履约需要使用相关资料。押金仅用于履约托管，无待执行订单时可申请退回。",
      confirmText: "我知道了",
      showCancel: false
    });
  },
  onFormInput(event) {
    const field = event.currentTarget.dataset.field;
    if (!field) {
      return;
    }
    const nextForm = Object.assign({}, this.data.sitterForm, {
      [field]: event.detail.value
    });
    const nextReady = this.isFormComplete(nextForm, this.data.hasSitterAvatarUpload, this.data.sitterDisplayPhotos);
    this.setData({
      [`sitterForm.${field}`]: event.detail.value,
      formReady: nextReady,
      agreementChecked: nextReady ? this.data.agreementChecked : false
    });
  },
  chooseServiceArea() {
    wx.chooseLocation({
      success: (res) => {
        const name = res.name || res.address || "已选择服务区域";
        const nextForm = Object.assign({}, this.data.sitterForm, {
          serviceArea: name,
          serviceAddress: res.address || name,
          serviceLatitude: Number(res.latitude || 0),
          serviceLongitude: Number(res.longitude || 0)
        });
        const nextReady = this.isFormComplete(nextForm, this.data.hasSitterAvatarUpload, this.data.sitterDisplayPhotos);
        this.setData({
          "sitterForm.serviceArea": nextForm.serviceArea,
          "sitterForm.serviceAddress": nextForm.serviceAddress,
          "sitterForm.serviceLatitude": nextForm.serviceLatitude,
          "sitterForm.serviceLongitude": nextForm.serviceLongitude,
          formReady: nextReady,
          agreementChecked: nextReady ? this.data.agreementChecked : false
        });
      },
      fail: (error) => {
        if (error && /cancel/i.test(error.errMsg || "")) {
          return;
        }
        wx.showToast({
          title: "暂未选择服务区域",
          icon: "none"
        });
      }
    });
  },
  isFormComplete(formOverride, hasAvatarOverride, displayPhotosOverride) {
    const form = formOverride || this.data.sitterForm || {};
    const hasAvatar = typeof hasAvatarOverride === "boolean" ? hasAvatarOverride : this.data.hasSitterAvatarUpload;
    const displayPhotos = Array.isArray(displayPhotosOverride) ? displayPhotosOverride : this.data.sitterDisplayPhotos;
    return Boolean(
      String(form.name || "").trim() &&
      String(form.phone || "").trim() &&
      String(form.serviceArea || "").trim() &&
      String(form.intro || "").trim() &&
      hasAvatar &&
      Array.isArray(displayPhotos) &&
      displayPhotos.length > 0
    );
  },
  refreshFormReady() {
    const nextReady = this.isFormComplete();
    this.setData({
      formReady: nextReady,
      agreementChecked: nextReady ? this.data.agreementChecked : false
    });
  },
  onStateAction() {
    if (this.data.isApprovedSitter) {
      this.openSitterHome();
      return;
    }
    if (!this.data.onboardingFormVisible) {
      this.showOnboardingForm();
      return;
    }
    this.submitDepositAndActivate();
  },
  submitDepositAndActivate() {
    if (!this.data.hasSitterAvatarUpload) {
      wx.showToast({
        title: "请先选择头像",
        icon: "none"
      });
      return;
    }
    if (!this.data.sitterDisplayPhotos.length) {
      wx.showToast({
        title: "请先上传展示照片",
        icon: "none"
      });
      return;
    }
    const form = this.data.sitterForm || {};
    if (!this.isFormComplete()) {
      wx.showToast({
        title: "请完整填写资料",
        icon: "none"
      });
      return;
    }
    if (!this.data.agreementChecked) {
      wx.showToast({
        title: "请先勾选入住协议",
        icon: "none"
      });
      return;
    }
    wx.showModal({
      title: "确认入驻押金",
      content: "需支付 99 元喵护官履约押金。无待执行订单时可在我的-押金中申请退回。",
      confirmText: "支付押金",
      cancelText: "再看看",
      success: (res) => {
        if (!res.confirm) {
          return;
        }
        this.activateSitter();
      }
    });
  },
  async activateSitter() {
    const session = safeSession();
    const form = this.data.sitterForm || {};
    wx.showLoading({
      title: "入驻中",
      mask: true
    });
    try {
      await submitSitterOnboarding({
        name: String(form.name || "").trim(),
        phone: String(form.phone || "").trim(),
        serviceArea: String(form.serviceArea || "").trim(),
        serviceAddress: String(form.serviceAddress || "").trim(),
        serviceLatitude: Number(form.serviceLatitude || 0),
        serviceLongitude: Number(form.serviceLongitude || 0),
        intro: String(form.intro || "").trim(),
        avatarUrl: session.sitterAvatarUrl || this.data.sitterAvatarUrl,
        displayPhotos: Array.isArray(this.data.sitterDisplayPhotos) ? this.data.sitterDisplayPhotos.slice(0, 5) : [],
        agreementAccepted: true,
        depositAmount: 99
      });
      setAppRole("sitter_active");
      wx.hideLoading();
      wx.showToast({
        title: "入驻成功",
        icon: "success"
      });
      this.refreshRoleState();
      setTimeout(() => {
        this.openSitterHome();
      }, 350);
    } catch (error) {
      const deposit = paySitterDeposit();
      setUserRole("sitter_active");
      setSession(Object.assign({}, session, {
        loggedIn: true,
        role: "sitter_active",
        sitterId: session.sitterId || "s1",
        sitterName: String(form.name || "").trim() || session.sitterName,
        sitterPhone: String(form.phone || "").trim() || session.sitterPhone,
        sitterServiceArea: String(form.serviceArea || "").trim() || session.sitterServiceArea,
        sitterServiceAddress: String(form.serviceAddress || "").trim() || session.sitterServiceAddress,
        sitterServiceLatitude: Number(form.serviceLatitude || 0),
        sitterServiceLongitude: Number(form.serviceLongitude || 0),
        sitterIntro: String(form.intro || "").trim() || session.sitterIntro,
        sitterAvatarUrl: session.sitterAvatarUrl || this.data.sitterAvatarUrl,
        sitterDisplayPhotos: Array.isArray(this.data.sitterDisplayPhotos) ? this.data.sitterDisplayPhotos.slice(0, 5) : [],
        sitterDeposit: deposit
      }));
      setAppRole("sitter_active");
      wx.hideLoading();
      wx.showToast({
        title: "后端不可用，已离线入驻",
        icon: "none"
      });
      this.refreshRoleState();
      setTimeout(() => {
        this.openSitterHome();
      }, 350);
    }
  },
  openSitterHome() {
    wx.setStorageSync("catCareTabContext", "sitter");
    wx.switchTab({
      url: "/pages/orders/index"
    });
  }
});
