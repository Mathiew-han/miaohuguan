const { orders: seedOrders } = require("./mock-data");

const ORDER_STORAGE_KEY = "catCareOrders";

function clone(data) {
  return JSON.parse(JSON.stringify(data));
}

function pad(value) {
  return String(value).padStart(2, "0");
}

function formatDateTime(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function readOrders() {
  const stored = wx.getStorageSync(ORDER_STORAGE_KEY);
  if (Array.isArray(stored)) {
    return stored;
  }

  const initialOrders = clone(seedOrders);
  wx.setStorageSync(ORDER_STORAGE_KEY, initialOrders);
  return initialOrders;
}

function saveOrders(orders) {
  wx.setStorageSync(ORDER_STORAGE_KEY, orders);
}

function getNextOrderId(orders) {
  const currentMax = orders.reduce((max, item) => {
    const matched = String(item.id || "").match(/^o(\d+)$/);
    if (!matched) {
      return max;
    }
    return Math.max(max, Number(matched[1]));
  }, 1000);

  return `o${currentMax + 1}`;
}

function updateOrder(id, updater) {
  const orders = readOrders();
  const index = orders.findIndex((item) => item.id === id);

  if (index < 0) {
    return null;
  }

  const current = clone(orders[index]);
  const next = typeof updater === "function"
    ? updater(current)
    : { ...current, ...updater };

  orders[index] = next;
  saveOrders(orders);
  return clone(next);
}

function getOrders() {
  return clone(readOrders());
}

function getOrderById(id) {
  const order = readOrders().find((item) => item.id === id);
  return order ? clone(order) : null;
}

function createPendingPaymentOrder(payload) {
  const orders = readOrders();
  const nowText = formatDateTime(new Date());
  const order = {
    id: getNextOrderId(orders),
    status: "待支付",
    statusCode: "PENDING_PAYMENT",
    serviceName: payload.serviceName || "上门喂猫",
    sitterId: payload.sitterId || "",
    sitterName: payload.sitterName || "",
    schedule: payload.schedule || "",
    addressSummary: payload.addressSummary || "",
    amount: Number(payload.amount || 0),
    createdAt: nowText,
    updatedAt: nowText,
    pets: Array.isArray(payload.petNames) ? payload.petNames : [],
    notes: payload.notes || "",
    priceBreakdown: Array.isArray(payload.priceBreakdown) ? payload.priceBreakdown : [],
    proof: null
  };

  orders.unshift(order);
  saveOrders(orders);
  return clone(order);
}

function markOrderPaid(id) {
  return updateOrder(id, (order) => ({
    ...order,
    status: "待接单",
    statusCode: "PENDING_SITTER_ACCEPT",
    updatedAt: formatDateTime(new Date())
  }));
}

function markOrderAccepted(id) {
  return updateOrder(id, (order) => ({
    ...order,
    status: "待服务",
    statusCode: "ACCEPTED",
    updatedAt: formatDateTime(new Date())
  }));
}

function completeOrderWithProof(id, proof) {
  return updateOrder(id, (order) => ({
    ...order,
    status: "待评价",
    statusCode: "COMPLETED",
    updatedAt: formatDateTime(new Date()),
    proof
  }));
}

module.exports = {
  getOrders,
  getOrderById,
  createPendingPaymentOrder,
  markOrderPaid,
  markOrderAccepted,
  completeOrderWithProof
};
