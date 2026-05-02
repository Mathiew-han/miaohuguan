const jwt = require("jsonwebtoken");
const env = require("../config/env");

function auth(requiredRoles = []) {
  return (req, res, next) => {
    const authHeader = req.headers.authorization || "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";

    if (!token) {
      return res.status(401).json({ message: "未登录或令牌缺失" });
    }

    try {
      const payload = jwt.verify(token, env.jwtSecret);
      req.user = payload;

      if (requiredRoles.length > 0 && !requiredRoles.includes(payload.role)) {
        return res.status(403).json({ message: "无权限访问" });
      }

      return next();
    } catch (error) {
      return res.status(401).json({ message: "令牌无效或已过期" });
    }
  };
}

module.exports = {
  auth
};
