const express = require("express");
const { auth } = require("../../middlewares/auth");
const { getUserById, listAddressesByUser, listPetsByUser } = require("../../lib/repository");

const router = express.Router();

router.get("/me", auth(), (req, res) => {
  const user = getUserById(req.user.userId);
  if (!user) {
    return res.status(404).json({ message: "用户不存在" });
  }
  return res.json({ user });
});

router.get("/me/addresses", auth(), (req, res) => {
  return res.json({ items: listAddressesByUser(req.user.userId) });
});

router.get("/me/pets", auth(), (req, res) => {
  return res.json({ items: listPetsByUser(req.user.userId) });
});

module.exports = router;
