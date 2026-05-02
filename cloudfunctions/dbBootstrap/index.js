const cloud = require("wx-server-sdk");
const { users, sitters, orders, pets, addresses } = require("./seed-data");

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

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
    return { name, inserted: 0, skipped: true };
  }

  let inserted = 0;
  for (const row of rows) {
    await col.add({ data: row });
    inserted += 1;
  }

  return { name, inserted, skipped: false };
}

async function uploadSvg(cloudPath, svg) {
  const res = await cloud.uploadFile({
    cloudPath,
    fileContent: Buffer.from(svg, "utf8")
  });
  return res.fileID;
}

async function ensureDefaultAvatarAssets() {
  await ensureCollection("app_meta");
  let current = null;
  try {
    const res = await db.collection("app_meta").doc("avatar_defaults").get();
    current = res.data || null;
  } catch (error) {
    current = null;
  }

  if (current && current.userDefaultFileId && current.sitterDefaultFileId) {
    return current;
  }

  const userDefaultFileId = await uploadSvg("avatars/default/user-anonymous.svg", buildAvatarSvg("匿", "#B89FC9"));
  const sitterDefaultFileId = await uploadSvg("avatars/default/sitter-anonymous.svg", buildAvatarSvg("匿", "#9DB6CC"));
  const doc = {
    _id: "avatar_defaults",
    userDefaultFileId,
    sitterDefaultFileId,
    updatedAt: nowText()
  };

  try {
    await db.collection("app_meta").doc("avatar_defaults").set({ data: doc });
  } catch (error) {
    await db.collection("app_meta").doc("avatar_defaults").update({ data: doc });
  }
  return doc;
}

async function ensureEntityAvatars(collectionName, nameField, fallbackFileId, color) {
  const res = await db.collection(collectionName).get();
  const items = Array.isArray(res.data) ? res.data : [];
  for (const item of items) {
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

exports.main = async () => {
  const result = [];
  const tables = [
    ["users", users],
    ["sitters", sitters],
    ["orders", orders],
    ["pets", pets],
    ["addresses", addresses]
  ];

  for (const [name] of tables) {
    await ensureCollection(name);
  }
  await ensureCollection("app_meta");

  for (const [name, rows] of tables) {
    result.push(await seedCollection(name, rows));
  }

  const defaults = await ensureDefaultAvatarAssets();
  await ensureEntityAvatars("users", "nickname", defaults.userDefaultFileId, "#B89FC9");
  await ensureEntityAvatars("sitters", "name", defaults.sitterDefaultFileId, "#9DB6CC");
  result.push({
    name: "avatar_defaults",
    inserted: 2,
    skipped: false
  });

  return {
    ok: true,
    result
  };
};
