process.env.USE_PG_MEM = "true";
process.env.COS_SECRET_ID = "";
process.env.COS_SECRET_KEY = "";
process.env.COS_BUCKET = "";
process.env.COS_REGION = "";
process.env.COS_PUBLIC_BASE_URL = "";
process.env.UPLOAD_DIR = "tmp/verify-avatar-uploads";
process.env.UPLOAD_PUBLIC_BASE_URL = "https://api.miaohuguan.cn";

const fs = require("fs");
const path = require("path");
const app = require("../app");
const db = require("../lib/db");

function request(baseUrl, pathname, options = {}) {
  return fetch(`${baseUrl}${pathname}`, options).then(async (res) => {
    const text = await res.text();
    let data = {};
    try {
      data = text ? JSON.parse(text) : {};
    } catch (error) {
      data = { raw: text };
    }

    if (!res.ok) {
      const detail = typeof data === "object" ? JSON.stringify(data) : String(data);
      throw new Error(`${options.method || "GET"} ${pathname} failed ${res.status}: ${detail}`);
    }

    return data;
  });
}

async function main() {
  const uploadRoot = path.resolve(__dirname, "..", "..", process.env.UPLOAD_DIR);
  await fs.promises.rm(uploadRoot, { recursive: true, force: true });

  const server = app.listen(0);
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  try {
    const login = await request(baseUrl, "/api/auth/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ code: "verify-avatar-user", role: "customer" })
    });

    const png = Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/p9sAAAAASUVORK5CYII=",
      "base64"
    );
    const form = new FormData();
    form.append("targetType", "user");
    form.append("targetId", login.profile.userId);
    form.append("file", new Blob([png], { type: "image/png" }), "avatar.png");

    const uploaded = await request(baseUrl, "/api/media/avatar/upload", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${login.token}`
      },
      body: form
    });

    const url = uploaded.asset && uploaded.asset.url;
    const key = uploaded.asset && uploaded.asset.key;
    if (!url || !url.startsWith("https://api.miaohuguan.cn/uploads/avatars/user/")) {
      throw new Error(`Unexpected avatar URL: ${url}`);
    }

    const savedPath = path.join(uploadRoot, key);
    const stat = await fs.promises.stat(savedPath);
    if (!stat.isFile() || stat.size <= 0) {
      throw new Error("Avatar file was not persisted locally");
    }

    console.log(JSON.stringify({
      avatarUrl: url,
      savedBytes: stat.size
    }, null, 2));
  } finally {
    await new Promise((resolve) => server.close(resolve));
    await db.close();
    await fs.promises.rm(uploadRoot, { recursive: true, force: true });
  }
}

main().catch(async (error) => {
  console.error(error);
  await db.close();
  process.exit(1);
});
