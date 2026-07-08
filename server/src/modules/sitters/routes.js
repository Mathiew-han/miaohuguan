const express = require("express");
const jwt = require("jsonwebtoken");
const { z } = require("zod");
const { auth } = require("../../middlewares/auth");
const env = require("../../config/env");
const {
  listPoolOrders,
  listSitters,
  getSitterDetailById,
  getSitterByUserId,
  onboardSitter,
  getAvatarDefaults,
  getUserById
} = require("../../lib/repository");

const router = express.Router();

const onboardingSchema = z.object({
  name: z.string().trim().min(1).max(64),
  phone: z.string().trim().min(1).max(20),
  serviceArea: z.string().trim().min(1).max(128),
  serviceAddress: z.string().trim().max(500).optional(),
  serviceLatitude: z.union([z.number(), z.string()]).optional(),
  serviceLongitude: z.union([z.number(), z.string()]).optional(),
  intro: z.string().trim().min(1).max(500),
  avatarUrl: z.string().trim().optional(),
  displayPhotos: z.array(z.string()).optional(),
  agreementAccepted: z.boolean(),
  depositAmount: z.number().optional()
});

function parseBody(schema, body, res) {
  const parseResult = schema.safeParse(body || {});
  if (!parseResult.success) {
    res.status(400).json({ message: "请求参数不合法", errors: parseResult.error.flatten() });
    return null;
  }
  return parseResult.data;
}

router.get("/list", async (req, res, next) => {
  try {
    const defaults = await getAvatarDefaults();
    const items = (await listSitters()).map((item) => ({
      ...item,
      avatarUrl: item.avatarUrl || defaults.sitter || ""
    }));
    return res.json({ items });
  } catch (error) {
    return next(error);
  }
});

router.get("/me", auth(["sitter_active", "sitter_pending"]), async (req, res, next) => {
  try {
    const sitter = await getSitterByUserId(req.user.userId);
    if (!sitter) {
      return res.status(404).json({ message: "喵护官资料不存在" });
    }
    const defaults = await getAvatarDefaults();
    return res.json({
      sitter: {
        ...sitter,
        avatarUrl: sitter.avatarUrl || defaults.sitter || ""
      }
    });
  } catch (error) {
    return next(error);
  }
});

router.post("/onboarding", auth(), async (req, res, next) => {
  const payload = parseBody(onboardingSchema, req.body, res);
  if (!payload) {
    return undefined;
  }

  if (!payload.agreementAccepted) {
    return res.status(400).json({ message: "请先同意喵护官入驻协议" });
  }

  try {
    const result = await onboardSitter(req.user.userId, payload);
    const user = await getUserById(req.user.userId);
    const token = jwt.sign(
      {
        userId: req.user.userId,
        role: "sitter_active",
        sitterId: result.sitter.id
      },
      env.jwtSecret,
      { expiresIn: "7d" }
    );
    return res.status(201).json({
      token,
      profile: {
        userId: req.user.userId,
        sitterId: result.sitter.id,
        nickname: user ? user.nickname : payload.name,
        initials: String((user && user.nickname) || payload.name || "").slice(0, 1) || "喵",
        role: "sitter_active",
        avatarUrl: (user && user.avatarUrl) || result.sitter.avatarUrl || ""
      },
      sitter: result.sitter,
      deposit: result.deposit,
      applicationId: result.applicationId
    });
  } catch (error) {
    return next(error);
  }
});

router.get("/pool-orders", auth(["sitter_active"]), async (req, res, next) => {
  try {
    return res.json({ items: await listPoolOrders(req.user.sitterId) });
  } catch (error) {
    return next(error);
  }
});

router.get("/:sitterId", async (req, res, next) => {
  try {
    const sitter = await getSitterDetailById(req.params.sitterId);
    if (!sitter) {
      return res.status(404).json({ message: "喵护官不存在" });
    }
    const defaults = await getAvatarDefaults();
    return res.json({
      sitter: {
        ...sitter,
        avatarUrl: sitter.avatarUrl || defaults.sitter || ""
      }
    });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
