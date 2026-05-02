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
  amapWebApiKey: process.env.AMAP_WEB_API_KEY || ""
};

module.exports = env;
