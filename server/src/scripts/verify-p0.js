const app = require("../app");
const env = require("../config/env");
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
    const customerLogin = await request(baseUrl, "/api/auth/login", {
      method: "POST",
      body: { code: "verify-customer", role: "customer" }
    });
    const sitterLogin = await request(baseUrl, "/api/auth/login", {
      method: "POST",
      body: { code: "verify-sitter", role: "sitter_active" }
    });

    const customerToken = customerLogin.token;
    const sitterToken = sitterLogin.token;

    const quote = await request(baseUrl, "/api/orders/quote", {
      method: "POST",
      token: customerToken,
      body: {
        scheduleText: "今天 19:00-20:00",
        warmupSelected: true
      }
    });

    const created = await request(baseUrl, "/api/orders/create", {
      method: "POST",
      token: customerToken,
      body: {
        scheduleText: "今天 19:00-20:00",
        addressId: "a_demo_1",
        petIds: ["p_demo_1"],
        sitterId: "s1",
        notes: "请先换水，再按备注完成上门喂猫。",
        warmupSelected: true
      }
    });

    const orderId = created.order.id;

    const paid = await request(baseUrl, `/api/orders/${orderId}/pay/mock`, {
      method: "POST",
      token: customerToken
    });

    const accepted = await request(baseUrl, `/api/orders/${orderId}/accept`, {
      method: "POST",
      token: sitterToken
    });

    const started = await request(baseUrl, `/api/orders/${orderId}/start`, {
      method: "POST",
      token: sitterToken,
      body: {
        latitude: 31.2218,
        longitude: 121.5564
      }
    });

    const proof = await request(baseUrl, `/api/orders/${orderId}/proofs`, {
      method: "POST",
      token: sitterToken,
      body: {
        videoUrl: "https://static.example.com/proofs/demo-cat-feeding.mp4",
        videoTitle: "上门喂猫服务视频",
        videoDuration: "00:42",
        diaryText: "已完成喂猫、换水、猫砂检查和陪伴互动，猫咪状态稳定。"
      }
    });

    const reviewed = await request(baseUrl, `/api/orders/${orderId}/reviews`, {
      method: "POST",
      token: customerToken,
      body: {
        rating: 5,
        content: "准时上门，视频清楚，猫咪状态很好。"
      }
    });

    const poolCreated = await request(baseUrl, "/api/orders/create", {
      method: "POST",
      token: customerToken,
      body: {
        scheduleText: "明天 10:00-11:00",
        addressId: "a_demo_1",
        petIds: ["p_demo_2"],
        notes: "这单用于验证猫管家待接单池。"
      }
    });

    await request(baseUrl, `/api/orders/${poolCreated.order.id}/pay/mock`, {
      method: "POST",
      token: customerToken
    });

    const sitterPool = await request(baseUrl, "/api/orders/list", {
      token: sitterToken
    });
    const poolVisible = sitterPool.items.some((item) => (
      item.id === poolCreated.order.id &&
      item.statusCode === "PENDING_SITTER_ACCEPT"
    ));
    if (!poolVisible) {
      throw new Error("猫管家待接单池未包含未分配订单");
    }

    const result = {
      serviceName: created.order.serviceName,
      quoteAmount: quote.quote.amount,
      orderId,
      statuses: [
        created.order.statusCode,
        paid.order.statusCode,
        accepted.order.statusCode,
        started.order.statusCode,
        proof.order.statusCode,
        reviewed.order.statusCode
      ],
      checkin: started.checkin,
      finalStatus: reviewed.order.status,
      sitterPoolVisible: poolVisible
    };

    console.log(JSON.stringify(result, null, 2));
  } finally {
    await new Promise((resolve) => server.close(resolve));
    await close();
  }
}

main().catch((error) => {
  console.error("[verify-p0] failed", error);
  process.exitCode = 1;
});
