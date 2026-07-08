const { query, transaction } = require("./db");

const CAT_FEEDING_SERVICE_ID = "svc_home_cat_feeding";
const CAT_FEEDING_SERVICE_NAME = "上门喂猫";

const ORDER_STATUS_TEXT = {
  PENDING_PAYMENT: "待支付",
  PENDING_SITTER_ACCEPT: "待接单",
  ACCEPTED: "待服务",
  IN_SERVICE: "服务中",
  COMPLETED: "待评价",
  REVIEWED: "已完成",
  CANCELLED: "已取消",
  REJECTED_BY_SITTER: "已拒单",
  EXPIRED: "已超时",
  REFUND_REQUESTED: "退款中",
  REFUNDED: "已退款"
};

function createId(prefix) {
  const stamp = Date.now().toString(36);
  const random = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${stamp}_${random}`;
}

function yuanToCents(value) {
  return Math.round(Number(value || 0) * 100);
}

function centsToYuan(value) {
  return Number((Number(value || 0) / 100).toFixed(2));
}

function normalizeServiceName() {
  return CAT_FEEDING_SERVICE_NAME;
}

function statusText(statusCode) {
  return ORDER_STATUS_TEXT[statusCode] || statusCode;
}

function nowText(date = new Date()) {
  return date.toISOString().slice(0, 19).replace("T", " ");
}

function toNumber(value, fallback = 0) {
  const num = Number(value);
  return Number.isFinite(num) ? num : fallback;
}

function parseTags(value) {
  if (Array.isArray(value)) {
    return value;
  }
  if (!value) {
    return [];
  }
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    return [];
  }
}

function parseJsonArray(value) {
  if (Array.isArray(value)) {
    return value;
  }
  if (!value) {
    return [];
  }
  if (typeof value === "object") {
    return [];
  }
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    return [];
  }
}

function normalizeDate(value) {
  if (!value) {
    return "";
  }
  if (value instanceof Date) {
    return nowText(value);
  }
  return String(value).replace("T", " ").replace(/\.\d{3}Z$/, "");
}

function normalizeDateOnly(value) {
  if (!value) {
    return "";
  }
  if (value instanceof Date) {
    return value.toISOString().slice(0, 10);
  }
  const text = String(value);
  const matched = text.match(/\d{4}-\d{2}-\d{2}/);
  return matched ? matched[0] : text;
}

function getStartHour(scheduleText) {
  const matched = String(scheduleText || "").match(/(\d{1,2}):\d{2}/);
  return matched ? Number(matched[1]) : null;
}

function buildPriceQuote(payload = {}) {
  const scheduleText = payload.scheduleText || payload.schedule || "";
  const items = [
    {
      label: "基础服务费",
      amountCents: 6800,
      value: 68
    }
  ];
  const startHour = getStartHour(scheduleText);

  if (startHour !== null && startHour >= 19) {
    items.push({
      label: "夜间时段加价",
      amountCents: 2000,
      value: 20
    });
  }

  if (payload.warmupSelected === true) {
    items.push({
      label: "提前上门熟悉",
      amountCents: 5000,
      value: 50
    });
  }

  const amountCents = items.reduce((sum, item) => sum + item.amountCents, 0);
  return {
    serviceSkuId: CAT_FEEDING_SERVICE_ID,
    serviceName: CAT_FEEDING_SERVICE_NAME,
    amountCents,
    amount: centsToYuan(amountCents),
    priceBreakdown: items.map((item) => ({
      label: item.label,
      value: centsToYuan(item.amountCents),
      amountCents: item.amountCents
    }))
  };
}

function formatSitter(row) {
  if (!row) {
    return null;
  }
  return {
    id: row.id,
    userId: row.user_id || "",
    name: row.display_name,
    displayName: row.display_name,
    phone: row.phone || "",
    avatarUrl: row.avatar_url || "",
    bio: row.bio || "",
    status: row.status,
    serviceRadiusMeters: Number(row.service_radius_meters || 0),
    longitude: toNumber(row.longitude),
    latitude: toNumber(row.latitude),
    locationName: row.location_name || "",
    rating: toNumber(row.rating, 5),
    serviceCount: Number(row.service_count || 0),
    praiseCount: Number(row.praise_count || 0),
    distanceKm: 0,
    tags: parseTags(row.tags),
    gallery: parseJsonArray(row.gallery_photos),
    galleryPhotos: parseJsonArray(row.gallery_photos),
    depositStatus: row.deposit_status || "UNPAID",
    depositAmount: centsToYuan(row.deposit_amount_cents || 0),
    depositAmountCents: Number(row.deposit_amount_cents || 0),
    depositPaidAt: normalizeDate(row.deposit_paid_at),
    verified: row.status === "APPROVED",
    intro: row.bio || "",
    summary: row.location_name || "",
    createdAt: normalizeDate(row.created_at),
    updatedAt: normalizeDate(row.updated_at)
  };
}

function formatPet(row) {
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    species: row.species,
    type: row.breed || "",
    breed: row.breed || "",
    age: row.age_text || "",
    birthday: normalizeDateOnly(row.birthday),
    weightKg: row.weight_kg === null || row.weight_kg === undefined ? "" : Number(row.weight_kg),
    gender: row.gender || "",
    personality: row.personality || "",
    tag: parseJsonArray(row.tags)[0] || "",
    tags: parseJsonArray(row.tags),
    photoUrl: row.photo_url || ""
  };
}

function formatAddress(row) {
  return {
    id: row.id,
    userId: row.user_id,
    title: row.title || "",
    contactName: row.contact_name,
    contactPhone: row.contact_phone,
    phone: row.contact_phone,
    contact: `${row.contact_name} ${row.contact_phone}`,
    province: row.province || "",
    city: row.city || "",
    district: row.district || "",
    baseAddress: row.detail,
    houseNumber: "",
    detail: row.detail,
    latitude: row.latitude === null ? null : toNumber(row.latitude),
    longitude: row.longitude === null ? null : toNumber(row.longitude),
    isDefault: Boolean(row.is_default)
  };
}

function formatOrder(row, extras = {}) {
  if (!row) {
    return null;
  }

  const priceBreakdown = (extras.priceItems || []).map((item) => ({
    id: item.id,
    label: item.label,
    value: centsToYuan(item.amount_cents),
    amountCents: Number(item.amount_cents || 0)
  }));
  const addressSnapshot = row.address_snapshot || {};
  const petSnapshot = Array.isArray(row.pet_snapshot) ? row.pet_snapshot : [];

  return {
    id: row.id,
    customerId: row.customer_id,
    userId: row.customer_id,
    sitterId: row.sitter_id || "",
    sitterName: extras.sitterName || row.sitter_name || "",
    serviceSkuId: row.service_sku_id,
    serviceName: normalizeServiceName(row.service_name),
    status: row.status_text,
    statusCode: row.status_code,
    schedule: row.schedule_text,
    scheduledStartAt: normalizeDate(row.scheduled_start_at),
    scheduledEndAt: normalizeDate(row.scheduled_end_at),
    addressSummary: addressSnapshot.detail || row.address_summary || "",
    addressSnapshot,
    petSnapshot,
    pets: petSnapshot.map((item) => item.name).filter(Boolean),
    notes: row.notes || "",
    amount: centsToYuan(row.amount_cents),
    amountCents: Number(row.amount_cents || 0),
    paymentStatus: row.payment_status,
    createdAt: normalizeDate(row.created_at),
    updatedAt: normalizeDate(row.updated_at),
    acceptedAt: normalizeDate(row.accepted_at),
    startedAt: normalizeDate(row.started_at),
    completedAt: normalizeDate(row.completed_at),
    reviewedAt: normalizeDate(row.reviewed_at),
    priceBreakdown,
    proof: extras.proof || null,
    review: extras.review || null
  };
}

async function getUserById(userId) {
  const res = await query("select * from users where id = $1", [userId]);
  const user = res.rows[0];
  if (!user) {
    return null;
  }
  return {
    id: user.id,
    userId: user.id,
    nickname: user.nickname,
    phone: user.phone || "",
    role: user.role,
    avatarUrl: user.avatar_url || "",
    intro: user.intro || "",
    initials: String(user.nickname || "").slice(0, 1) || "匿",
    createdAt: normalizeDate(user.created_at)
  };
}

async function getSitterById(sitterId) {
  const res = await query("select * from sitters where id = $1", [sitterId]);
  return formatSitter(res.rows[0] || null);
}

async function getSitterDetailById(sitterId) {
  const sitterRes = await query("select * from sitters where id = $1", [sitterId]);
  const sitter = formatSitter(sitterRes.rows[0] || null);
  if (!sitter) {
    return null;
  }

  const diaryRes = await query(
    `select
       sp.id,
       sp.video_url,
       sp.video_title,
       sp.video_duration,
       sp.diary_text,
       sp.created_at,
       o.service_name,
       o.pet_snapshot,
       o.address_snapshot
     from service_proofs sp
     join orders o on o.id = sp.order_id
     where sp.sitter_id = $1
     order by sp.created_at desc
     limit 10`,
    [sitterId]
  );
  const reviewRes = await query(
    `select r.id, r.rating, r.content, r.created_at, u.nickname
     from reviews r
     join users u on u.id = r.customer_id
     where r.sitter_id = $1
     order by r.created_at desc
     limit 10`,
    [sitterId]
  );

  return {
    ...sitter,
    diaryEntries: diaryRes.rows.map((row) => {
      const pets = Array.isArray(row.pet_snapshot) ? row.pet_snapshot : [];
      const address = row.address_snapshot || {};
      return {
        id: row.id,
        time: normalizeDate(row.created_at),
        text: row.diary_text || "本次服务已完成，照护过程已由喵护官记录。",
        videoTitle: row.video_title || "服务视频",
        videoPath: row.video_url || "",
        videoUrl: row.video_url || "",
        videoDuration: row.video_duration || "",
        serviceName: normalizeServiceName(row.service_name),
        petsText: pets.map((item) => item.name).filter(Boolean).join("、"),
        addressSummary: address.detail || ""
      };
    }),
    reviews: reviewRes.rows.map((row) => ({
      id: row.id,
      user: row.nickname || "匿名家长",
      rating: Number(row.rating || 5),
      text: row.content || "服务认真，反馈及时。",
      createdAt: normalizeDate(row.created_at)
    }))
  };
}

async function getSitterByUserId(userId) {
  const res = await query("select * from sitters where user_id = $1", [userId]);
  return formatSitter(res.rows[0] || null);
}

async function listPetsByUser(userId) {
  const res = await query("select * from pets where user_id = $1 order by created_at asc", [userId]);
  return res.rows.map(formatPet);
}

async function listAddressesByUser(userId) {
  const res = await query("select * from addresses where user_id = $1 order by is_default desc, created_at asc", [userId]);
  return res.rows.map(formatAddress);
}

async function listSitters() {
  const res = await query("select * from sitters where status = 'APPROVED' order by praise_count desc, service_count desc");
  return res.rows.map(formatSitter);
}

async function updateUserProfile(userId, payload = {}) {
  const current = await getUserById(userId);
  if (!current) {
    throw Object.assign(new Error("用户不存在"), { statusCode: 404 });
  }

  const res = await query(
    `update users set
      nickname = $2,
      phone = $3,
      intro = $4,
      avatar_url = $5,
      updated_at = now()
    where id = $1
    returning *`,
    [
      userId,
      payload.nickname || current.nickname,
      payload.phone === undefined ? current.phone : payload.phone || "",
      payload.intro === undefined ? current.intro : payload.intro || "",
      payload.avatarUrl === undefined ? current.avatarUrl : payload.avatarUrl || ""
    ]
  );
  return getUserById(res.rows[0].id);
}

async function createPetForUser(userId, payload = {}) {
  const id = createId("pet");
  const tags = [];
  if (payload.tag) {
    tags.push(payload.tag);
  }
  if (Array.isArray(payload.tags)) {
    tags.push(...payload.tags.filter(Boolean));
  }

  const res = await query(
    `insert into pets (
      id, user_id, name, species, breed, age_text, birthday, weight_kg,
      gender, personality, tags, photo_url
    ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
    returning *`,
    [
      id,
      userId,
      payload.name,
      payload.species || payload.petType || "cat",
      payload.breed || "",
      payload.ageText || payload.age || "",
      payload.birthday || null,
      payload.weightKg === undefined || payload.weightKg === "" ? null : Number(payload.weightKg),
      payload.gender || "",
      payload.personality || payload.tag || "",
      JSON.stringify([...new Set(tags)]),
      payload.photoUrl || ""
    ]
  );
  return formatPet(res.rows[0]);
}

async function updatePetForUser(userId, petId, payload = {}) {
  const currentRes = await query("select * from pets where id = $1 and user_id = $2", [petId, userId]);
  const current = currentRes.rows[0];
  if (!current) {
    throw Object.assign(new Error("宠物档案不存在或不属于当前用户"), { statusCode: 404 });
  }

  const currentPet = formatPet(current);
  const tags = payload.tags || (payload.tag ? [payload.tag] : currentPet.tags);
  const res = await query(
    `update pets set
      name = $3,
      species = $4,
      breed = $5,
      age_text = $6,
      birthday = $7,
      weight_kg = $8,
      gender = $9,
      personality = $10,
      tags = $11,
      photo_url = $12,
      updated_at = now()
    where id = $1 and user_id = $2
    returning *`,
    [
      petId,
      userId,
      payload.name || currentPet.name,
      payload.species || payload.petType || currentPet.species || "cat",
      payload.breed === undefined ? currentPet.breed : payload.breed || "",
      payload.ageText || payload.age || currentPet.age || "",
      payload.birthday === undefined ? currentPet.birthday || null : payload.birthday || null,
      payload.weightKg === undefined || payload.weightKg === "" ? currentPet.weightKg || null : Number(payload.weightKg),
      payload.gender === undefined ? currentPet.gender : payload.gender || "",
      payload.personality === undefined ? currentPet.personality : payload.personality || payload.tag || "",
      JSON.stringify(Array.isArray(tags) ? tags.filter(Boolean) : []),
      payload.photoUrl === undefined ? currentPet.photoUrl : payload.photoUrl || ""
    ]
  );
  return formatPet(res.rows[0]);
}

async function createAddressForUser(userId, payload = {}) {
  const addresses = await listAddressesByUser(userId);
  const shouldSetDefault = payload.isDefault === true || addresses.length === 0;
  const id = createId("addr");
  const detail = payload.detail || [payload.baseAddress, payload.houseNumber].filter(Boolean).join(" ");
  const title = payload.title || payload.locationName || payload.baseAddress || "服务地址";
  if (!detail) {
    throw Object.assign(new Error("请填写服务地址"), { statusCode: 400 });
  }

  return transaction(async (client) => {
    if (shouldSetDefault) {
      await client.query("update addresses set is_default = false, updated_at = now() where user_id = $1", [userId]);
    }

    const res = await client.query(
      `insert into addresses (
        id, user_id, title, contact_name, contact_phone, province, city, district,
        detail, latitude, longitude, is_default
      ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
      returning *`,
      [
        id,
        userId,
        title,
        payload.contactName,
        payload.contactPhone || payload.phone,
        payload.province || "",
        payload.city || "",
        payload.district || "",
        detail,
        payload.latitude === undefined || payload.latitude === "" ? null : Number(payload.latitude),
        payload.longitude === undefined || payload.longitude === "" ? null : Number(payload.longitude),
        shouldSetDefault
      ]
    );
    return formatAddress(res.rows[0]);
  });
}

async function getOrderPriceItems(orderId, client = { query }) {
  const res = await client.query("select * from order_price_items where order_id = $1 order by sort_order asc", [orderId]);
  return res.rows;
}

async function getOrderProof(orderId, client = { query }) {
  const res = await client.query("select * from service_proofs where order_id = $1 order by created_at desc limit 1", [orderId]);
  const proof = res.rows[0];
  if (!proof) {
    return null;
  }
  return {
    id: proof.id,
    videoUrl: proof.video_url || "",
    videoTitle: proof.video_title || "",
    videoDuration: proof.video_duration || "",
    photos: Array.isArray(proof.photos) ? proof.photos : [],
    diaryText: proof.diary_text,
    note: proof.diary_text,
    createdAt: normalizeDate(proof.created_at)
  };
}

async function getOrderReview(orderId, client = { query }) {
  const res = await client.query("select * from reviews where order_id = $1 order by created_at desc limit 1", [orderId]);
  const review = res.rows[0];
  if (!review) {
    return null;
  }
  return {
    id: review.id,
    rating: Number(review.rating),
    content: review.content,
    createdAt: normalizeDate(review.created_at)
  };
}

async function hydrateOrder(row, client = { query }) {
  if (!row) {
    return null;
  }
  const [priceItems, proof, review, sitter] = await Promise.all([
    getOrderPriceItems(row.id, client),
    getOrderProof(row.id, client),
    getOrderReview(row.id, client),
    row.sitter_id ? client.query("select display_name from sitters where id = $1", [row.sitter_id]) : Promise.resolve({ rows: [] })
  ]);
  return formatOrder(row, {
    priceItems,
    proof,
    review,
    sitterName: sitter.rows[0] ? sitter.rows[0].display_name : ""
  });
}

async function getOrderById(orderId) {
  const res = await query("select * from orders where id = $1", [orderId]);
  return hydrateOrder(res.rows[0] || null);
}

async function listOrdersByRole(role, userId, sitterId = "") {
  let res;
  if (role === "sitter_active") {
    const resolvedSitterId = sitterId || (await getSitterByUserId(userId))?.id || "";
    res = await query(
      `select * from orders
       where (
         status_code = 'PENDING_SITTER_ACCEPT'
         and (sitter_id is null or sitter_id = $1)
       ) or sitter_id = $1
       order by created_at desc`,
      [resolvedSitterId]
    );
  } else {
    res = await query(
      "select * from orders where customer_id = $1 order by created_at desc",
      [userId]
    );
  }

  return Promise.all(res.rows.map((row) => hydrateOrder(row)));
}

async function buildAddressSnapshot(userId, payload) {
  if (payload.addressId) {
    const res = await query("select * from addresses where id = $1 and user_id = $2", [payload.addressId, userId]);
    if (!res.rows[0]) {
      throw Object.assign(new Error("地址不存在或不属于当前用户"), { statusCode: 404 });
    }
    return formatAddress(res.rows[0]);
  }

  if (payload.addressSummary) {
    return {
      id: "",
      title: "",
      contactName: payload.contactName || "",
      contactPhone: payload.contactPhone || "",
      detail: payload.addressSummary,
      latitude: payload.latitude === undefined ? null : toNumber(payload.latitude),
      longitude: payload.longitude === undefined ? null : toNumber(payload.longitude),
      isDefault: false
    };
  }

  const addresses = await listAddressesByUser(userId);
  if (!addresses.length) {
    throw Object.assign(new Error("请先添加服务地址"), { statusCode: 400 });
  }
  return addresses.find((item) => item.isDefault) || addresses[0];
}

async function buildPetSnapshot(userId, payload) {
  if (Array.isArray(payload.petIds) && payload.petIds.length) {
    const placeholders = payload.petIds.map((item, index) => `$${index + 2}`).join(", ");
    const res = await query(
      `select * from pets where user_id = $1 and id in (${placeholders}) order by created_at asc`,
      [userId, ...payload.petIds]
    );
    if (res.rows.length !== payload.petIds.length) {
      throw Object.assign(new Error("部分宠物档案不存在或不属于当前用户"), { statusCode: 404 });
    }
    return res.rows.map(formatPet);
  }

  if (Array.isArray(payload.pets) && payload.pets.length) {
    return payload.pets.map((name) => ({
      id: "",
      name,
      species: "cat",
      breed: "",
      age: "",
      gender: "",
      personality: ""
    }));
  }

  const pets = await listPetsByUser(userId);
  if (!pets.length) {
    throw Object.assign(new Error("请先添加猫咪档案"), { statusCode: 400 });
  }
  return [pets[0]];
}

async function quoteOrder(payload = {}) {
  return buildPriceQuote(payload);
}

async function createOrder(payload = {}, userId = "u_demo") {
  const sitterId = payload.sitterId || "";
  const sitter = sitterId ? await getSitterById(sitterId) : null;
  if (sitterId && !sitter) {
    throw Object.assign(new Error("喵护官不存在"), { statusCode: 404 });
  }

  const [addressSnapshot, petSnapshot] = await Promise.all([
    buildAddressSnapshot(userId, payload),
    buildPetSnapshot(userId, payload)
  ]);
  const quote = buildPriceQuote(payload);
  const orderId = createId("ord");
  const scheduleText = payload.scheduleText || payload.schedule || "";

  return transaction(async (client) => {
    const insert = await client.query(
      `insert into orders (
        id,
        customer_id,
        sitter_id,
        service_sku_id,
        service_name,
        status_code,
        status_text,
        scheduled_start_at,
        scheduled_end_at,
        schedule_text,
        address_snapshot,
        pet_snapshot,
        notes,
        amount_cents,
        payment_status
      ) values (
        $1,$2,$3,$4,$5,'PENDING_PAYMENT',$6,$7,$8,$9,$10,$11,$12,$13,'UNPAID'
      ) returning *`,
      [
        orderId,
        userId,
        sitterId || null,
        CAT_FEEDING_SERVICE_ID,
        CAT_FEEDING_SERVICE_NAME,
        statusText("PENDING_PAYMENT"),
        payload.scheduledStartAt || null,
        payload.scheduledEndAt || null,
        scheduleText,
        JSON.stringify(addressSnapshot),
        JSON.stringify(petSnapshot),
        payload.notes || "",
        quote.amountCents
      ]
    );

    for (const [index, item] of quote.priceBreakdown.entries()) {
      await client.query(
        "insert into order_price_items (id, order_id, label, amount_cents, sort_order) values ($1,$2,$3,$4,$5)",
        [createId("opi"), orderId, item.label, item.amountCents, index]
      );
    }

    await appendStatusLog(client, {
      orderId,
      fromStatus: null,
      toStatus: "PENDING_PAYMENT",
      actorType: "customer",
      actorId: userId,
      note: "顾客创建上门喂猫订单"
    });

    return hydrateOrder(insert.rows[0], client);
  });
}

async function appendStatusLog(client, payload) {
  await client.query(
    `insert into order_status_logs (
      id, order_id, from_status, to_status, actor_type, actor_id, note
    ) values ($1,$2,$3,$4,$5,$6,$7)`,
    [
      createId("osl"),
      payload.orderId,
      payload.fromStatus || null,
      payload.toStatus,
      payload.actorType,
      payload.actorId || null,
      payload.note || ""
    ]
  );
}

async function transitionOrder(client, order, nextStatus, actor, fields = {}, note = "") {
  if (order.status_code === nextStatus) {
    return order;
  }

  const nextText = statusText(nextStatus);
  const updatePairs = [
    "status_code = $2",
    "status_text = $3",
    "updated_at = now()"
  ];
  const values = [order.id, nextStatus, nextText];
  let paramIndex = values.length + 1;

  for (const [field, value] of Object.entries(fields)) {
    updatePairs.push(`${field} = $${paramIndex}`);
    values.push(value);
    paramIndex += 1;
  }

  const res = await client.query(
    `update orders set ${updatePairs.join(", ")} where id = $1 returning *`,
    values
  );

  await appendStatusLog(client, {
    orderId: order.id,
    fromStatus: order.status_code,
    toStatus: nextStatus,
    actorType: actor.type,
    actorId: actor.id,
    note
  });

  return res.rows[0];
}

function assertStatus(order, expected) {
  if (!order || order.status_code !== expected) {
    throw Object.assign(new Error(`当前订单状态不允许该操作，需要 ${expected}`), { statusCode: 409 });
  }
}

async function markOrderPaid(orderId, userId = "u_demo") {
  return transaction(async (client) => {
    const res = await client.query("select * from orders where id = $1 for update", [orderId]);
    const order = res.rows[0];
    if (!order) {
      throw Object.assign(new Error("订单不存在"), { statusCode: 404 });
    }
    if (order.customer_id !== userId) {
      throw Object.assign(new Error("不能支付其他用户的订单"), { statusCode: 403 });
    }
    assertStatus(order, "PENDING_PAYMENT");

    await client.query(
      "insert into payments (id, order_id, user_id, amount_cents, status, transaction_no, paid_at) values ($1,$2,$3,$4,'PAID',$5,now())",
      [createId("pay"), order.id, userId, order.amount_cents, createId("mock_tx")]
    );
    await client.query(
      "update orders set payment_status = 'PAID', updated_at = now() where id = $1",
      [order.id]
    );

    const next = await transitionOrder(
      client,
      order,
      "PENDING_SITTER_ACCEPT",
      { type: "customer", id: userId },
      {},
      "模拟微信支付成功，订单进入待接单"
    );
    return hydrateOrder(next, client);
  });
}

async function acceptOrder(orderId, sitterId, userId = "") {
  return transaction(async (client) => {
    const res = await client.query("select * from orders where id = $1 for update", [orderId]);
    const order = res.rows[0];
    if (!order) {
      throw Object.assign(new Error("订单不存在"), { statusCode: 404 });
    }
    assertStatus(order, "PENDING_SITTER_ACCEPT");
    if (order.sitter_id && order.sitter_id !== sitterId) {
      throw Object.assign(new Error("该订单已指定其他喵护官"), { statusCode: 403 });
    }

    const next = await transitionOrder(
      client,
      order,
      "ACCEPTED",
      { type: "sitter", id: userId || sitterId },
      {
        sitter_id: sitterId,
        accepted_at: new Date()
      },
      "喵护官接单"
    );
    return hydrateOrder(next, client);
  });
}

async function updateOrderStatus(orderId, statusCode, status) {
  return transaction(async (client) => {
    const res = await client.query("select * from orders where id = $1 for update", [orderId]);
    const order = res.rows[0];
    if (!order) {
      return null;
    }
    const next = await transitionOrder(
      client,
      order,
      statusCode,
      { type: "system", id: "legacy" },
      {},
      status || statusText(statusCode)
    );
    return hydrateOrder(next, client);
  });
}

function toRadians(value) {
  return (Number(value) * Math.PI) / 180;
}

function distanceMeters(from, to) {
  const earthRadius = 6371000;
  const fromLat = toRadians(from.latitude);
  const toLat = toRadians(to.latitude);
  const deltaLat = toRadians(to.latitude - from.latitude);
  const deltaLng = toRadians(to.longitude - from.longitude);
  const a =
    Math.sin(deltaLat / 2) * Math.sin(deltaLat / 2) +
    Math.cos(fromLat) * Math.cos(toLat) * Math.sin(deltaLng / 2) * Math.sin(deltaLng / 2);
  return Math.round(earthRadius * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

async function startOrderService(orderId, sitterId, userId, location) {
  return transaction(async (client) => {
    const res = await client.query("select * from orders where id = $1 for update", [orderId]);
    const order = res.rows[0];
    if (!order) {
      throw Object.assign(new Error("订单不存在"), { statusCode: 404 });
    }
    assertStatus(order, "ACCEPTED");
    if (order.sitter_id !== sitterId) {
      throw Object.assign(new Error("只能开始自己的订单"), { statusCode: 403 });
    }

    const sitterRes = await client.query("select * from sitters where id = $1", [sitterId]);
    const sitter = sitterRes.rows[0];
    const target = order.address_snapshot || {};
    if (target.latitude === null || target.longitude === null || target.latitude === undefined || target.longitude === undefined) {
      throw Object.assign(new Error("订单缺少服务地址坐标，无法开始服务"), { statusCode: 422 });
    }

    const distance = distanceMeters(
      { latitude: Number(location.latitude), longitude: Number(location.longitude) },
      { latitude: Number(target.latitude), longitude: Number(target.longitude) }
    );
    const radius = Number(sitter.service_radius_meters || 1000);
    const passed = distance <= radius;

    await client.query(
      `insert into service_checkins (
        id, order_id, sitter_id, latitude, longitude, distance_meters, allowed_radius_meters, passed
      ) values ($1,$2,$3,$4,$5,$6,$7,$8)`,
      [createId("chk"), orderId, sitterId, location.latitude, location.longitude, distance, radius, passed]
    );

    if (!passed) {
      throw Object.assign(new Error(`当前位置距离服务地址约 ${distance} 米，超过允许范围 ${radius} 米`), {
        statusCode: 422,
        details: { distanceMeters: distance, allowedRadiusMeters: radius }
      });
    }

    const next = await transitionOrder(
      client,
      order,
      "IN_SERVICE",
      { type: "sitter", id: userId || sitterId },
      { started_at: new Date() },
      `定位校验通过，距离约 ${distance} 米`
    );
    const hydrated = await hydrateOrder(next, client);
    return {
      order: hydrated,
      checkin: {
        distanceMeters: distance,
        allowedRadiusMeters: radius,
        passed
      }
    };
  });
}

async function uploadServiceProof(orderId, sitterId, userId, payload) {
  return transaction(async (client) => {
    const res = await client.query("select * from orders where id = $1 for update", [orderId]);
    const order = res.rows[0];
    if (!order) {
      throw Object.assign(new Error("订单不存在"), { statusCode: 404 });
    }
    assertStatus(order, "IN_SERVICE");
    if (order.sitter_id !== sitterId) {
      throw Object.assign(new Error("只能提交自己的订单凭证"), { statusCode: 403 });
    }

    const proofId = createId("prf");
    await client.query(
      `insert into service_proofs (
        id, order_id, sitter_id, video_url, video_title, video_duration, diary_text, photos
      ) values ($1,$2,$3,$4,$5,$6,$7,$8)`,
      [
        proofId,
        orderId,
        sitterId,
        payload.videoUrl || "",
        payload.videoTitle || "服务视频凭证",
        payload.videoDuration || "",
        payload.diaryText,
        JSON.stringify(Array.isArray(payload.photos) ? payload.photos : [])
      ]
    );

    const next = await transitionOrder(
      client,
      order,
      "COMPLETED",
      { type: "sitter", id: userId || sitterId },
      {
        proof_uploaded_at: new Date(),
        completed_at: new Date()
      },
      "喵护官提交服务视频与宠托日记"
    );
    return hydrateOrder(next, client);
  });
}

async function submitReview(orderId, userId, payload) {
  return transaction(async (client) => {
    const res = await client.query("select * from orders where id = $1 for update", [orderId]);
    const order = res.rows[0];
    if (!order) {
      throw Object.assign(new Error("订单不存在"), { statusCode: 404 });
    }
    assertStatus(order, "COMPLETED");
    if (order.customer_id !== userId) {
      throw Object.assign(new Error("不能评价其他用户的订单"), { statusCode: 403 });
    }

    await client.query(
      "insert into reviews (id, order_id, customer_id, sitter_id, rating, content) values ($1,$2,$3,$4,$5,$6)",
      [createId("rev"), orderId, userId, order.sitter_id, payload.rating, payload.content]
    );

    const next = await transitionOrder(
      client,
      order,
      "REVIEWED",
      { type: "customer", id: userId },
      { reviewed_at: new Date() },
      "顾客提交评价"
    );

    const ratingRes = await client.query("select avg(rating) as avg_rating from reviews where sitter_id = $1", [order.sitter_id]);
    const avgRating = Number(ratingRes.rows[0] ? ratingRes.rows[0].avg_rating : payload.rating);
    await client.query(
      `update sitters set
        service_count = service_count + 1,
        praise_count = praise_count + case when $2 >= 5 then 1 else 0 end,
        rating = $3,
        updated_at = now()
      where id = $1`,
      [order.sitter_id, payload.rating, Number(avgRating.toFixed(1))]
    );

    return hydrateOrder(next, client);
  });
}

async function onboardSitter(userId, payload = {}) {
  const amountCents = yuanToCents(payload.depositAmount || 99);
  return transaction(async (client) => {
    const userRes = await client.query("select * from users where id = $1 for update", [userId]);
    const user = userRes.rows[0];
    if (!user) {
      throw Object.assign(new Error("用户不存在"), { statusCode: 404 });
    }

    const existingRes = await client.query("select * from sitters where user_id = $1 for update", [userId]);
    const existing = existingRes.rows[0];
    const sitterId = existing ? existing.id : createId("sit");
    const displayPhotos = Array.isArray(payload.displayPhotos) ? payload.displayPhotos.slice(0, 5) : [];
    const displayName = payload.name || payload.displayName || user.nickname;

    let sitterRow;
    if (existing) {
      const res = await client.query(
        `update sitters set
          display_name = $2,
          phone = $3,
          avatar_url = $4,
          bio = $5,
          status = 'APPROVED',
          longitude = $6,
          latitude = $7,
          location_name = $8,
          tags = $9,
          gallery_photos = $10,
          deposit_status = 'PAID',
          deposit_amount_cents = $11,
          deposit_paid_at = now(),
          updated_at = now()
        where id = $1
        returning *`,
        [
          sitterId,
          displayName,
          payload.phone,
          payload.avatarUrl || existing.avatar_url || "",
          payload.intro,
          payload.serviceLongitude === undefined ? existing.longitude : Number(payload.serviceLongitude || 0),
          payload.serviceLatitude === undefined ? existing.latitude : Number(payload.serviceLatitude || 0),
          payload.serviceArea || existing.location_name || "",
          JSON.stringify(["实名认证", "押金已托管", "视频存证"]),
          JSON.stringify(displayPhotos),
          amountCents
        ]
      );
      sitterRow = res.rows[0];
    } else {
      const res = await client.query(
        `insert into sitters (
          id, user_id, display_name, phone, avatar_url, bio, status,
          service_radius_meters, longitude, latitude, location_name,
          rating, service_count, praise_count, tags, gallery_photos,
          deposit_status, deposit_amount_cents, deposit_paid_at
        ) values (
          $1,$2,$3,$4,$5,$6,'APPROVED',
          1000,$7,$8,$9,
          5.0,0,0,$10,$11,
          'PAID',$12,now()
        )
        returning *`,
        [
          sitterId,
          userId,
          displayName,
          payload.phone,
          payload.avatarUrl || "",
          payload.intro,
          Number(payload.serviceLongitude || 0),
          Number(payload.serviceLatitude || 0),
          payload.serviceArea || "",
          JSON.stringify(["实名认证", "押金已托管", "视频存证"]),
          JSON.stringify(displayPhotos),
          amountCents
        ]
      );
      sitterRow = res.rows[0];
    }

    const applicationId = createId("app");
    await client.query(
      `insert into sitter_applications (
        id, user_id, sitter_id, real_name, phone, service_area, service_address,
        latitude, longitude, intro, avatar_url, display_photos,
        agreement_accepted, status, reviewed_at
      ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,'APPROVED',now())`,
      [
        applicationId,
        userId,
        sitterId,
        displayName,
        payload.phone,
        payload.serviceArea || "",
        payload.serviceAddress || payload.serviceArea || "",
        payload.serviceLatitude === undefined ? null : Number(payload.serviceLatitude || 0),
        payload.serviceLongitude === undefined ? null : Number(payload.serviceLongitude || 0),
        payload.intro,
        payload.avatarUrl || "",
        JSON.stringify(displayPhotos),
        payload.agreementAccepted === true
      ]
    );

    const depositRes = await client.query("select id from sitter_deposits where sitter_id = $1 for update", [sitterId]);
    if (depositRes.rows[0]) {
      await client.query(
        `update sitter_deposits set
          amount_cents = $2,
          status = 'PAID',
          paid_at = now(),
          refunded_at = null,
          updated_at = now()
        where sitter_id = $1`,
        [sitterId, amountCents]
      );
    } else {
      await client.query(
        `insert into sitter_deposits (id, sitter_id, user_id, amount_cents, status, paid_at)
         values ($1,$2,$3,$4,'PAID',now())`,
        [createId("dep"), sitterId, userId, amountCents]
      );
    }

    await client.query(
      `update users set
        nickname = $2,
        phone = $3,
        role = 'sitter_active',
        avatar_url = $4,
        intro = $5,
        updated_at = now()
      where id = $1`,
      [userId, user.nickname || displayName, payload.phone, payload.avatarUrl || user.avatar_url || "", payload.intro]
    );

    return {
      sitter: formatSitter(sitterRow),
      applicationId,
      deposit: {
        amount: centsToYuan(amountCents),
        amountCents,
        amountText: `¥${centsToYuan(amountCents)}`,
        status: "paid",
        statusText: "已托管",
        paidAt: normalizeDate(new Date())
      }
    };
  });
}

async function listPoolOrders(sitterId = "") {
  const params = ["PENDING_SITTER_ACCEPT"];
  let sql = "select * from orders where status_code = $1";
  if (sitterId) {
    sql += " and (sitter_id is null or sitter_id = $2)";
    params.push(sitterId);
  }
  sql += " order by created_at asc";
  const res = await query(sql, params);
  return Promise.all(res.rows.map((row) => hydrateOrder(row)));
}

async function getAvatarDefaults() {
  const res = await query("select value from app_meta where key = 'avatar_defaults'");
  return res.rows[0] ? res.rows[0].value : { user: "", sitter: "" };
}

async function setAvatarDefaults(payload) {
  await query(
    `insert into app_meta (key, value, updated_at)
      values ('avatar_defaults', $1, now())
      on conflict (key) do update set value = excluded.value, updated_at = now()`,
    [JSON.stringify(payload || {})]
  );
  return getAvatarDefaults();
}

async function updateUserAvatar(userId, avatarUrl) {
  const res = await query(
    "update users set avatar_url = $2, updated_at = now() where id = $1 returning *",
    [userId, avatarUrl || ""]
  );
  return getUserById(res.rows[0] ? res.rows[0].id : "");
}

async function updateSitterAvatar(sitterId, avatarUrl) {
  const res = await query(
    "update sitters set avatar_url = $2, updated_at = now() where id = $1 returning *",
    [sitterId, avatarUrl || ""]
  );
  return formatSitter(res.rows[0] || null);
}

module.exports = {
  CAT_FEEDING_SERVICE_ID,
  CAT_FEEDING_SERVICE_NAME,
  getUserById,
  updateUserProfile,
  createPetForUser,
  updatePetForUser,
  createAddressForUser,
  getSitterByUserId,
  getSitterDetailById,
  listOrdersByRole,
  getOrderById,
  quoteOrder,
  createOrder,
  markOrderPaid,
  acceptOrder,
  updateOrderStatus,
  startOrderService,
  uploadServiceProof,
  submitReview,
  listPoolOrders,
  listSitters,
  listPetsByUser,
  listAddressesByUser,
  getAvatarDefaults,
  setAvatarDefaults,
  updateUserAvatar,
  updateSitterAvatar,
  onboardSitter
};
