const express = require("express");
const { z } = require("zod");
const { auth } = require("../../middlewares/auth");
const {
  getUserById,
  updateUserProfile,
  listAddressesByUser,
  listPetsByUser,
  createPetForUser,
  updatePetForUser,
  createAddressForUser,
  getAvatarDefaults
} = require("../../lib/repository");

const router = express.Router();

const profileSchema = z.object({
  nickname: z.string().trim().min(1).max(64).optional(),
  phone: z.string().trim().max(20).optional(),
  intro: z.string().trim().max(140).optional(),
  avatarUrl: z.string().trim().optional()
});

const petSchema = z.object({
  name: z.string().trim().min(1).max(64),
  species: z.string().trim().max(32).optional(),
  petType: z.string().trim().max(32).optional(),
  breed: z.string().trim().max(64).optional(),
  age: z.string().trim().max(32).optional(),
  ageText: z.string().trim().max(32).optional(),
  birthday: z.string().trim().optional(),
  weightKg: z.union([z.number(), z.string()]).optional(),
  gender: z.string().trim().max(32).optional(),
  personality: z.string().trim().max(500).optional(),
  tag: z.string().trim().max(64).optional(),
  tags: z.array(z.string()).optional(),
  photoUrl: z.string().trim().optional()
});

const addressSchema = z.object({
  title: z.string().trim().max(64).optional(),
  baseAddress: z.string().trim().max(256).optional(),
  houseNumber: z.string().trim().max(128).optional(),
  contactName: z.string().trim().min(1).max(64),
  contactPhone: z.string().trim().max(20).optional(),
  phone: z.string().trim().max(20).optional(),
  province: z.string().trim().max(64).optional(),
  city: z.string().trim().max(64).optional(),
  district: z.string().trim().max(64).optional(),
  detail: z.string().trim().max(500).optional(),
  latitude: z.union([z.number(), z.string()]).optional(),
  longitude: z.union([z.number(), z.string()]).optional(),
  isDefault: z.boolean().optional()
});

function parseBody(schema, body, res) {
  const parseResult = schema.safeParse(body || {});
  if (!parseResult.success) {
    res.status(400).json({ message: "请求参数不合法", errors: parseResult.error.flatten() });
    return null;
  }
  return parseResult.data;
}

router.get("/me", auth(), async (req, res, next) => {
  try {
    const user = await getUserById(req.user.userId);
    if (!user) {
      return res.status(404).json({ message: "用户不存在" });
    }

    const defaults = await getAvatarDefaults();
    return res.json({
      user: {
        ...user,
        avatarUrl: user.avatarUrl || defaults.user || ""
      }
    });
  } catch (error) {
    return next(error);
  }
});

router.put("/me", auth(), async (req, res, next) => {
  const payload = parseBody(profileSchema, req.body, res);
  if (!payload) {
    return undefined;
  }

  try {
    const user = await updateUserProfile(req.user.userId, payload);
    const defaults = await getAvatarDefaults();
    return res.json({
      user: {
        ...user,
        avatarUrl: user.avatarUrl || defaults.user || ""
      }
    });
  } catch (error) {
    return next(error);
  }
});

router.get("/me/addresses", auth(), async (req, res, next) => {
  try {
    return res.json({ items: await listAddressesByUser(req.user.userId) });
  } catch (error) {
    return next(error);
  }
});

router.post("/me/addresses", auth(), async (req, res, next) => {
  const payload = parseBody(addressSchema, req.body, res);
  if (!payload) {
    return undefined;
  }

  try {
    return res.status(201).json({ address: await createAddressForUser(req.user.userId, payload) });
  } catch (error) {
    return next(error);
  }
});

router.get("/me/pets", auth(), async (req, res, next) => {
  try {
    return res.json({ items: await listPetsByUser(req.user.userId) });
  } catch (error) {
    return next(error);
  }
});

router.post("/me/pets", auth(), async (req, res, next) => {
  const payload = parseBody(petSchema, req.body, res);
  if (!payload) {
    return undefined;
  }

  try {
    return res.status(201).json({ pet: await createPetForUser(req.user.userId, payload) });
  } catch (error) {
    return next(error);
  }
});

router.put("/me/pets/:petId", auth(), async (req, res, next) => {
  const payload = parseBody(petSchema.partial(), req.body, res);
  if (!payload) {
    return undefined;
  }

  try {
    return res.json({ pet: await updatePetForUser(req.user.userId, req.params.petId, payload) });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
