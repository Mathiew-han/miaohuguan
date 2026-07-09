const { sitters, pets, homeData, user, workbench } = require("./mock-data");
const { formatMoney, formatDistance, formatRating, maskName, maskPhone } = require("./formatters");
const { getOrders } = require("./order-store");
const { resolveAvatar } = require("./avatar-cloud");
const { readProfileOverrides } = require("./profile-store");
const { getAddresses } = require("./address-store");
const { getSession } = require("./session");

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
    features: homeData.features.map((item) => ({
      ...item,
      fallbackInitial: String(item.title || "").slice(0, 1)
    })),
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
    avatarUrl: resolveAvatar(safeSitter.avatarUrl || "", "sitter"),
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
      name: "上门传膳",
      price: 88,
      state: "可预约",
      priceText: formatMoney(88)
    }
  ];
}

function isCompletedOrder(order) {
  return order && (
    order.statusCode === "COMPLETED" ||
    order.statusCode === "REVIEWED" ||
    order.statusCode === "FINISHED" ||
    order.status === "待评价" ||
    order.status === "已完成"
  );
}

function formatDiaryTime(order) {
  const source = order.updatedAt || order.finishedAt || order.schedule || "";
  const matchedTime = String(source).match(/(\d{1,2}:\d{2})/);
  if (matchedTime) {
    return matchedTime[1];
  }

  return source || "已完成";
}

function getDiarySortTime(order) {
  const source = String(order.updatedAt || order.finishedAt || "").replace(" ", "T");
  const time = Date.parse(source);
  return Number.isFinite(time) ? time : 0;
}

function buildSitterDiaryEntries(sitterId) {
  return getOrders()
    .filter((order) => {
      const proof = order && order.proof;
      const diaryText = proof && (proof.diaryText || proof.note);
      return order.sitterId === sitterId &&
        isCompletedOrder(order) &&
        proof &&
        (diaryText || proof.videoTitle || proof.videoPath);
    })
    .sort((a, b) => getDiarySortTime(b) - getDiarySortTime(a))
    .map((order) => {
      const proof = order.proof || {};
      return {
        id: order.id,
        time: formatDiaryTime(order),
        text: proof.diaryText || proof.note || "本次服务已完成，照护过程已由喵护官记录。",
        videoTitle: proof.videoTitle || "服务视频",
        videoPath: proof.videoPath || "",
        videoDuration: proof.videoDuration || "",
        serviceName: order.serviceName || "上门传膳",
        petsText: Array.isArray(order.pets) && order.pets.length ? order.pets.join("、") : "",
        addressSummary: order.addressSummary || ""
      };
    });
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
  const sitterCard = buildSitterCard(sitter);
  let session = {};
  try {
    session = getSession() || {};
  } catch (error) {
    session = {};
  }
  const sessionMatchesSitter = session.sitterId && session.sitterId === sitter.id;
  const sessionGallery = sessionMatchesSitter && Array.isArray(session.sitterDisplayPhotos)
    ? session.sitterDisplayPhotos.slice(0, 5)
    : [];
  return {
    ...sitterCard,
    avatarUrl: sessionMatchesSitter && session.sitterAvatarUrl ? resolveAvatar(session.sitterAvatarUrl, "sitter") : sitterCard.avatarUrl,
    bio: sessionMatchesSitter && session.sitterIntro ? session.sitterIntro : sitter.bio || "",
    gallery: sessionGallery.length ? sessionGallery : clone(Array.isArray(sitter.gallery) ? sitter.gallery : []),
    logs: clone(Array.isArray(sitter.logs) ? sitter.logs : []),
    diaryEntries: buildSitterDiaryEntries(sitter.id),
    reviews: clone(Array.isArray(sitter.reviews) ? sitter.reviews : []),
    skills: buildSitterSkills(sitter)
  };
}

function getOrdersViewModel(tab) {
  const session = getSession();
  const customerId = session && session.userId;
  const orders = getOrders().filter((item) => !customerId || !item.customerId || item.customerId === customerId);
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
  const session = getSession();
  const customerId = session && session.userId;
  const orders = getOrders().filter((item) => !customerId || !item.customerId || item.customerId === customerId);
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
    proof: order.proof || null,
    review: order.review || null
  };
}

function getProfileViewModel() {
  const overrides = readProfileOverrides();
  const resolvedName = overrides.nickname || user.name || "";
  const resolvedPhone = overrides.phone || user.phone || "";
  const resolvedIntro = Object.prototype.hasOwnProperty.call(overrides, "intro") ? overrides.intro || "" : user.intro || "";
  const resolvedAvatar = overrides.avatarUrl || user.avatarUrl || "";
  const resolvedInitials = overrides.initials || (resolvedName ? resolvedName.slice(0, 1) : user.initials || "");
  return {
    ...clone(user),
    name: resolvedName,
    initials: resolvedInitials,
    phone: resolvedPhone,
    intro: resolvedIntro,
    avatarUrl: resolveAvatar(resolvedAvatar, "user"),
    maskedPhone: maskPhone(resolvedPhone),
    personalIntro: resolvedIntro || ""
  };
}

