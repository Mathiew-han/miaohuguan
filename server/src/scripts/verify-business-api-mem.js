process.env.USE_PG_MEM = "true";

const path = require("path");
const app = require("../app");
const { close } = require("../lib/db");

function createWxMock(baseUrl) {
  const storage = {};
  return {
    getStorageSync(key) {
      return storage[key];
    },
    setStorageSync(key, value) {
      storage[key] = value;
    },
    removeStorageSync(key) {
      delete storage[key];
    },
    request(options) {
      fetch(options.url.replace("http://localhost:3000", baseUrl), {
        method: options.method || "GET",
        headers: options.header || {},
        body: options.data === undefined ? undefined : JSON.stringify(options.data)
      })
        .then(async (res) => {
          const data = await res.json().catch(() => ({}));
          options.success && options.success({
            statusCode: res.status,
            data
          });
        })
        .catch((error) => {
          options.fail && options.fail(error);
        });
    }
  };
}

async function main() {
  const server = app.listen(0);
  const address = server.address();
  const baseUrl = `http://127.0.0.1:${address.port}`;
  const miniprogramRoot = path.resolve(__dirname, "../../../miniprogram");

  global.wx = createWxMock(baseUrl);
  global.getApp = () => ({
    globalData: {},
    setLoggedIn() {},
    setRole() {}
  });

  try {
    const apiClient = require(path.join(miniprogramRoot, "services/api-client.js"));
    const businessApi = require(path.join(miniprogramRoot, "services/business-api.js"));

    await apiClient.login("customer");
    const profile = await businessApi.fetchProfileViewModel();
    const updated = await businessApi.saveProfile({
      nickname: "业务 API 用户",
      phone: "13800008888",
      intro: "从小程序业务服务层保存。"
    });
    const pet = await businessApi.savePet({
      name: "豆花",
      petType: "cat",
      breed: "狸花猫",
      gender: "母猫",
      weightKg: "3.6",
      tag: "胆小",
      personality: "陌生人进门会先躲起来。"
    });
    const addressItem = await businessApi.saveAddress({
      title: "业务 API 地址",
      baseAddress: "上海市浦东新区花木路 188 弄",
      houseNumber: "12 号 803",
      contactName: "林安然",
      phone: "13800008888",
      contactPhone: "13800008888",
      detail: "上海市浦东新区花木路 188 弄 12 号 803",
      latitude: 31.2218,
      longitude: 121.5564
    });
    const sitters = await businessApi.fetchSitterListViewModel("comprehensive");
    const sitterDetail = await businessApi.fetchSitterDetailViewModel("s1");
    const onboard = await businessApi.submitSitterOnboarding({
      name: "业务喵护官",
      phone: "13800008888",
      serviceArea: "浦东花木路",
      serviceAddress: "上海市浦东新区花木路",
      serviceLatitude: 31.2218,
      serviceLongitude: 121.5564,
      intro: "熟悉上门喂猫、换水、猫砂和视频凭证。",
      avatarUrl: "https://static.example.com/business-avatar.jpg",
      displayPhotos: ["https://static.example.com/business-gallery.jpg"],
      agreementAccepted: true,
      depositAmount: 99
    });

    if (updated.name !== "业务 API 用户") {
      throw new Error("业务服务层未保存用户资料");
    }
    if (pet.name !== "豆花") {
      throw new Error("业务服务层未保存宠物档案");
    }
    if (addressItem.title !== "业务 API 地址") {
      throw new Error("业务服务层未保存地址");
    }
    if (!sitters.sitters.length || sitterDetail.id !== "s1") {
      throw new Error("业务服务层未读取喵护官数据");
    }
    if (!onboard.sitter.id || onboard.profile.role !== "sitter_active") {
      throw new Error("业务服务层喵护官入驻失败");
    }

    console.log(JSON.stringify({
      profileBefore: profile.name,
      profileAfter: updated.name,
      createdPet: pet.name,
      createdAddress: addressItem.title,
      sitterCount: sitters.sitters.length,
      sitterDetail: sitterDetail.name,
      onboardRole: onboard.profile.role,
      onboardSitterId: onboard.sitter.id
    }, null, 2));
  } finally {
    await new Promise((resolve) => server.close(resolve));
    await close();
  }
}

main().catch((error) => {
  console.error("[verify-business-api-mem] failed", error);
  process.exitCode = 1;
});
