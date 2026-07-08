const DEFAULT_NAV = {
  navTop: 48,
  navHeight: 32,
  navTotalHeight: 80
};

const DEFAULT_SESSION = {
  loggedIn: false,
  role: "customer"
};

const READY_STATE = {
  label: "待提交",
  title: "上传头像并交 99 元押金",
  desc: "头像会展示给顾客，押金用于服务履约托管；无待执行订单时可申请退回。",
  actionText: "上传头像并交押金"
};

function getSessionService() {
  try {
    return require("../../../services/session");
  } catch (error) {
    return {
      getSession() {
        return DEFAULT_SESSION;
      },
      setSession() {},
      getUserRole() {
        return "customer";
      },
      setUserRole() {}
    };
  }
}

function getAvatarService() {
  try {
    return require("../../../services/avatar-cloud");
  } catch (error) {
    return {
      resolveAvatar(avatarUrl) {
        return avatarUrl || "/assets/avatars/sitter-default.png";
      },
      chooseAndUploadAvatar: null
    };
  }
}

function createReadyRoleState() {
  return Object.assign({}, READY_STATE, {
    tone: "ready"
  });
}

function createRoleViewData(roleState) {
  const state = roleState || createReadyRoleState();
  return {
    roleLabel: state.label || READY_STATE.label,
    roleTitle: state.title || READY_STATE.title,
    roleDesc: state.desc || READY_STATE.desc,
    roleActionText: state.actionText || READY_STATE.actionText,
    roleToneClass: state.tone === "approved" ? "onboarding-state--approved" : state.tone === "pending" ? "onboarding-state--pending" : "onboarding-state--ready"
  };
}

function getDepositService() {
  try {
    return require("../../../services/sitter-deposit");
  } catch (error) {
    return {
      getSitterDeposit() {
        return {
          amount: 99,
          amountText: "¥99",
          status: "unpaid",
          statusText: "未托管"
        };
      },
      paySitterDeposit() {
        return {
          amount: 99,
          amountText: "¥99",
          status: "paid",
          statusText: "已托管",
          paidAt: new Date().toISOString()
        };
      }
    };
  }
}

function readSession() {
  const { getSession } = getSessionService();
  try {
    return getSession() || DEFAULT_SESSION;
  } catch (error) {
    return DEFAULT_SESSION;
  }
}

function writeSession(session) {
  const { setSession } = getSessionService();
  try {
    setSession(session);
  } catch (error) {
    // Keep first render stable even if storage is unavailable.
  }
}

function readRole() {
  const { getUserRole } = getSessionService();
  try {
    return getUserRole() || "customer";
  } catch (error) {
    return "customer";
  }
}

function writeRole(role) {
  const { setUserRole } = getSessionService();
  try {
    setUserRole(role);
  } catch (error) {
    // Role storage is best-effort in the fallback path.
  }
}

function safeResolveAvatar(avatarUrl, type) {
  const { resolveAvatar } = getAvatarService();
  try {
    return resolveAvatar(avatarUrl || "", type);
  } catch (error) {
    return avatarUrl || "/assets/avatars/sitter-default.png";
  }
}

function readApp() {
  try {
    return getApp();
  } catch (error) {
    return null;
  }
}

