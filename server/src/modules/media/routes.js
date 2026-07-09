const crypto = require("crypto");
const path = require("path");
const express = require("express");
const { z } = require("zod");
const { auth } = require("../../middlewares/auth");
const { uploadBuffer, hasCosConfig } = require("../../lib/cos-client");
const { saveUploadBuffer } = require("../../lib/local-storage");
const { parseMultipart } = require("../../lib/upload");
const {
  getAvatarDefaults,
  setAvatarDefaults,
  updateUserAvatar,
  updateSitterAvatar
} = require("../../lib/repository");

const router = express.Router();

const defaultsSchema = z.object({
  user: z.string().url().optional(),
  sitter: z.string().url().optional()
});

const TARGET_ROLE_MAP = {
  user: ["customer", "sitter_pending", "sitter_active"],
  sitter: ["sitter_pending", "sitter_active"]
};

const MIME_EXT_MAP = {
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/png": "png",
  "image/webp": "webp"
};

function ensureCanUpload(targetType, sessionUser, targetId) {
  const allowedRoles = TARGET_ROLE_MAP[targetType] || [];
  if (!allowedRoles.includes(sessionUser.role)) {
    return "当前角色无权上传该头像";
  }

  if (targetType === "user" && sessionUser.userId !== targetId) {
    return "不能为其他用户上传头像";
  }

  if (targetType === "sitter" && !(sessionUser.role || "").startsWith("sitter")) {
    return "当前账号不是宠托师";
  }

  return "";
}

function extFromUpload(file) {
  const mimeExt = MIME_EXT_MAP[file.mimeType];
  if (mimeExt) {
    return mimeExt;
  }

  const rawExt = path.extname(file.filename || "").replace(".", "").toLowerCase();
  if (["jpg", "jpeg", "png", "webp"].includes(rawExt)) {
    return rawExt === "jpeg" ? "jpg" : rawExt;
  }

  return "";
}

function buildAvatarKey(targetType, targetId, ext) {
  const stamp = Date.now();
  const random = crypto.randomBytes(6).toString("hex");
  return `avatars/${targetType}/${targetId}/${stamp}_${random}.${ext}`;
}

router.get("/avatar-defaults", async (req, res, next) => {
  try {
    return res.json({ defaults: await getAvatarDefaults() });
  } catch (error) {
    return next(error);
  }
});

router.put("/avatar-defaults", auth(["sitter_active"]), async (req, res, next) => {
  const parseResult = defaultsSchema.safeParse(req.body || {});
  if (!parseResult.success) {
    return res.status(400).json({ message: "默认头像参数不合法", errors: parseResult.error.flatten() });
  }

  try {
    return res.json({
      defaults: await setAvatarDefaults(parseResult.data)
    });
  } catch (error) {
    return next(error);
  }
});

router.post("/avatar/upload", auth(), async (req, res, next) => {
  try {
    const { fields, file } = await parseMultipart(req, { maxFileSize: 2 * 1024 * 1024 });
    const targetType = String(fields.targetType || "").trim();
    const targetId = String(fields.targetId || "").trim();

    if (!["user", "sitter"].includes(targetType) || !targetId) {
      return res.status(400).json({ message: "targetType 或 targetId 不合法" });
    }

    const permissionError = ensureCanUpload(targetType, req.user, targetId);
    if (permissionError) {
      return res.status(403).json({ message: permissionError });
    }

    const ext = extFromUpload(file);
    if (!ext) {
      return res.status(400).json({ message: "仅支持 jpg/png/webp 图片" });
    }

    const key = buildAvatarKey(targetType, targetId, ext);
    const uploaded = hasCosConfig()
      ? await uploadBuffer({
          key,
          body: file.buffer,
          contentType: file.mimeType || "application/octet-stream"
        })
      : await saveUploadBuffer({
          key,
          body: file.buffer,
          contentType: file.mimeType || "application/octet-stream"
        });

    const profile =
      targetType === "user"
        ? await updateUserAvatar(targetId, uploaded.url)
        : await updateSitterAvatar(targetId, uploaded.url);

    if (!profile) {
      return res.status(404).json({ message: "目标资料不存在" });
    }

    return res.status(201).json({
      profile,
      asset: {
        key: uploaded.key,
        url: uploaded.url
      }
    });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
