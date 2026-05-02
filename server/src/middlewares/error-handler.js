function notFoundHandler(req, res) {
  return res.status(404).json({ message: "接口不存在" });
}

function errorHandler(error, req, res, next) {
  console.error("[server-error]", error);
  return res.status(500).json({
    message: "服务异常",
    detail: process.env.NODE_ENV === "development" ? error.message : undefined
  });
}

module.exports = {
  notFoundHandler,
  errorHandler
};