function readDeposit() {
  const { getSitterDeposit } = getDepositService();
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

Page({
  data: {
    pageLoaded: true,
    role: "customer",
    sitterAvatarUrl: "",
    hasSitterAvatarUpload: false,
    avatarUploadText: "上传",
    decorSrc: "/assets/decor/sitter-onboarding-cat.png",
    navTop: DEFAULT_NAV.navTop,
    navHeight: DEFAULT_NAV.navHeight,
    navTotalHeight: DEFAULT_NAV.navTotalHeight,
    roleState: createReadyRoleState(),
    roleLabel: READY_STATE.label,
    roleTitle: READY_STATE.title,
    roleDesc: READY_STATE.desc,
    roleActionText: READY_STATE.actionText,
    roleToneClass: "onboarding-state--ready",
    highlightMetrics: [
      { value: "3km", label: "建议服务半径" },
      { value: "¥99", label: "入驻押金" },
      { value: "可退", label: "空闲可退" }
    ],
    serviceTags: ["上门传膳", "宠物定制", "视频凭证", "订单池接单"],
    requirementSteps: [
      { index: "01", title: "上传头像", desc: "头像会展示给顾客，用于建立服务可信度" },
      { index: "02", title: "托管押金", desc: "支付 99 元服务履约押金，空闲状态可退" },
      { index: "03", title: "开放接单", desc: "完成后开放接单、提现和客户评价" }
    ]
  },
  onLoad() {
    wx.redirectTo({
      url: "/pages/sitter-entry/index",
      fail: () => {
        this.syncNavLayout();
      }
    });
  },
  onShow() {
    try {
      const session = readSession();
      const role = readRole();
      const rawSitterAvatarUrl = session.sitterAvatarUrl || "";
      const roleState = this.resolveRoleState(role);
      const roleViewData = createRoleViewData(roleState);
      this.setData({
        role,
        sitterAvatarUrl: safeResolveAvatar(rawSitterAvatarUrl, "sitter"),
        hasSitterAvatarUpload: Boolean(rawSitterAvatarUrl),
        avatarUploadText: rawSitterAvatarUrl ? "已上传" : "上传",
        roleState,
        roleLabel: roleViewData.roleLabel,
        roleTitle: roleViewData.roleTitle,
        roleDesc: roleViewData.roleDesc,
        roleActionText: roleViewData.roleActionText,
        roleToneClass: roleViewData.roleToneClass
      });
    } catch (error) {
      const roleViewData = createRoleViewData(createReadyRoleState());
      this.setData({
        role: "customer",
        sitterAvatarUrl: "/assets/avatars/sitter-default.png",
        hasSitterAvatarUpload: false,
        avatarUploadText: "上传",
        roleState: createReadyRoleState(),
        roleLabel: roleViewData.roleLabel,
        roleTitle: roleViewData.roleTitle,
        roleDesc: roleViewData.roleDesc,
        roleActionText: roleViewData.roleActionText,
        roleToneClass: roleViewData.roleToneClass
      });
    }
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
    const pages = getCurrentPages();
    if (pages.length > 1) {
      wx.navigateBack({ delta: 1 });
      return;
    }
    wx.switchTab({
      url: "/pages/home/index"
    });
  },
  resolveRoleState(role) {
    const deposit = readDeposit();
    if (role === "sitter_active") {
      return {
        label: "已通过",
        title: "你已获得喵护官角色",
        desc: `${deposit.amountText} 押金${deposit.statusText}，可以进入接单页查看可接订单和服务中订单。`,
        actionText: "进入接单",
        tone: "approved"
      };
    }

    if (role === "sitter_pending") {
      return {
        label: "审核中",
        title: "资料正在审核",
        desc: "审核中账号可以查看资料进度，审核通过后会开放完整工作台。",
        actionText: "查看工作台预览",
        tone: "pending"
      };
    }

    return createReadyRoleState();
  },
  onStateAction() {
    if (this.data.role === "sitter_active") {
      this.openSitterHome();
      return;
    }
    if (this.data.role === "sitter_pending") {
      this.submitWithDeposit();
      return;
    }
    this.submitWithDeposit();
  },
  submitWithDeposit() {
    if (!this.data.hasSitterAvatarUpload) {
      this.uploadSitterAvatar().then((uploaded) => {
        if (!uploaded) {
          return;
        }
        this.confirmDepositPayment();
      });
      return;
    }

    this.confirmDepositPayment();
  },
  confirmDepositPayment() {
    wx.showModal({
      title: "确认入驻押金",
      content: "需支付 99 元喵护官履约押金。无待执行订单时可在我的-押金中申请退回。",
      confirmText: "支付押金",
      cancelText: "再看看",
      success: (res) => {
        if (!res.confirm) {
          return;
        }
        this.activateSitterWithDeposit();
      }
    });
  },
  activateSitterWithDeposit() {
    const session = readSession();
    const app = readApp();
    const { paySitterDeposit } = getDepositService();
    const deposit = paySitterDeposit();
    writeRole("sitter_active");
    writeSession(Object.assign({}, session, {
      loggedIn: true,
      role: "sitter_active",
      sitterId: session.sitterId || "s1",
      sitterDeposit: deposit
    }));
    if (app && app.setRole) {
      app.setRole("sitter_active");
    }
    if (app && app.setLoggedIn) {
      app.setLoggedIn(true);
    }
    const roleState = this.resolveRoleState("sitter_active");
    const roleViewData = createRoleViewData(roleState);
    this.setData({
      role: "sitter_active",
      roleState,
      roleLabel: roleViewData.roleLabel,
      roleTitle: roleViewData.roleTitle,
      roleDesc: roleViewData.roleDesc,
      roleActionText: roleViewData.roleActionText,
      roleToneClass: roleViewData.roleToneClass
    });
    wx.showToast({
      title: "入驻成功",
      icon: "success"
    });
    setTimeout(() => {
      this.openSitterHome();
    }, 350);
  },
  approveDemo() {
    this.submitWithDeposit();
  },
  openWorkbench() {
    wx.navigateTo({
      url: "/packages/sitter/workbench/index"
    });
  },
  openSitterHome() {
    wx.switchTab({
      url: "/pages/orders/index"
    });
  },
  uploadSitterAvatar() {
    const session = readSession();
    const sitterId = session.sitterId || "s1";
    const { chooseAndUploadAvatar } = getAvatarService();
    if (!chooseAndUploadAvatar) {
      wx.showToast({
        title: "头像服务未就绪",
        icon: "none"
      });
      return Promise.resolve(false);
    }

    wx.showLoading({ title: "上传中", mask: true });
    return chooseAndUploadAvatar("sitter", sitterId)
      .then((profile) => {
        const safeProfile = profile || {};
        const avatarUrl = safeResolveAvatar(safeProfile.avatarUrl || "", "sitter");
        writeSession(Object.assign({}, session, {
          sitterId,
          sitterAvatarUrl: safeProfile.avatarUrl || ""
        }));
        this.setData({
          sitterAvatarUrl: avatarUrl,
          hasSitterAvatarUpload: Boolean(safeProfile.avatarUrl),
          avatarUploadText: safeProfile.avatarUrl ? "已上传" : "上传"
        });
        wx.hideLoading();
        wx.showToast({
          title: "头像已更新",
          icon: "success"
        });
        return true;
      })
      .catch(() => {
        wx.hideLoading();
        wx.showToast({
          title: "上传失败",
          icon: "none"
        });
        return false;
      });
  }
});