function getPetsViewModel() {
  return clone(pets);
}

function getAddressesViewModel() {
  return getAddresses();
}

function buildPetProfiles(petNames) {
  const names = Array.isArray(petNames) ? petNames : [];
  return names.map((name) => {
    const profile = pets.find((pet) => pet.name === name) || {};
    const meta = [profile.type, profile.age, profile.gender].filter(Boolean).join(" · ");
    return {
      name,
      meta: meta || "宠物档案未完善",
      note: profile.personality || "暂无特殊照护说明"
    };
  });
}

function buildPetBriefText(petProfiles) {
  if (!petProfiles.length) {
    return "未填写宠物";
  }

  return petProfiles.map((pet) => `${pet.name}（${pet.meta}）`).join("、");
}

function buildPetDetailText(petProfiles) {
  if (!petProfiles.length) {
    return "未填写宠物";
  }

  return petProfiles.map((pet) => `${pet.name}（${pet.meta}）：${pet.note}`).join("；");
}

function buildPetCountText(petProfiles) {
  const count = petProfiles.length;
  if (!count) {
    return "未填写宠物";
  }
  if (count === 1) {
    return "1 只猫";
  }
  if (count === 2) {
    return "双猫";
  }
  return `${count} 只猫`;
}

function buildWorkbenchOrder(item) {
  const customerOrder = getOrders().find((order) => order.id === item.customerOrderId) || {};
  const petNames = Array.isArray(customerOrder.pets) ? customerOrder.pets : [];
  const petProfiles = buildPetProfiles(petNames);
  const address = item.address || customerOrder.addressSummary || `${item.area || ""} · 花木路近地铁口高层公寓`;
  return {
    ...item,
    customerName: item.customerName || "客户",
    maskedName: maskName(item.customerName),
    customerPhone: customerOrder.customerPhone || item.customerPhone || "138****2345",
    address,
    pets: petNames,
    petProfiles,
    petCountText: buildPetCountText(petProfiles),
    petsBriefText: buildPetBriefText(petProfiles),
    petsText: buildPetDetailText(petProfiles),
    incomeText: formatMoney(item.income),
    distanceText: formatDistance(item.distanceKm)
  };
}

function getWorkbenchViewModel() {
  return {
    stats: clone(workbench.today),
    poolOrders: workbench.poolOrders.map(buildWorkbenchOrder),
    servingOrders: workbench.servingOrders.map(buildWorkbenchOrder),
    completedOrders: (workbench.completedOrders || []).map(buildWorkbenchOrder),
    month: clone(workbench.month)
  };
}

function getSitterWorkbenchOrderDetail(id) {
  const all = [...workbench.poolOrders, ...workbench.servingOrders, ...(workbench.completedOrders || [])];
  const item = all.find((order) => order.id === id) || all[0];
  const customerOrder = getOrders().find((order) => order.id === item.customerOrderId) || {};
  const petNames = Array.isArray(customerOrder.pets) ? customerOrder.pets : [];
  const petProfiles = buildPetProfiles(petNames);
  const address = item.address || customerOrder.addressSummary || `${item.area} · 花木路近地铁口高层公寓`;
  return {
    ...item,
    customerName: item.customerName || "客户",
    maskedName: maskName(item.customerName),
    incomeText: formatMoney(item.income),
    distanceText: formatDistance(item.distanceKm),
    customerPhone: customerOrder.customerPhone || item.customerPhone || "138****2345",
    address,
    pets: petNames,
    petProfiles,
    petCountText: buildPetCountText(petProfiles),
    petsBriefText: buildPetBriefText(petProfiles),
    petsText: buildPetDetailText(petProfiles),
    serviceLocation: {
      latitude: Number(item.latitude || 0),
      longitude: Number(item.longitude || 0),
      radiusMeters: Number(item.serviceRadiusMeters || 800)
    },
    serviceNotes: "到家后先确认饮水状态，再进行定量投喂和互动陪伴。"
  };
}

