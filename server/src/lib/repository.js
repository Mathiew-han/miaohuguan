const seed = {
  user: {
    name: "林安然",
    phone: "13800001234"
  },
  sitters: [
    { id: "s1", name: "林知夏", rating: 4.9, distanceKm: 1.6 },
    { id: "s2", name: "陈牧青", rating: 4.8, distanceKm: 2.3 },
    { id: "s3", name: "顾听南", rating: 4.7, distanceKm: 2.8 }
  ],
  orders: [
    {
      id: "o1001",
      status: "待支付",
      statusCode: "PENDING_PAYMENT",
      serviceName: "上门喂猫",
      sitterId: "s1",
      sitterName: "林知夏",
      schedule: "今天 19:30-20:30",
      addressSummary: "浦东新区 花木路近世纪公园",
      amount: 88,
      createdAt: "2026-04-20 09:35",
      updatedAt: "2026-04-20 09:35",
      pets: ["元宝"],
      notes: "开门密码将在服务前 10 分钟发送。",
      priceBreakdown: [
        { label: "基础服务费", value: 68 },
        { label: "晚间时段加价", value: 20 }
      ],
      proof: null
    },
    {
      id: "o1002",
      status: "待接单",
      statusCode: "PENDING_SITTER_ACCEPT",
      serviceName: "上门喂猫",
      sitterId: "s1",
      sitterName: "林知夏",
      schedule: "明天 08:00-09:00",
      addressSummary: "静安区 武定路近万航渡路",
      amount: 98,
      createdAt: "2026-04-19 21:10",
      updatedAt: "2026-04-20 08:10",
      pets: ["雪球", "汤圆"],
      notes: "两只猫分碗喂食，先喂白色那只。",
      priceBreakdown: [
        { label: "基础服务费", value: 68 },
        { label: "双猫照护", value: 20 },
        { label: "早间时段加价", value: 10 }
      ],
      proof: null
    }
  ],
  pets: [
    { id: "p1", name: "元宝", type: "英短银渐层" },
    { id: "p2", name: "雪球", type: "布偶" }
  ],
  addresses: [
    { id: "a1", contactName: "林安然", contactPhone: "13800001234", detail: "浦东新区花木路近世纪公园" }
  ]
};

const state = {
  users: [
    {
      id: "u_demo",
      nickname: seed.user.name,
      phone: seed.user.phone,
      role: "customer"
    }
  ],
  sitters: seed.sitters.map((item) => ({ ...item })),
  orders: seed.orders.map((item) => ({ ...item })),
  pets: seed.pets.map((item) => ({ ...item, userId: "u_demo" })),
  addresses: seed.addresses.map((item) => ({ ...item, userId: "u_demo" }))
};

function getUserById(userId) {
  return state.users.find((item) => item.id === userId) || null;
}

function listOrdersByRole(role, userId) {
  if (role === "sitter_active") {
    return state.orders.filter((item) => item.sitterId);
  }
  return state.orders.filter(() => userId === "u_demo");
}

function createOrder(payload) {
  const id = `o${Date.now()}`;
  const now = new Date().toISOString().slice(0, 19).replace("T", " ");
  const order = {
    id,
    status: "待支付",
    statusCode: "PENDING_PAYMENT",
    serviceName: payload.serviceName,
    sitterId: payload.sitterId || "",
    sitterName: payload.sitterName || "待分配",
    schedule: payload.schedule,
    addressSummary: payload.addressSummary,
    amount: payload.amount,
    createdAt: now,
    updatedAt: now,
    pets: payload.pets || [],
    notes: payload.notes || "",
    priceBreakdown: payload.priceBreakdown || [],
    proof: null
  };
  state.orders.unshift(order);
  return order;
}

function updateOrderStatus(orderId, statusCode, status) {
  const target = state.orders.find((item) => item.id === orderId);
  if (!target) {
    return null;
  }
  target.statusCode = statusCode;
  target.status = status;
  target.updatedAt = new Date().toISOString().slice(0, 19).replace("T", " ");
  return target;
}

function listPoolOrders() {
  return state.orders.filter((item) => item.statusCode === "PENDING_SITTER_ACCEPT");
}

function listSitters() {
  return state.sitters;
}

function listPetsByUser(userId) {
  return state.pets.filter((item) => item.userId === userId);
}

function listAddressesByUser(userId) {
  return state.addresses.filter((item) => item.userId === userId);
}

module.exports = {
  getUserById,
  listOrdersByRole,
  createOrder,
  updateOrderStatus,
  listPoolOrders,
  listSitters,
  listPetsByUser,
  listAddressesByUser
};
