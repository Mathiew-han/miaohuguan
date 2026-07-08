const { requestWithAuth } = require("./api-client");
const { formatMoney, formatDistance, formatRating, maskName } = require("./formatters");
const { sitters, pets: mockPets } = require("./mock-data");

const SERVICE_NAME = "上门传膳";
const LEGACY_SERVICE_NAME = "上门喂猫";

const TAB_STATUS_MAP = {
  all: null,
  pendingPayment: "待支付",
  pendingAccept: "待接单",
  service: "待服务",
  review: "待评价",
  refund: "退款中"
};

function normalizeServiceName(value) {
  return value === SERVICE_NAME || value === LEGACY_SERVICE_NAME || !value ? SERVICE_NAME : value;
}

function normalizeProof(proof) {
  if (!proof) {
    return null;
  }
  return {
    ...proof,
    videoPath: proof.videoPath || proof.videoUrl || "",
    note: proof.note || proof.diaryText || ""
  };
}

function buildPetCardFromSnapshot(pet) {
  const name = pet && pet.name ? pet.name : "";
  return {
    id: (pet && pet.id) || name,
    name,
    initials: name.slice(0, 1) || "猫",
    type: (pet && (pet.type || pet.breed)) || "猫咪",
    breed: (pet && pet.breed) || "",
    age: (pet && pet.age) || "",
    gender: (pet && pet.gender) || "",
    personality: (pet && pet.personality) || "暂无特殊照护说明"
  };
}

function buildFallbackPetCards(names) {
  return (Array.isArray(names) ? names : []).map((name) => {
    const matched = mockPets.find((item) => item.name === name) || {};
    return buildPetCardFromSnapshot({
      ...matched,
      name
    });
  });
}

function findSitter(order) {
  return sitters.find((item) => item.id === order.sitterId) || {
    id: order.sitterId || "",
    name: order.sitterName || "待分配喵护官",
    initials: (order.sitterName || "喵").slice(0, 1),
    rating: 0,
    distanceKm: 0,
    serviceCount: 0,
    praiseCount: 0,
    intro: "",
    summary: "",
    tags: []
  };
}

function buildSitterCard(order) {
  const sitter = findSitter(order);
  const tags = Array.isArray(sitter.tags) ? sitter.tags : [];
  return {
    id: sitter.id || order.sitterId || "",
    name: order.sitterName || sitter.name || "待分配喵护官",
    initials: sitter.initials || String(order.sitterName || sitter.name || "喵").slice(0, 1),
    avatarUrl: sitter.avatarUrl || "",
    verified: Boolean(sitter.verified),
    rating: Number(sitter.rating || 0),
    distanceText: formatDistance(Number(sitter.distanceKm || 0)),
    ratingText: formatRating(Number(sitter.rating || 0)),
    serviceCountText: `${sitter.serviceCount || 0} 次服务`,
    praiseCountText: `${sitter.praiseCount || 0} 条好评`,
    intro: sitter.intro || "",
    summary: sitter.summary || "",
    longitude: Number(sitter.longitude || 121.5564),
    latitude: Number(sitter.latitude || 31.2218),
    locationName: sitter.locationName || "",
    primaryTag: tags[0] || "",
    tags
  };
}

function getOrderAction(status) {
  if (status === "待支付") {
    return { primary: "立即支付", secondary: "查看详情" };
  }
  if (status === "待接单") {
    return { primary: "提醒查看", secondary: "取消订单" };
  }
  if (status === "待服务") {
    return { primary: "联系平台", secondary: "查看详情" };
  }
  if (status === "服务中") {
    return { primary: "查看进度", secondary: "联系平台" };
  }
  if (status === "待评价") {
    return { primary: "去评价", secondary: "查看详情" };
  }
  if (status === "退款中") {
    return { primary: "查看进度", secondary: "查看详情" };
  }
  return { primary: "查看详情", secondary: "" };
}