function getPeripheralsViewModel() {
  const categories = [
    {
      key: "3d",
      label: "3D打印",
      eyebrow: "立体复刻",
      title: "把猫咪做成可收藏的立体分身",
      description: "适合纪念摆件、书桌陈列和礼物定制，客服会按照片质量、尺寸和材质确认方案。"
    },
    {
      key: "uv",
      label: "UV打印",
      eyebrow: "高清直喷",
      title: "把猫咪照片印到常用物品上",
      description: "适合手机壳、画板、纪念牌等平面载体，先确认素材和承印物，再安排打样制作。"
    }
  ];
  const products = [
    {
      id: "custom-3d",
      category: "3d",
      title: "3D打印宠物定制",
      subtitle: "全彩 / 单色立体复刻",
      badge: "定制建模",
      tone: "primary",
      image: "/assets/promotions/pet-custom-3d-ad.jpg",
      visualText: "3D打印\n宠物定制",
      ctaText: "查看详情",
      consultText: "联系客服确认尺寸、材质与制作周期",
      tags: ["高度还原", "全彩可选", "立体分身"],
      detailTitle: "把可爱瞬间定格成立体分身",
      detailText: "想让你家猫咪的可爱瞬间永恒定格？\n我们提供专业的 3D 打印宠物定制服务，无论是全彩还是单色，都能高度还原爱猫的每一个细节。下单前请联系客服确认照片素材、模型尺寸、打印材质和制作周期，为你的毛孩子打造一个专属的“立体分身”。",
      specs: [
        { label: "适合场景", value: "宠物摆件、纪念礼物、桌面收藏" },
        { label: "制作方式", value: "照片评估后建模，可选全彩或单色打印" },
        { label: "交付确认", value: "客服确认素材、尺寸、材质和工期" }
      ],
      steps: ["发送猫咪照片与定制想法", "客服评估素材并确认制作方案", "确认效果后安排打印与交付"]
    },
    {
      id: "custom-uv",
      category: "uv",
      title: "UV打印宠物周边",
      subtitle: "手机壳 / 画板 / 纪念物高清复刻",
      badge: "高清直喷",
      tone: "soft",
      image: "/assets/promotions/pet-custom-uv-ad.jpg",
      visualText: "UV打印\n宠物周边",
      ctaText: "查看详情",
      consultText: "联系客服确认承印物、图案与打样细节",
      tags: ["色彩逼真", "高清纹理", "多物品适配"],
      detailTitle: "让每一次凝望都被永久珍藏",
      detailText: "当您的猫咪在阳光下慵懒地伸着懒腰，或是用那双清澈的大眼睛无辜地望着您时，这些瞬间都值得被永久珍藏。我们的 UV 打印技术，能将这些充满爱意的画面，以超高的清晰度和逼真的色彩，完美复刻在您的手机壳、画板或其他任何您喜欢的物品上。每一个细节，从猫咪柔软毛发的细腻纹理到它眼中闪烁的灵动光芒，都将被精准捕捉，让您随时随地都能感受到这份来自毛茸茸小天使的温暖陪伴。",
      specs: [
        { label: "适合场景", value: "手机壳、画板、纪念牌、桌面小物" },
        { label: "制作方式", value: "高清图案处理后 UV 直喷复刻" },
        { label: "交付确认", value: "客服确认素材清晰度、承印物和打样细节" }
      ],
      steps: ["发送猫咪照片和想定制的物品", "客服确认图片清晰度与承印范围", "确认打样方向后安排打印制作"]
    }
  ];

  return {
    hero: {
      eyebrow: "个性化定制 · 3D/UV打印",
      title: "宠物专属定制",
      description: "只保留两类高完成度定制服务：立体复刻和高清直喷，进入详情后联系客服完成定制下单。"
    },
    categories,
    products
  };
}

function getMiniappPromotionsViewModel() {
  return {
    hero: {
      eyebrow: "喵护善后 · 宠物殡葬",
      title: "喵护善后",
      description: "陪你完成接送、告别、火化和纪念留存，让最后一程有清晰安排。"
    },
    apps: [
      {
        id: "pickup",
        title: "遗体接送",
        description: "确认宠物信息、接送时间和交接方式，减少家长临时奔波。",
        initial: "接",
        tone: "primary",
        tags: ["上门接送", "信息确认"],
        actionText: "咨询",
        appId: "",
        path: ""
      },
      {
        id: "farewell",
        title: "告别火化",
        description: "提供独立告别、火化流程说明和过程凭证，安排清晰透明。",
        initial: "别",
        tone: "warm",
        tags: ["告别仪式", "火化凭证"],
        actionText: "咨询",
        appId: "",
        path: ""
      },
      {
        id: "memory",
        title: "纪念留存",
        description: "可选择骨灰安置、爪印毛发留念、纪念盒等温和纪念方式。",
        initial: "念",
        tone: "soft",
        tags: ["纪念盒", "爪印留念"],
        actionText: "咨询",
        appId: "",
        path: ""
      }
    ],
    partners: [
      { label: "服务范围", value: "接送、告别、火化、骨灰安置和纪念物交付" },
      { label: "费用说明", value: "按体型、接送距离、火化方式和纪念物选择确认" },
      { label: "凭证记录", value: "服务节点、交接信息和纪念物交付均可留档" },
      { label: "应急支持", value: "夜间、节假日和临时离世场景可先登记需求" }
    ]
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
  getSitterWorkbenchOrderDetail,
  getPeripheralsViewModel,
  getMiniappPromotionsViewModel
};

