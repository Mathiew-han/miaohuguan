const sitters = [
  {
    id: "s1",
    name: "林知夏",
    initials: "林",
    avatarFileId: "",
    verified: true,
    distanceKm: 1.2,
    rating: 4.9,
    serviceCount: 238,
    praiseCount: 216,
    intro: "熟悉多猫家庭喂养，擅长高敏猫咪陪护。",
    summary: "多猫家庭照护",
    longitude: 121.5564,
    latitude: 31.2218,
    locationName: "浦东花木路",
    tags: ["实名认证", "晚间可约", "视频存证"],
    bio: "有 5 年猫咪照护经验，处理过换粮、上药、陪伴互动等上门场景，习惯在服务前确认饮食与情绪状态。",
    gallery: ["家庭上门记录", "服务前确认环境", "喂食后互动陪伴"],
    logs: [
      {
        title: "昨晚按时完成上门传膳",
        subtitle: "到达后 6 分钟完成环境检查与喂食"
      },
      {
        title: "陪伴高敏猫咪 20 分钟",
        subtitle: "上传视频记录，家长评价非常放心"
      }
    ],
    reviews: [
      {
        user: "沈女士",
        rating: 5,
        text: "时间准，沟通细，视频里猫咪状态很好。"
      },
      {
        user: "赵先生",
        rating: 5,
        text: "连续约了三次，整体非常专业。"
      },
      {
        user: "周女士",
        rating: 4.8,
        text: "到家前会再次确认，很有边界感。"
      }
    ],
    skills: [
      {
        name: "上门传膳",
        price: 88,
        state: "可预约"
      },
      {
        name: "宠物寄养",
        price: 188,
        state: "即将上线"
      }
    ]
  },
  {
    id: "s2",
    name: "陈牧青",
    initials: "陈",
    avatarFileId: "",
    verified: true,
    distanceKm: 2.4,
    rating: 4.8,
    serviceCount: 190,
    praiseCount: 171,
    intro: "擅长定点定时投喂，服务记录规范。",
    summary: "定时投喂与记录",
    longitude: 121.4416,
    latitude: 31.2056,
    locationName: "徐汇宜山路",
    tags: ["准时率高", "沟通耐心", "分碗记录"],
    bio: "偏重规则执行型服务，适合需要严格时间窗口的上门照护。",
    gallery: ["进门前消毒", "用量核对", "离开前回传视频"],
    logs: [],
    reviews: []
  },
  {
    id: "s3",
    name: "顾听南",
    initials: "顾",
    avatarFileId: "",
    verified: true,
    distanceKm: 0.8,
    rating: 4.7,
    serviceCount: 126,
    praiseCount: 113,
    intro: "熟悉幼猫短时安抚，反馈积极。",
    summary: "幼猫陪护",
    longitude: 121.4323,
    latitude: 31.1967,
    locationName: "徐汇漕溪北路",
    tags: ["距离最近", "互动型", "服务温和"],
    bio: "偏陪伴型照护，擅长快速建立信任。",
    gallery: [],
    logs: [],
    reviews: []
  },
  {
    id: "s4",
    name: "何予白",
    initials: "何",
    avatarFileId: "",
    verified: true,
    distanceKm: 4.1,
    rating: 4.9,
    serviceCount: 302,
    praiseCount: 281,
    intro: "多次处理异地代喂场景，经验稳定。",
    summary: "复杂场景经验",
    longitude: 121.4127,
    latitude: 31.2114,
    locationName: "长宁茅台路",
    tags: ["经验丰富", "高分口碑", "应急处理"],
    bio: "适合多日连续服务、异地委托、特殊注意事项较多的场景。",
    gallery: [],
    logs: [],
    reviews: []
  }
];

