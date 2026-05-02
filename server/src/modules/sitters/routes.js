const express = require("express");
const { auth } = require("../../middlewares/auth");
const { listPoolOrders, listSitters } = require("../../lib/repository");

const router = express.Router();

router.get("/list", (req, res) => {
  return res.json({ items: listSitters() });
});

router.get("/pool-orders", auth(["sitter_active"]), (req, res) => {
  return res.json({ items: listPoolOrders() });
});

module.exports = router;
