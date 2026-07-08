const express = require("express");
const { z } = require("zod");
const { auth } = require("../../middlewares/auth");
const {
  listOrdersByRole,
  getOrderById,
  quoteOrder,
  createOrder,
  markOrderPaid,
  acceptOrder,
  startOrderService,
  uploadServiceProof,
  submitReview
} = require("../../lib/repository");

const router = express.Router();

const quoteSchema = z.object({
  serviceName: z.string().optional(),
  schedule: z.string().optional(),
  scheduleText: z.string().optional(),
  warmupSelected: z.boolean().optional()
});

const createSchema = z.object({
  serviceName: z.string().optional(),
  schedule: z.string().min(1).optional(),
  scheduleText: z.string().min(1).optional(),
  scheduledStartAt: z.string().optional(),
  scheduledEndAt: z.string().optional(),
  addressId: z.string().optional(),
  addressSummary: z.string().optional(),
  contactName: z.string().optional(),
  contactPhone: z.string().optional(),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
  sitterId: z.string().optional(),
  sitterName: z.string().optional(),
  notes: z.string().optional(),
  petIds: z.array(z.string()).optional(),
  pets: z.array(z.string()).optional(),
  warmupSelected: z.boolean().optional()
});

const startSchema = z.object({
  latitude: z.number(),
  longitude: z.number()
});

const proofSchema = z.object({
  videoUrl: z.string().optional(),
  videoTitle: z.string().optional(),
  videoDuration: z.string().optional(),
  diaryText: z.string().min(1),
  photos: z.array(z.string()).optional()
});

const reviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  content: z.string().min(1)
});

function parseBody(schema, body, res) {
  const parseResult = schema.safeParse(body || {});
  if (!parseResult.success) {
    res.status(400).json({ message: "请求参数不合法", errors: parseResult.error.flatten() });
    return null;
  }
  return parseResult.data;
}

router.get("/list", auth(), async (req, res, next) => {
  try {
    return res.json({
      items: await listOrdersByRole(req.user.role, req.user.userId, req.user.sitterId)
    });
  } catch (error) {
    return next(error);
  }
});

router.get("/:orderId", auth(), async (req, res, next) => {
  try {
    const order = await getOrderById(req.params.orderId);
    if (!order) {
      return res.status(404).json({ message: "订单不存在" });
    }
    return res.json({ order });
  } catch (error) {
    return next(error);
  }
});

router.post("/quote", auth(["customer"]), async (req, res, next) => {
  const payload = parseBody(quoteSchema, req.body, res);
  if (!payload) {
    return undefined;
  }

  try {
    return res.json({ quote: await quoteOrder(payload) });
  } catch (error) {
    return next(error);
  }
});

router.post("/create", auth(["customer"]), async (req, res, next) => {
  const payload = parseBody(createSchema, req.body, res);
  if (!payload) {
    return undefined;
  }

  try {
    const order = await createOrder(payload, req.user.userId);
    return res.status(201).json({ order });
  } catch (error) {
    return next(error);
  }
});

router.post("/:orderId/pay/mock", auth(["customer"]), async (req, res, next) => {
  try {
    return res.json({ order: await markOrderPaid(req.params.orderId, req.user.userId) });
  } catch (error) {
    return next(error);
  }
});

router.post("/:orderId/accept", auth(["sitter_active"]), async (req, res, next) => {
  try {
    return res.json({
      order: await acceptOrder(req.params.orderId, req.user.sitterId, req.user.userId)
    });
  } catch (error) {
    return next(error);
  }
});

router.post("/:orderId/start", auth(["sitter_active"]), async (req, res, next) => {
  const payload = parseBody(startSchema, req.body, res);
  if (!payload) {
    return undefined;
  }

  try {
    return res.json(await startOrderService(req.params.orderId, req.user.sitterId, req.user.userId, payload));
  } catch (error) {
    return next(error);
  }
});

router.post("/:orderId/proofs", auth(["sitter_active"]), async (req, res, next) => {
  const payload = parseBody(proofSchema, req.body, res);
  if (!payload) {
    return undefined;
  }

  try {
    return res.status(201).json({
      order: await uploadServiceProof(req.params.orderId, req.user.sitterId, req.user.userId, payload)
    });
  } catch (error) {
    return next(error);
  }
});

router.post("/:orderId/reviews", auth(["customer"]), async (req, res, next) => {
  const payload = parseBody(reviewSchema, req.body, res);
  if (!payload) {
    return undefined;
  }

  try {
    return res.status(201).json({
      order: await submitReview(req.params.orderId, req.user.userId, payload)
    });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