function normalizeOrder(order) {
  const next = {
    ...order,
    id: order.id || order.orderId || "",
    serviceName: normalizeServiceName(order.serviceName),
    sitterName: order.sitterName || "待分配喵护官",
    addressSummary: order.addressSummary || (order.addressSnapshot && order.addressSnapshot.detail) || "",
    amount: Number(order.amount || 0),
    proof: normalizeProof(order.proof)
  };
  const petSnapshot = Array.isArray(next.petSnapshot) ? next.petSnapshot : [];
  next.pets = Array.isArray(next.pets) && next.pets.length
    ? next.pets
    : petSnapshot.map((item) => item.name).filter(Boolean);
  next.petCards = petSnapshot.length ? petSnapshot.map(buildPetCardFromSnapshot) : buildFallbackPetCards(next.pets);
  next.priceBreakdown = (next.priceBreakdown || []).map((item) => ({
    ...item,
    value: Number(item.value || 0),
    valueText: formatMoney(Number(item.value || 0))
  }));
  return next;
}

function buildOrderListItem(order) {
  const action = getOrderAction(order.status);
  return {
    id: order.id,
    status: order.status,
    statusCode: order.statusCode,
    serviceName: order.serviceName,
    sitterName: order.sitterName,
    schedule: order.schedule,
    addressSummary: order.addressSummary,
    amountText: formatMoney(order.amount),
    primaryAction: action.primary,
    secondaryAction: action.secondary
  };
}

function buildOrderDetail(order) {
  const normalized = normalizeOrder(order || {});
  return {
    id: normalized.id,
    status: normalized.status || "",
    statusCode: normalized.statusCode || "",
    serviceName: normalized.serviceName,
    sitter: buildSitterCard(normalized),
    schedule: normalized.schedule || "",
    addressSummary: normalized.addressSummary,
    notes: normalized.notes || "",
    pets: normalized.petCards,
    amountText: formatMoney(normalized.amount),
    createdAt: normalized.createdAt || "",
    updatedAt: normalized.updatedAt || "",
    priceBreakdown: normalized.priceBreakdown,
    proof: normalized.proof,
    review: normalized.review || null
  };
}

function buildSitterWorkbenchOrder(order, mode) {
  const normalized = normalizeOrder(order);
  const petCount = normalized.pets.length;
  const petCountText = petCount ? `${petCount} 只猫` : "未填写宠物";
  const address = normalized.addressSummary || "服务地址待确认";
  const contactName = normalized.addressSnapshot && normalized.addressSnapshot.contactName;
  return {
    id: normalized.id,
    customerOrderId: normalized.id,
    customerName: contactName || "客户",
    maskedName: maskName(contactName || "客户"),
    area: normalized.addressSnapshot && normalized.addressSnapshot.district || "服务区域",
    address,
    latitude: Number(normalized.addressSnapshot && normalized.addressSnapshot.latitude || 31.2218),
    longitude: Number(normalized.addressSnapshot && normalized.addressSnapshot.longitude || 121.5564),
    schedule: normalized.schedule || "",
    income: normalized.amount,
    incomeText: formatMoney(normalized.amount),
    distanceKm: 0,
    distanceText: formatDistance(0),
    requirement: normalized.notes || "按订单备注完成上门传膳服务。",
    pets: normalized.pets,
    petProfiles: normalized.petCards,
    petCountText,
    petsBriefText: normalized.pets.join("、") || "未填写宠物",
    petsText: normalized.petCards.map((pet) => `${pet.name}（${[pet.type, pet.age, pet.gender].filter(Boolean).join(" · ") || "猫咪"}）：${pet.personality}`).join("；"),
    customerPhone: (normalized.addressSnapshot && normalized.addressSnapshot.contactPhone) || "",
    serviceLocation: {
      latitude: Number(normalized.addressSnapshot && normalized.addressSnapshot.latitude || 31.2218),
      longitude: Number(normalized.addressSnapshot && normalized.addressSnapshot.longitude || 121.5564),
      radiusMeters: 1000
    },
    serviceNotes: normalized.notes || "到家后先确认饮水状态，再进行定量投喂和互动陪伴。",
    mode
  };
}

async function listOrders(tab = "all", role = "customer") {
  const result = await requestWithAuth("/orders/list", { role });
  const orders = (result.items || []).map(normalizeOrder);
  const expectedStatus = TAB_STATUS_MAP[tab];
  const filtered = expectedStatus ? orders.filter((item) => item.status === expectedStatus) : orders;
  return {
    raw: orders,
    items: filtered.map(buildOrderListItem)
  };
}

