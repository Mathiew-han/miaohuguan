function notFoundHandler(req, res) {
  return res.status(404).json({ message: "接口不存在" });
}

function errorHandler(error, req, res, next) {
  console.error("[server-error]", error);
  return res.status(error.statusCode || 500).json({
    message: error.statusCode ? error.message : "服务异常",
    detail: process.env.NODE_ENV === "development" ? error.message : undefined,
    ...(error.details ? { details: error.details } : {})
  });
}

module.exports = {
  notFoundHandler,
  errorHandler
};
