const express = require("express");
const { auth } = require("../../middlewares/auth");
const { listPoolOrders } = require("../../lib/repository");

const router = express.Router();

router.get("/dashboard", auth(["sitter_active"]), async (req, res, next) => {
  try {
    const poolOrders = await listPoolOrders(req.user.sitterId);
    return res.json({
      metrics: {
        poolOrderCount: poolOrders.length,
        pendingReviewCount: 0,
        pendingSettlementCount: 0
      }
    });
  } catch (error) {
    return next(error);
  }
});

router.get("/sitter-approvals", auth(["sitter_active"]), (req, res) => {
  return res.json({
    items: [
      { id: "apply_1001", sitterName: "陈牧青", status: "UNDER_REVIEW", submittedAt: "2026-04-23 15:20" },
      { id: "apply_1002", sitterName: "何予白", status: "APPROVED", submittedAt: "2026-04-22 09:11" }
    ]
  });
});

module.exports = router;
