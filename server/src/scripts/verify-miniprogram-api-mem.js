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
    const ordersApi = require(path.join(miniprogramRoot, "services/orders-api.js"));

    const created = await ordersApi.createOrder({
      scheduleText: "今天 19:00-20:00",
      addressId: "a_demo_1",
      petIds: ["p_demo_1"],
      notes: "小程序服务层验证订单",
      warmupSelected: true
    });
    const paid = await ordersApi.mockPayOrder(created.id);
    const workbench = await ordersApi.getSitterWorkbench();
    const poolVisible = workbench.poolOrders.some((item) => item.customerOrderId === created.id);
    if (!poolVisible) {
      throw new Error("小程序服务层未在猫管家订单池看到待接单订单");
    }

    const accepted = await ordersApi.acceptOrder(created.id);
    const started = await ordersApi.startOrder(created.id, {
      latitude: 31.2218,
      longitude: 121.5564
    });
    const proofed = await ordersApi.uploadProof(created.id, {
      videoTitle: "小程序服务层视频凭证",
      videoPath: "https://static.example.com/proofs/miniprogram.mp4",
      videoDuration: "00:36",
      diaryText: "已完成上门喂猫、换水和猫砂检查。"
    });
    const reviewed = await ordersApi.submitReview(created.id, {
      rating: 5,
      content: "小程序服务层评价通过。"
    });
    const detail = await ordersApi.getOrderDetail(created.id);

    console.log(JSON.stringify({
      serviceName: created.serviceName,
      statuses: [
        created.statusCode,
        paid.statusCode,
        accepted.statusCode,
        started.order.statusCode,
        proofed.statusCode,
        reviewed.statusCode
      ],
      poolVisible,
      checkinPassed: started.checkin && started.checkin.passed,
      detailStatus: detail.status,
      detailProofVideoPath: detail.proof && detail.proof.videoPath
    }, null, 2));
  } finally {
    await new Promise((resolve) => server.close(resolve));
    await close();
  }
}

main().catch((error) => {
  console.error("[verify-miniprogram-api-mem] failed", error);
  process.exitCode = 1;
});
