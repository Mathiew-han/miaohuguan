const { sitters, pets, addresses, homeData, user, workbench } = require("./mock-data");
const { formatMoney, formatDistance, formatRating, maskName } = require("./formatters");
const { getOrders } = require("./order-store");
const { resolveAvatar } = require("./avatar-cloud");

function clone(data) {
  return JSON.parse(JSON.stringify(data));
}

function truncateText(value, maxLength) {
  const text = String(value || "");
  if (!text || text.length <= maxLength) {
    return text;
  }
  return `${text.slice(0, maxLength)}...`;
}

function getHomePageViewModel() {
  const featured = sitters.find((item) => item.id === homeData.featuredSitterId);
  return {
    banner: clone(homeData.banner),
    primaryService: {
      ...homeData.primaryService,
      priceText: formatMoney(homeData.primaryService.price)
    },
    features: clone(homeData.features),
    metrics: clone(homeData.metrics),
    featuredSitter: buildSitterCard(featured),
    services: homeData.services.map((item) => ({
      ...item,
      priceText: formatMoney(item.price)
    }))
  };
}

function buildSitterCard(sitter) {
  const safeSitter = sitter || {};
  const tags = Array.isArray(safeSitter.tags) ? safeSitter.tags : [];
  return {
    id: safeSitter.id || "",
    name: safeSitter.name || "",
    initials: safeSitter.initials || "",
    avatarUrl: resolveAvatar(safeSitter.avatarFileId || safeSitter.avatarUrl || "", "sitter"),
    verified: Boolean(safeSitter.verified),
    rating: Number(safeSitter.rating || 0),
    distanceText: formatDistance(Number(safeSitter.distanceKm || 0)),
    ratingText: formatRating(Number(safeSitter.rating || 0)),
    serviceCountText: `${safeSitter.serviceCount || 0} 次服务`,
    praiseCountText: `${safeSitter.praiseCount || 0} 条好评`,
    intro: truncateText(safeSitter.intro || "", 10),
    summary: safeSitter.summary || "",
    longitude: Number(safeSitter.longitude || 121.4737),
    latitude: Number(safeSitter.latitude || 31.2304),
    locationName: safeSitter.locationName || "",
    primaryTag: tags[0] || "",
    tags
  };
}

function buildSitterSkills(sitter) {
  if (Array.isArray(sitter.skills) && sitter.skills.length) {
    return sitter.skills.map((item) => ({
      ...item,
      priceText: formatMoney(item.price)
    }));
  }

  return [
    {
      name: "上门喂猫",
      price: 88,
      state: "可预约",
      priceText: formatMoney(88)
    }
  ];
}

function getSitterListViewModel(sortKey) {
  const items = clone(sitters);
  if (sortKey === "distance") {
    items.sort((a, b) => a.distanceKm - b.distanceKm);
  } else if (sortKey === "service") {
    items.sort((a, b) => b.serviceCount - a.serviceCount);
  } else if (sortKey === "rating") {
    items.sort((a, b) => b.rating - a.rating);
  } else {
    items.sort((a, b) => b.praiseCount + b.serviceCount - (a.praiseCount + a.serviceCount));
  }

  return {
    topRanked: items.slice(0, 3).map(buildSitterCard),
    sitters: items.map(buildSitterCard)
  };
}

function getSitterDetailViewModel(id) {
  const sitter = sitters.find((item) => item.id === id) || sitters[0];
  return {
    ...buildSitterCard(sitter),
    bio: sitter.bio || "",
    gallery: clone(Array.isArray(sitter.gallery) ? sitter.gallery : []),
    logs: clone(Array.isArray(sitter.logs) ? sitter.logs : []),
    reviews: clone(Array.isArray(sitter.reviews) ? sitter.reviews : []),
    skills: buildSitterSkills(sitter)
  };
}

function getOrdersViewModel(tab) {
  const orders = getOrders();
  const tabMap = {
    all: null,
    pendingPayment: "待支付",
    pendingAccept: "待接单",
    service: "待服务",
    review: "待评价",
    refund: "退款中"
  };
  const expected = tabMap[tab];
  const items = expected ? orders.filter((item) => item.status === expected) : orders;
  return items.map((item) => ({
    id: item.id,
    status: item.status,
    statusCode: item.statusCode,
    serviceName: item.serviceName,
    sitterName: item.sitterName,
    schedule: item.schedule,
    addressSummary: item.addressSummary,
    amountText: formatMoney(item.amount),
    primaryAction: getOrderAction(item.status).primary,
    secondaryAction: getOrderAction(item.status).secondary
  }));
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
  if (status === "待评价") {
    return { primary: "去评价", secondary: "查看详情" };
  }
  if (status === "退款中") {
    return { primary: "查看进度", secondary: "查看详情" };
  }
  return { primary: "查看详情", secondary: "" };
}

function getOrderDetailViewModel(id) {
  const orders = getOrders();
  const order = orders.find((item) => item.id === id) || orders[0] || {};
  const sitter = sitters.find((item) => item.id === order.sitterId) || sitters[0];
  return {
    id: order.id || "",
    status: order.status || "",
    statusCode: order.statusCode || "",
    serviceName: order.serviceName || "",
    sitter: buildSitterCard(sitter),
    schedule: order.schedule || "",
    addressSummary: order.addressSummary || "",
    notes: order.notes || "",
    pets: pets.filter((pet) => Array.isArray(order.pets) && order.pets.includes(pet.name)),
    amountText: formatMoney(order.amount || 0),
    createdAt: order.createdAt || "",
    updatedAt: order.updatedAt || "",
    priceBreakdown: (order.priceBreakdown || []).map((item) => ({
      ...item,
      valueText: formatMoney(item.value)
    })),
    proof: order.proof || null
  };
}

function getProfileViewModel() {
  return {
    ...clone(user),
    avatarUrl: resolveAvatar(user.avatarFileId || user.avatarUrl || "", "user"),
    maskedPhone: user.phone.slice(0, 3) + "****" + user.phone.slice(-4),
    favorites: ["林知夏", "陈牧青", "零食补给包", "上门喂猫服务"]
  };
}

function getPetsViewModel() {
  return clone(pets);
}

function getAddressesViewModel() {
  return clone(addresses);
}

function getWorkbenchViewModel() {
  return {
    stats: clone(workbench.today),
    poolOrders: workbench.poolOrders.map((item) => ({
      ...item,
      maskedName: maskName(item.customerName),
      incomeText: formatMoney(item.income),
      distanceText: formatDistance(item.distanceKm)
    })),
    servingOrders: workbench.servingOrders.map((item) => ({
      ...item,
      maskedName: maskName(item.customerName),
      incomeText: formatMoney(item.income),
      distanceText: formatDistance(item.distanceKm)
    })),
    month: clone(workbench.month)
  };
}

function getSitterWorkbenchOrderDetail(id) {
  const all = [...workbench.poolOrders, ...workbench.servingOrders];
  const item = all.find((order) => order.id === id) || all[0];
  return {
    ...item,
    incomeText: formatMoney(item.income),
    distanceText: formatDistance(item.distanceKm),
    customerPhone: "138****2345",
    address: `${item.area} · 花木路近地铁口高层公寓`,
    serviceNotes: "到家后先确认饮水状态，再进行定量投喂和互动陪伴。"
  };
}

module.exports = {
  getHomePageViewModel,
  getSitterListViewModel,
  getSitterDetailViewModel,
  getOrdersViewModel,
  getOrderDetailViewModel,
  getProfileViewModel,
  getPetsViewModel,
  getAddressesViewModel,
  getWorkbenchViewModel,
  getSitterWorkbenchOrderDetail
};
