const dotenv = require("dotenv");

dotenv.config();

function toNumber(value, fallback) {
  const num = Number(value);
  return Number.isFinite(num) ? num : fallback;
}

const env = {
  nodeEnv: process.env.NODE_ENV || "development",
  port: toNumber(process.env.PORT, 3000),
  jwtSecret: process.env.JWT_SECRET || "dev-jwt-secret",
  databaseUrl: process.env.DATABASE_URL || "",
  databaseSsl: process.env.DATABASE_SSL === "true",
  usePgMem: process.env.USE_PG_MEM === "true",
  cosSecretId: process.env.COS_SECRET_ID || "",
  cosSecretKey: process.env.COS_SECRET_KEY || "",
  cosBucket: process.env.COS_BUCKET || "",
  cosRegion: process.env.COS_REGION || "",
  cosPublicBaseUrl: process.env.COS_PUBLIC_BASE_URL || "",
  uploadDir: process.env.UPLOAD_DIR || "uploads",
  uploadPublicBaseUrl: process.env.UPLOAD_PUBLIC_BASE_URL || ""
};

module.exports = env;
