const SITTER_WITHDRAW_KEY = "catCareSitterWithdraw";

function formatMoney(value) {
  return `¥${Number(value || 0).toFixed(0)}`;
}

function normalizeWithdraw(value) {
  const withdraw = value && typeof value === "object" ? value : {};
  const status = withdraw.status || "none";
  const amount = Number(withdraw.amount || 0);
  const statusTextMap = {
    none: "未申请",
    pending: "审核中",
    paid: "已到账",
    cancelled: "已撤回"
  };

  return {
    amount,
    amountText: formatMoney(amount),
    status,
    statusText: statusTextMap[status] || "未申请",
    requestedAt: withdraw.requestedAt || "",
    finishedAt: withdraw.finishedAt || ""
  };
}

function getSitterWithdraw() {
  return normalizeWithdraw(wx.getStorageSync(SITTER_WITHDRAW_KEY));
}

function requestSitterWithdraw(amount) {
  const withdraw = normalizeWithdraw({
    status: "pending",
    amount,
    requestedAt: new Date().toISOString(),
    finishedAt: ""
  });
  wx.setStorageSync(SITTER_WITHDRAW_KEY, withdraw);
  return withdraw;
}

function cancelSitterWithdraw() {
  const current = getSitterWithdraw();
  const withdraw = normalizeWithdraw({
    status: "cancelled",
    amount: current.amount,
    requestedAt: current.requestedAt,
    finishedAt: new Date().toISOString()
  });
  wx.setStorageSync(SITTER_WITHDRAW_KEY, withdraw);
  return withdraw;
}

module.exports = {
  formatMoney,
  getSitterWithdraw,
  requestSitterWithdraw,
  cancelSitterWithdraw
};
