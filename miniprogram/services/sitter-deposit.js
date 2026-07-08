const SITTER_DEPOSIT_KEY = "catCareSitterDeposit";
const DEPOSIT_AMOUNT = 99;

function formatMoney(value) {
  return `¥${Number(value || 0).toFixed(0)}`;
}

function normalizeDeposit(value) {
  const deposit = value && typeof value === "object" ? value : {};
  const status = deposit.status || "unpaid";
  const amount = Number(deposit.amount || DEPOSIT_AMOUNT);
  const statusTextMap = {
    unpaid: "未托管",
    paid: "已托管",
    refunded: "已退回"
  };

  return {
    amount,
    amountText: formatMoney(amount),
    status,
    statusText: statusTextMap[status] || "未托管",
    paidAt: deposit.paidAt || "",
    refundedAt: deposit.refundedAt || ""
  };
}

function getSitterDeposit() {
  return normalizeDeposit(wx.getStorageSync(SITTER_DEPOSIT_KEY));
}

function paySitterDeposit() {
  const deposit = normalizeDeposit({
    amount: DEPOSIT_AMOUNT,
    status: "paid",
    paidAt: new Date().toISOString(),
    refundedAt: ""
  });
  wx.setStorageSync(SITTER_DEPOSIT_KEY, deposit);
  return deposit;
}

function refundSitterDeposit() {
  const current = getSitterDeposit();
  const deposit = normalizeDeposit(Object.assign({}, current, {
    status: "refunded",
    refundedAt: new Date().toISOString()
  }));
  wx.setStorageSync(SITTER_DEPOSIT_KEY, deposit);
  return deposit;
}

module.exports = {
  DEPOSIT_AMOUNT,
  getSitterDeposit,
  paySitterDeposit,
  refundSitterDeposit
};