const orders = [
  {
    id: "o1001",
    status: "待支付",
    statusCode: "PENDING_PAYMENT",
    serviceName: "上门传膳",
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
    serviceName: "上门传膳",
    sitterId: "s1",
    sitterName: "林知夏",
    schedule: "明天 08:00-09:00",
    addressSummary: "安徽师范大学花津校区 · 安徽省芜湖市弋江区九华南路189号",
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
  },
  {
    id: "o1003",
    status: "待评价",
    statusCode: "COMPLETED",
    serviceName: "上门传膳",
    sitterId: "s2",
    sitterName: "陈牧青",
    schedule: "04月18日 18:00-19:00",
    addressSummary: "徐汇区 宜山路近南丹路",
    amount: 88,
    createdAt: "2026-04-17 11:26",
    updatedAt: "2026-04-18 19:06",
    pets: ["团子"],
    notes: "罐头分量请按备注执行，喂后请补水。",
    priceBreakdown: [
      { label: "基础服务费", value: 68 },
      { label: "分碗照护", value: 20 }
    ],
    proof: {
      videoTitle: "服务视频凭证",
      videoDuration: "00:43",
      photos: ["猫粮摆放确认", "饮水情况记录"],
      note: "18:03 到达，18:09 完成喂食，18:25 结束陪伴并清理猫砂。"
    }
  },
  {
    id: "o1004",
    status: "退款中",
    statusCode: "REFUND_REQUESTED",
    serviceName: "上门传膳",
    sitterId: "s4",
    sitterName: "何予白",
    schedule: "04月17日 20:00-21:00",
    addressSummary: "长宁区 茅台路近娄山关路",
    amount: 108,
    createdAt: "2026-04-16 13:15",
    updatedAt: "2026-04-17 17:45",
    pets: ["奶盖"],
    notes: "临时变更了入户方式。",
    priceBreakdown: [
      { label: "基础服务费", value: 68 },
      { label: "夜间服务费", value: 20 },
      { label: "临时变更处理费", value: 20 }
    ],
    proof: null
  },
  {
    id: "o1005",
    status: "待接单",
    statusCode: "PENDING_SITTER_ACCEPT",
    serviceName: "上门传膳",
    sitterId: "s3",
    sitterName: "顾听南",
    schedule: "明天 08:00-09:00",
    addressSummary: "兰州大学第二医院 · 甘肃省兰州市城关区萃英门82号",
    amount: 98,
    createdAt: "2026-04-20 10:16",
    updatedAt: "2026-04-20 10:18",
    pets: ["雪球"],
    notes: "需要先补水，再进行定量投喂。",
    priceBreakdown: [
      { label: "基础服务费", value: 68 },
      { label: "分碗照护", value: 20 },
      { label: "早间时段加价", value: 10 }
    ],
    proof: null
  },
  {
    id: "o1006",
    status: "待服务",
    statusCode: "ACCEPTED",
    serviceName: "上门传膳",
    sitterId: "s4",
    sitterName: "何予白",
    schedule: "今天 17:00-18:00",
    addressSummary: "浦东新区 芳甸路近杨高中路",
    amount: 88,
    createdAt: "2026-04-20 12:05",
    updatedAt: "2026-04-20 12:18",
    pets: ["奶盖"],
    notes: "门口储物柜有备用湿巾。",
    priceBreakdown: [
      { label: "基础服务费", value: 68 },
      { label: "准时上门保障", value: 20 }
    ],
    proof: null
  }
];

const pets = [
  {
    id: "p1",
    name: "元宝",
    type: "英短银渐层",
    age: "2 岁",
    gender: "公猫",
    personality: "比较慢热，但对逗猫棒有反应。",
    initials: "元"
  },
  {
    id: "p2",
    name: "雪球",
    type: "布偶",
    age: "4 岁",
    gender: "母猫",
    personality: "胆小，听到门响会躲沙发后。",
    initials: "雪"
  },
  {
    id: "p3",
    name: "汤圆",
    type: "中华田园猫",
    age: "3 岁",
    gender: "公猫",
    personality: "护食，吃饭时需要单独留意。",
    initials: "汤"
  },
  {
    id: "p4",
    name: "团子",
    type: "加菲",
    age: "5 岁",
    gender: "公猫",
    personality: "吃药需要拌进罐头里。",
    initials: "团"
  },
  {
    id: "p5",
    name: "奶盖",
    type: "美短",
    age: "1 岁",
    gender: "母猫",
    personality: "活泼，看到陌生人会先绕圈观察。",
    initials: "奶"
  }
];

const addresses = [
  {
    id: "a1",
    title: "家里",
    contact: "林安然 13800001234",
    detail: "浦东新区花木路 188 弄 12 号 803",
    isDefault: true
  },
  {
    id: "a2",
    title: "公司附近",
    contact: "林安然 13800001234",
    detail: "静安区武定路 336 号 2 栋 1205",
    isDefault: false
  }
];

