const express = require("express");
const { auth } = require("../../middlewares/auth");
const { listPoolOrders } = require("../../lib/repository");

const router = express.Router();

router.get("/dashboard", auth(["sitter_active"]), (req, res) => {
  const poolOrders = listPoolOrders();
  return res.json({
    metrics: {
      poolOrderCount: poolOrders.length,
      pendingReviewCount: 3,
      pendingSettlementCount: 2
    }
  });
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
