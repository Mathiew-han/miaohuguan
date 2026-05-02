const { getUserRole } = require("../../../services/session");

function redirectToOnboarding() {
  wx.redirectTo({
    url: "/packages/sitter/onboarding/index",
    fail() {
      wx.navigateTo({
        url: "/packages/sitter/onboarding/index"
      });
    }
  });
}

function ensureActiveSitterAccess() {
  const role = getUserRole();

  if (role === "sitter_active") {
    return true;
  }

  wx.showToast({
    title: role === "sitter_pending" ? "审核通过后可进入" : "请先完成宠托师入驻",
    icon: "none"
  });

  setTimeout(() => {
    redirectToOnboarding();
  }, 150);

  return false;
}

module.exports = {
  ensureActiveSitterAccess
};
