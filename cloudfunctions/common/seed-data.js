const users = [
  {
    _id: "u_demo",
    nickname: "林安然",
    initials: "林",
    phone: "13800001234",
    role: "customer",
    avatarFileId: "",
    createdAt: "2026-04-20 09:00"
  }
];

const sitters = [
  { _id: "s1", name: "林知夏", initials: "林", rating: 4.9, distanceKm: 1.6, status: "active", avatarFileId: "" },
  { _id: "s2", name: "陈牧青", initials: "陈", rating: 4.8, distanceKm: 2.3, status: "active", avatarFileId: "" },
  { _id: "s3", name: "顾听南", initials: "顾", rating: 4.7, distanceKm: 2.8, status: "pending", avatarFileId: "" }
];

const orders = [
  {
    _id: "o1001",
    userId: "u_demo",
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
    _id: "o1002",
    userId: "u_demo",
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
];

const pets = [
  { _id: "p1", userId: "u_demo", name: "元宝", type: "英短银渐层", gender: "公猫" },
  { _id: "p2", userId: "u_demo", name: "雪球", type: "布偶", gender: "母猫" }
];

const addresses = [
  {
    _id: "a1",
    userId: "u_demo",
    contactName: "林安然",
    contactPhone: "13800001234",
    detail: "浦东新区 花木路近世纪公园",
    isDefault: true
  }
];

module.exports = {
  users,
  sitters,
  orders,
  pets,
  addresses
};
