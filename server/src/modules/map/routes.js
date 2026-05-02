const express = require("express");
const { z } = require("zod");
const { buildAmapStaticMapUrl } = require("../../lib/amap-client");

const router = express.Router();

const staticMapSchema = z.object({
  longitude: z.coerce.number().optional(),
  latitude: z.coerce.number().optional(),
  zoom: z.coerce.number().optional(),
  size: z.string().optional(),
  markerLabel: z.string().optional()
});

router.get("/static-map", (req, res) => {
  const parseResult = staticMapSchema.safeParse(req.query);
  if (!parseResult.success) {
    return res.status(400).json({ message: "地图参数不合法", errors: parseResult.error.flatten() });
  }

  const staticMapUrl = buildAmapStaticMapUrl(parseResult.data);
  return res.json({
    staticMapUrl,
    hasKey: Boolean(staticMapUrl)
  });
});

module.exports = router;