async function getOrderDetail(orderId, role = "customer") {
  const result = await requestWithAuth(`/orders/${orderId}`, { role });
  return buildOrderDetail(result.order || {});
}

async function quoteOrder(payload) {
  const result = await requestWithAuth("/orders/quote", {
    method: "POST",
    role: "customer",
    data: {
      ...payload,
      serviceName: SERVICE_NAME
    }
  });
  return result.quote;
}

async function createOrder(payload) {
  const result = await requestWithAuth("/orders/create", {
    method: "POST",
    role: "customer",
    data: {
      ...payload,
      serviceName: SERVICE_NAME
    }
  });
  return normalizeOrder(result.order || {});
}

async function mockPayOrder(orderId) {
  const result = await requestWithAuth(`/orders/${orderId}/pay/mock`, {
    method: "POST",
    role: "customer"
  });
  return normalizeOrder(result.order || {});
}

async function acceptOrder(orderId) {
  const result = await requestWithAuth(`/orders/${orderId}/accept`, {
    method: "POST",
    role: "sitter_active"
  });
  return normalizeOrder(result.order || {});
}

async function startOrder(orderId, location) {
  const result = await requestWithAuth(`/orders/${orderId}/start`, {
    method: "POST",
    role: "sitter_active",
    data: {
      latitude: Number(location.latitude),
      longitude: Number(location.longitude)
    }
  });
  return {
    order: normalizeOrder(result.order || {}),
    checkin: result.checkin || null
  };
}

async function uploadProof(orderId, proof) {
  const result = await requestWithAuth(`/orders/${orderId}/proofs`, {
    method: "POST",
    role: "sitter_active",
    data: {
      videoUrl: proof.videoUrl || proof.videoPath || "",
      videoTitle: proof.videoTitle || "服务视频凭证",
      videoDuration: proof.videoDuration || "",
      diaryText: proof.diaryText || proof.note || "",
      photos: proof.photos || []
    }
  });
  return normalizeOrder(result.order || {});
}

async function submitReview(orderId, review) {
  const result = await requestWithAuth(`/orders/${orderId}/reviews`, {
    method: "POST",
    role: "customer",
    data: {
      rating: Number(review.rating || 5),
      content: String(review.content || "").trim()
    }
  });
  return normalizeOrder(result.order || {});
}

async function getSitterWorkbench() {
  const result = await requestWithAuth("/orders/list", { role: "sitter_active" });
  const orders = (result.items || []).map(normalizeOrder);
  const poolOrders = orders
    .filter((item) => item.statusCode === "PENDING_SITTER_ACCEPT")
    .map((item) => buildSitterWorkbenchOrder(item, "pool"));
  const servingOrders = orders
    .filter((item) => item.statusCode === "ACCEPTED" || item.statusCode === "IN_SERVICE")
    .map((item) => buildSitterWorkbenchOrder(item, "serving"));
  return {
    stats: [
      { label: "今日待处理", value: String(poolOrders.length + servingOrders.length) },
      { label: "可接订单", value: String(poolOrders.length) },
      { label: "服务中", value: String(servingOrders.length) },
      { label: "本月营收", value: formatMoney(servingOrders.reduce((sum, item) => sum + Number(item.income || 0), 0)) }
    ],
    poolOrders,
    servingOrders,
    completedOrders: orders
      .filter((item) => item.statusCode === "COMPLETED" || item.statusCode === "REVIEWED")
      .map((item) => buildSitterWorkbenchOrder(item, "completed")),
    month: {}
  };
}

async function getSitterOrderDetail(orderId) {
  const result = await requestWithAuth(`/orders/${orderId}`, { role: "sitter_active" });
  return buildSitterWorkbenchOrder(result.order || {}, "detail");
}

module.exports = {
  SERVICE_NAME,
  normalizeOrder,
  buildOrderDetail,
  listOrders,
  getOrderDetail,
  quoteOrder,
  createOrder,
  mockPayOrder,
  acceptOrder,
  startOrder,
  uploadProof,
  submitReview,
  getSitterWorkbench,
  getSitterOrderDetail
};
