const { getSitterWorkbenchOrderDetail } = require("../../../services/view-models");
const { ensureActiveSitterAccess } = require("../../../utils/role-guard");

Page({
  data: {
    detail: null,
    accessDenied: false,
    started: false,
    checks: [
      { label: "到达后确认环境与猫咪状态", done: true },
      { label: "按要求完成投喂与补水", done: false },
      { label: "陪伴互动并整理现场", done: false }
    ]
  },
  onLoad(query) {
    if (!ensureActiveSitterAccess()) {
      this.setData({
        accessDenied: true
      });
      return;
    }

    this.setData({
      detail: getSitterWorkbenchOrderDetail(query.id)
    });
  },
  goOnboarding() {
    wx.redirectTo({
      url: "/packages/sitter/onboarding/index"
    });
  },
  startService() {
    this.setData({
      started: true,
      checks: [
        { label: "到达后确认环境与猫咪状态", done: true },
        { label: "按要求完成投喂与补水", done: true },
        { label: "陪伴互动并整理现场", done: false }
      ]
    });
  },
  uploadProof() {
    wx.navigateTo({
      url: `/packages/sitter/proof/index?id=${this.data.detail.id}`
    });
  }
});
