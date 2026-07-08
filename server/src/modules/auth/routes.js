const express = require("express");
const jwt = require("jsonwebtoken");
const { z } = require("zod");
const env = require("../../config/env");
const { auth } = require("../../middlewares/auth");
const { getUserById, getAvatarDefaults } = require("../../lib/repository");

const router = express.Router();

const loginSchema = z.object({
  code: z.string().min(1),
  role: z.enum(["customer", "sitter_pending", "sitter_active"]).default("customer")
});

router.post("/login", async (req, res, next) => {
  const parseResult = loginSchema.safeParse(req.body);
  if (!parseResult.success) {
    return res.status(400).json({ message: "登录参数不合法", errors: parseResult.error.flatten() });
  }

  try {
    const { role } = parseResult.data;
    const userId = role === "sitter_active" ? "u_sitter_demo" : "u_demo";
    const sitterId = role === "sitter_active" ? "s1" : "";
    const user = await getUserById(userId);
    const defaults = await getAvatarDefaults();
    const token = jwt.sign(
      {
        userId,
        role,
        ...(sitterId ? { sitterId } : {})
      },
      env.jwtSecret,
      { expiresIn: "7d" }
    );

    return res.json({
      token,
      profile: {
        userId,
        sitterId,
        nickname: (user && user.nickname) || (role === "sitter_active" ? "林知夏" : "林安然"),
        initials: (user && user.initials) || "林",
        role,
        avatarUrl: (user && user.avatarUrl) || defaults.user || ""
      }
    });
  } catch (error) {
    return next(error);
  }
});

router.get("/profile", auth(), (req, res) => {
  return res.json({ user: req.user });
});

module.exports = router;
