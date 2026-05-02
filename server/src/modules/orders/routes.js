const express = require("express");
const { z } = require("zod");
const { auth } = require("../../middlewares/auth");
const { listOrdersByRole, createOrder, updateOrderStatus } = require("../../lib/repository");

const router = express.Router();

const createSchema = z.object({
  serviceName: z.string().min(1),
  schedule: z.string().min(1),
  addressSummary: z.string().min(1),
  amount: z.number().positive(),
  sitterId: z.string().optional(),
  sitterName: z.string().optional(),
  notes: z.string().optional(),
  pets: z.array(z.string()).optional(),
  priceBreakdown: z.array(z.object({ label: z.string(), value: z.number() })).optional()
});

router.get("/list", auth(), (req, res) => {
  return res.json({
    items: listOrdersByRole(req.user.role, req.user.userId)
  });
});

router.post("/create", auth(["customer"]), (req, res) => {
  const parseResult = createSchema.safeParse(req.body);
  if (!parseResult.success) {
    return res.status(400).json({ message: "订单参数不合法", errors: parseResult.error.flatten() });
  }

  const order = createOrder(parseResult.data);
  return res.status(201).json({ order });
});

router.post("/:orderId/accept", auth(["sitter_active"]), (req, res) => {
  const order = updateOrderStatus(req.params.orderId, "ACCEPTED", "待服务");
  if (!order) {
    return res.status(404).json({ message: "订单不存在" });
  }
  return res.json({ order });
});

module.exports = router;
