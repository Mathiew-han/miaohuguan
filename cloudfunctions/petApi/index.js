const cloud = require("wx-server-sdk");
const { users, sitters, orders, pets, addresses } = require("./seed-data");

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

function ok(data = {}) {
  return { ok: true, ...data };
}

function fail(message) {
  return { ok: false, message };
}

function nowText() {
  return new Date().toISOString().slice(0, 19).replace("T", " ");
}

function safeInitials(value) {
  const text = String(value || "").trim();
  return text ? text.slice(0, 1) : "匿";
}

function buildAvatarSvg(label, bgColor) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 240 240">
  <rect width="240" height="240" rx="64" ry="64" fill="${bgColor}" />
  <text x="120" y="138" text-anchor="middle" fill="#ffffff" font-size="92" font-weight="700" font-family="Arial, PingFang SC, Microsoft YaHei">${label}</text>
</svg>`;
}

async function ensureCollection(name) {
  try {
    await db.createCollection(name);
  } catch (error) {
    if (!String(error.message || "").includes("already exists")) {
      throw error;
    }
  }
}

async function seedCollection(name, rows) {
  const col = db.collection(name);
  const countRes = await col.count();
  if (countRes.total > 0) {
    return;
  }

  for (const row of rows) {
    await col.add({ data: row });
  }
}

async function uploadSvg(cloudPath, svg) {
  const res = await cloud.uploadFile({
    cloudPath,
    fileContent: Buffer.from(svg, "utf8")
  });
  return res.fileID;
}

async function getMetaDoc() {
  try {
    const res = await db.collection("app_meta").doc("avatar_defaults").get();
    return res.data || null;
  } catch (error) {
    return null;
  }
}

async function setMetaDoc(data) {
  const base = {
    _id: "avatar_defaults",
    ...data,
    updatedAt: nowText()
  };
  try {
    await db.collection("app_meta").doc("avatar_defaults").set({ data: base });
  } catch (error) {
    await db.collection("app_meta").doc("avatar_defaults").update({ data: base });
  }
  return base;
}

async function ensureDefaultAvatarAssets() {
  await ensureCollection("app_meta");
  const current = await getMetaDoc();
  if (current && current.userDefaultFileId && current.sitterDefaultFileId) {
    return current;
  }

  const userDefaultFileId = await uploadSvg("avatars/default/user-anonymous.svg", buildAvatarSvg("匿", "#B89FC9"));
  const sitterDefaultFileId = await uploadSvg("avatars/default/sitter-anonymous.svg", buildAvatarSvg("匿", "#9DB6CC"));

  return setMetaDoc({
    userDefaultFileId,
    sitterDefaultFileId
  });
}

async function ensureEntityAvatars(collectionName, nameField, fallbackFileId, color) {
  const res = await db.collection(collectionName).get();
  const list = Array.isArray(res.data) ? res.data : [];

  for (const item of list) {
    if (item.avatarFileId) {
      continue;
    }
    const label = safeInitials(item.initials || item[nameField] || "匿");
    const cloudPath = `avatars/${collectionName}/${item._id}.svg`;
    let fileId = fallbackFileId;
    try {
      fileId = await uploadSvg(cloudPath, buildAvatarSvg(label, color));
    } catch (error) {
      fileId = fallbackFileId;
    }
    await db.collection(collectionName).doc(item._id).update({
      data: {
        avatarFileId: fileId,
        avatarUpdatedAt: nowText()
      }
    });
  }
}

function withAvatarFallback(record, type, defaults) {
  const fallback = type === "sitter" ? defaults.sitterDefaultFileId : defaults.userDefaultFileId;
  return {
    ...record,
    avatarFileId: record.avatarFileId || fallback,
    avatarUrl: record.avatarFileId || fallback
  };
}

async function ensureSeed() {
  const collections = ["users", "sitters", "orders", "pets", "addresses", "app_meta"];
  for (const name of collections) {
    await ensureCollection(name);
  }
  await seedCollection("users", users);
  await seedCollection("sitters", sitters);
  await seedCollection("orders", orders);
  await seedCollection("pets", pets);
  await seedCollection("addresses", addresses);

  const defaults = await ensureDefaultAvatarAssets();
  await ensureEntityAvatars("users", "nickname", defaults.userDefaultFileId, "#B89FC9");
  await ensureEntityAvatars("sitters", "name", defaults.sitterDefaultFileId, "#9DB6CC");
  return defaults;
}

function parseUser(event) {
  const userId = event.userId || "u_demo";
  const role = event.role || "customer";
  return { userId, role };
}

async function getDefaultAvatars() {
  const defaults = await ensureSeed();
  return ok({
    userDefaultAvatar: defaults.userDefaultFileId,
    sitterDefaultAvatar: defaults.sitterDefaultFileId
  });
}

async function authLogin(event) {
  const defaults = await ensureSeed();
  const role = event.role || "customer";
  const userRes = await db.collection("users").where({ _id: "u_demo" }).get();
  const baseUser = userRes.data[0] || users[0];
  const profile = withAvatarFallback(baseUser, "user", defaults);

  return ok({
    profile: {
      userId: profile._id,
      nickname: profile.nickname,
      initials: profile.initials || safeInitials(profile.nickname),
      role,
      avatarFileId: profile.avatarFileId,
      avatarUrl: profile.avatarUrl
    },
    token: `cloud-token-${Date.now()}`
  });
}

async function getUserProfile(event) {
  const defaults = await ensureSeed();
  const { userId } = parseUser(event);
  const res = await db.collection("users").where({ _id: userId }).get();
  const user = res.data[0] || null;
  return ok({ user: user ? withAvatarFallback(user, "user", defaults) : null });
}

async function listUserPets(event) {
  await ensureSeed();
  const { userId } = parseUser(event);
  const res = await db.collection("pets").where({ userId }).get();
  return ok({ items: res.data });
}

async function listUserAddresses(event) {
  await ensureSeed();
  const { userId } = parseUser(event);
  const res = await db.collection("addresses").where({ userId }).get();
  return ok({ items: res.data });
}

async function listSitters() {
  const defaults = await ensureSeed();
  const res = await db.collection("sitters").get();
  const items = (res.data || []).map((item) => withAvatarFallback(item, "sitter", defaults));
  return ok({ items });
}

async function bindAvatar(event) {
  const defaults = await ensureSeed();
  const targetType = event.targetType;
  const targetId = event.targetId;
  const avatarFileId = event.avatarFileId;

  if (!targetType || !targetId || !avatarFileId) {
    return fail("绑定头像参数不完整");
  }

  const collection = targetType === "sitter" ? "sitters" : "users";
  await db.collection(collection).doc(targetId).update({
    data: {
      avatarFileId,
      avatarUpdatedAt: nowText()
    }
  });

  const res = await db.collection(collection).doc(targetId).get();
  const type = targetType === "sitter" ? "sitter" : "user";
  return ok({
    profile: withAvatarFallback(res.data, type, defaults)
  });
}

async function listOrders(event) {
  await ensureSeed();
  const { userId, role } = parseUser(event);

  let query = db.collection("orders");
  if (role === "customer") {
    query = query.where({ userId });
  }

  const res = await query.orderBy("createdAt", "desc").get();
  return ok({ items: res.data });
}

async function createOrder(event) {
  await ensureSeed();
  const payload = event.payload || {};
  const { userId } = parseUser(event);

  if (!payload.serviceName || !payload.schedule || !payload.addressSummary || !payload.amount) {
    return fail("订单参数不完整");
  }

  const order = {
    _id: `o${Date.now()}`,
    userId,
    status: "待支付",
    statusCode: "PENDING_PAYMENT",
    serviceName: payload.serviceName,
    sitterId: payload.sitterId || "",
    sitterName: payload.sitterName || "待分配",
    schedule: payload.schedule,
    addressSummary: payload.addressSummary,
    amount: payload.amount,
    createdAt: nowText(),
    updatedAt: nowText(),
    pets: payload.pets || [],
    notes: payload.notes || "",
    priceBreakdown: payload.priceBreakdown || [],
    proof: null
  };

  await db.collection("orders").add({ data: order });
  return ok({ order });
}

async function acceptOrder(event) {
  await ensureSeed();
  const orderId = event.orderId;
  if (!orderId) {
    return fail("缺少订单ID");
  }

  await db.collection("orders").where({ _id: orderId }).update({
    data: {
      status: "待服务",
      statusCode: "ACCEPTED",
      updatedAt: nowText()
    }
  });

  const res = await db.collection("orders").where({ _id: orderId }).get();
  return ok({ order: res.data[0] || null });
}

async function listPoolOrders() {
  await ensureSeed();
  const res = await db.collection("orders").where({ statusCode: "PENDING_SITTER_ACCEPT" }).get();
  return ok({ items: res.data });
}

async function adminDashboard() {
  await ensureSeed();
  const poolCount = await db.collection("orders").where({ statusCode: "PENDING_SITTER_ACCEPT" }).count();
  return ok({
    metrics: {
      poolOrderCount: poolCount.total,
      pendingReviewCount: 3,
      pendingSettlementCount: 2
    }
  });
}

async function mapStatic(event) {
  const key = event.amapKey || "";
  const longitude = Number(event.longitude || 121.4737);
  const latitude = Number(event.latitude || 31.2304);
  const zoom = Number(event.zoom || 15);
  const size = event.size || "750*320";
  const markerLabel = encodeURIComponent(event.markerLabel || "宠托师");
  const location = `${longitude},${latitude}`;

  const staticMapUrl = key
    ? `https://restapi.amap.com/v3/staticmap?location=${location}&zoom=${zoom}&size=${size}&markers=mid,0xB89FC9,${markerLabel}:${location}&key=${key}`
    : "";

  return ok({ staticMapUrl, hasKey: Boolean(staticMapUrl) });
}

const handlers = {
  authLogin,
  getUserProfile,
  listUserPets,
  listUserAddresses,
  listSitters,
  listOrders,
  createOrder,
  acceptOrder,
  listPoolOrders,
  adminDashboard,
  mapStatic,
  bindAvatar,
  getDefaultAvatars,
  ensureSeed
};

exports.main = async (event = {}, context) => {
  const action = event.action;
  const handler = handlers[action];

  if (!handler) {
    return fail(`未知 action: ${action || "(empty)"}`);
  }

  try {
    return await handler(event, context);
  } catch (error) {
    return {
      ok: false,
      message: error.message || "云函数执行失败",
      stack: error.stack
    };
  }
};
