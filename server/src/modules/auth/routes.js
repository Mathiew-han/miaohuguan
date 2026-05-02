const express = require("express");
const jwt = require("jsonwebtoken");
const { z } = require("zod");
const env = require("../../config/env");
const { auth } = require("../../middlewares/auth");

const router = express.Router();

const loginSchema = z.object({
  code: z.string().min(1),
  role: z.enum(["customer", "sitter_pending", "sitter_active"]).default("customer")
});

router.post("/login", (req, res) => {
  const parseResult = loginSchema.safeParse(req.body);
  if (!parseResult.success) {
    return res.status(400).json({ message: "登录参数不合法", errors: parseResult.error.flatten() });
  }

  const { role } = parseResult.data;
  const token = jwt.sign(
    {
      userId: "u_demo",
      role
    },
    env.jwtSecret,
    { expiresIn: "7d" }
  );

  return res.json({
    token,
    profile: {
      userId: "u_demo",
      nickname: "林安然",
      role
    }
  });
});

router.get("/profile", auth(), (req, res) => {
  return res.json({ user: req.user });
});

module.exports = router;
