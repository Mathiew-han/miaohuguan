process.env.USE_PG_MEM = "true";

const app = require("../app");
const { close } = require("../lib/db");

function request(baseUrl, path, options = {}) {
  return fetch(`${baseUrl}${path}`, {
    method: options.method || "GET",
    headers: {
      "content-type": "application/json",
      ...(options.token ? { Authorization: `Bearer ${options.token}` } : {})
    },
    body: options.body ? JSON.stringify(options.body) : undefined
  }).then(async (res) => {
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const error = new Error(data.message || `HTTP ${res.status}`);
      error.status = res.status;
      error.data = data;
      throw error;
    }
    return data;
  });
}

async function main() {
  const server = app.listen(0);
  const address = server.address();
  const baseUrl = `http://127.0.0.1:${address.port}`;

  try {
    const login = await request(baseUrl, "/api/auth/login", {
      method: "POST",
      body: { code: "verify-profile", role: "customer" }
    });
    const token = login.token;

    const profile = await request(baseUrl, "/api/users/me", { token });
    const updatedProfile = await request(baseUrl, "/api/users/me", {
      method: "PUT",
      token,
      body: {
        nickname: "林安然后端版",
        phone: "13800009999",
        intro: "希望提前确认猫咪饮水和猫砂情况。"
      }
    });

    const pet = await request(baseUrl, "/api/users/me/pets", {
      method: "POST",
      token,
      body: {
        name: "橘子",
        petType: "cat",
        breed: "中华田园猫",
        birthday: "2024-05-01",
        weightKg: "4.2",
        gender: "公猫",
        tag: "亲人",
        personality: "喜欢罐头，开门声会躲起来。"
      }
    });

    const addressItem = await request(baseUrl, "/api/users/me/addresses", {
      method: "POST",
      token,
      body: {
        title: "后端验证地址",
        baseAddress: "上海市浦东新区花木路 188 弄",
        houseNumber: "12 号 803",
        contactName: "林安然",
        contactPhone: "13800009999",
        detail: "上海市浦东新区花木路 188 弄 12 号 803",
        latitude: 31.2218,
        longitude: 121.5564,
        isDefault: true
      }
    });

    const sitterDetail = await request(baseUrl, "/api/sitters/s1");
    const onboard = await request(baseUrl, "/api/sitters/onboarding", {
      method: "POST",
      token,
      body: {
        name: "林安然",
        phone: "13800009999",
        serviceArea: "浦东花木路",
        serviceAddress: "上海市浦东新区花木路",
        serviceLatitude: 31.2218,
        serviceLongitude: 121.5564,
        intro: "养猫多年，熟悉上门喂猫和视频凭证记录。",
        avatarUrl: "https://static.example.com/avatar.jpg",
        displayPhotos: ["https://static.example.com/gallery-1.jpg"],
        agreementAccepted: true,
        depositAmount: 99
      }
    });

    if (updatedProfile.user.nickname !== "林安然后端版") {
      throw new Error("用户资料未写入后端");
    }
    if (!pet.pet || pet.pet.name !== "橘子") {
      throw new Error("宠物档案未写入后端");
    }
    if (!addressItem.address || addressItem.address.title !== "后端验证地址") {
      throw new Error("地址未写入后端");
    }
    if (!sitterDetail.sitter || sitterDetail.sitter.id !== "s1") {
      throw new Error("喵护官详情接口异常");
    }
    if (!onboard.sitter || onboard.profile.role !== "sitter_active" || onboard.deposit.status !== "paid") {
      throw new Error("喵护官入驻未完成真实后端状态写入");
    }

    console.log(JSON.stringify({
      beforeProfile: profile.user.nickname,
      updatedProfile: updatedProfile.user,
      createdPet: pet.pet,
      createdAddress: addressItem.address,
      sitterDetail: {
        id: sitterDetail.sitter.id,
        name: sitterDetail.sitter.name,
        diaryCount: (sitterDetail.sitter.diaryEntries || []).length,
        reviewCount: (sitterDetail.sitter.reviews || []).length
      },
      onboarding: {
        role: onboard.profile.role,
        sitterId: onboard.profile.sitterId,
        depositStatus: onboard.deposit.status,
        tokenIssued: Boolean(onboard.token)
      }
    }, null, 2));
  } finally {
    await new Promise((resolve) => server.close(resolve));
    await close();
  }
}

main().catch((error) => {
  console.error("[verify-profile-sitter-mem] failed", error);
  process.exitCode = 1;
});