const homeData = {
  banner: {
    eyebrow: "准时上门 · 全程可见",
    title: "值得托付的精品上门传膳服务",
    subtitle: "按时到达、服务留痕、服务过程视频存证，让临时离家也能保持猫咪的日常秩序。",
    ctaText: "立即预约"
  },
  primaryService: {
    title: "上门传膳",
    price: 88,
    schedule: "今日 18:00 起可约",
    description: "按时投喂、陪伴互动、环境确认、视频留痕"
  },
  features: [
    {
      title: "个性化宠物定制",
      subtitle: "3D打印，UV打印",
      icon: "/assets/icons/features/peripherals.svg",
      badge: "",
      path: "/packages/customer/peripherals/index"
    }
  ],
  metrics: [
    {
      label: "已喂养猫咪",
      value: "2,380+"
    },
    {
      label: "按时服务率",
      value: "98.6%"
    },
    {
      label: "家长好评",
      value: "1,560+"
    }
  ],
  featuredSitterId: "s1",
  services: [
    {
      id: "svc-1",
      title: "上门传膳",
      price: 88,
      available: true,
      badge: "当前可预约",
      description: "当前主推服务，支持选择喵护官和时间。"
    },
    {
      id: "svc-2",
      title: "上门喂狗",
      price: 118,
      available: false,
      badge: "敬请期待",
      description: "服务筹备中，开放后可在线预约。"
    },
    {
      id: "svc-3",
      title: "宠物寄养",
      price: 188,
      available: false,
      badge: "敬请期待",
      description: "适合短期离家和多日照护场景。"
    },
    {
      id: "svc-4",
      title: "个性化宠物定制",
      price: 128,
      available: false,
      badge: "敬请期待",
      description: "宠物照片建模、3D 打印和 UV 打印定制。"
    },
    {
      id: "svc-5",
      title: "外出陪诊",
      price: 168,
      available: false,
      badge: "敬请期待",
      description: "适合就医陪同和临时协助。"
    },
    {
      id: "svc-6",
      title: "宠物训练",
      price: 268,
      available: false,
      badge: "敬请期待",
      description: "品牌能力扩展项。"
    }
  ]
};

const user = {
  name: "林安然",
  initials: "林",
  avatarFileId: "",
  phone: "13800001234",
  city: "上海",
  intro: "",
  defaultAddress: "浦东新区花木路近世纪公园",
  favoriteCount: 7
};

const workbench = {
  pendingStatus: "sitter_active",
  today: [
    { label: "今日待处理", value: "3" },
    { label: "可接订单", value: "6" },
    { label: "服务中", value: "1" },
    { label: "本月营收", value: "¥2,468" }
  ],
  poolOrders: [
    {
      id: "sp-1",
      customerName: "林女士",
      maskedName: "林*士",
      area: "芜湖市",
      address: "安徽师范大学花津校区 · 安徽省芜湖市弋江区九华南路189号",
      latitude: 31.2876,
      longitude: 118.3825,
      serviceRadiusMeters: 900,
      schedule: "今天 19:30-20:30",
      income: 88,
      distanceKm: 1.6,
      requirement: "双猫家庭，进门后先确认白猫是否躲藏。",
      customerOrderId: "o1002"
    },
    {
      id: "sp-2",
      customerName: "赵先生",
      maskedName: "赵*生",
      area: "兰州市",
      address: "兰州大学第二医院 · 甘肃省兰州市城关区萃英门82号",
      latitude: 36.0574,
      longitude: 103.8343,
      serviceRadiusMeters: 900,
      schedule: "明天 08:00-09:00",
      income: 98,
      distanceKm: 2.8,
      requirement: "需要分碗喂食，服务结束需回传视频。",
      customerOrderId: "o1005"
    }
  ],
  servingOrders: [
    {
      id: "sp-serve-1",
      customerName: "周女士",
      maskedName: "周*士",
      area: "浦东新区",
      address: "浦东新区 · 芳甸路近杨高中路高层公寓",
      latitude: 31.2248,
      longitude: 121.5575,
      serviceRadiusMeters: 800,
      schedule: "今天 17:00-18:00",
      income: 88,
      distanceKm: 0.9,
      requirement: "门口储物柜有备用湿巾。",
      customerOrderId: "o1006"
    }
  ],
  completedOrders: [
    {
      id: "sp-done-1",
      customerName: "陆女士",
      maskedName: "陆*士",
      area: "徐汇区",
      address: "徐汇区 · 宜山路近南丹路公寓",
      latitude: 31.2056,
      longitude: 121.4416,
      serviceRadiusMeters: 800,
      schedule: "04月18日 18:00-19:00",
      income: 88,
      distanceKm: 2.4,
      requirement: "罐头分量需要按备注执行，喂后请补水并回传视频。",
      customerOrderId: "o1003",
      finishedAt: "2026-04-18 19:06",
      statusText: "已结束"
    },
    {
      id: "sp-done-2",
      customerName: "顾先生",
      maskedName: "顾*生",
      area: "长宁区",
      address: "长宁区 · 茅台路近娄山关路公寓",
      latitude: 31.2114,
      longitude: 121.4127,
      serviceRadiusMeters: 800,
      schedule: "04月16日 20:00-21:00",
      income: 108,
      distanceKm: 4.1,
      requirement: "夜间上门，需完成换水、投喂和猫砂盆清理。",
      customerOrderId: "o1004",
      finishedAt: "2026-04-16 21:02",
      statusText: "已结束"
    }
  ],
  month: {
    serviceCount: 28,
    revenueText: "¥2,468",
    onTimeRate: "99.1%",
    praiseRate: "97%"
  }
};

module.exports = {
  sitters,
  orders,
  pets,
  addresses,
  homeData,
  user,
  workbench
};

