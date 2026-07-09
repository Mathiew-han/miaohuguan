const express = require("express");
const cors = require("cors");
const morgan = require("morgan");
const { resolveUploadRoot } = require("./lib/local-storage");

const authRoutes = require("./modules/auth/routes");
const userRoutes = require("./modules/users/routes");
const sitterRoutes = require("./modules/sitters/routes");
const orderRoutes = require("./modules/orders/routes");
const adminRoutes = require("./modules/admin/routes");
const mediaRoutes = require("./modules/media/routes");
const { notFoundHandler, errorHandler } = require("./middlewares/error-handler");

const app = express();

app.use(cors());
app.use(express.json({ limit: "1mb" }));
app.use(morgan("dev"));
app.use("/uploads", express.static(resolveUploadRoot(), {
  fallthrough: false,
  immutable: true,
  maxAge: "365d"
}));

app.get("/health", (req, res) => {
  return res.json({ ok: true, service: "cat-care-api" });
});

app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/sitters", sitterRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/media", mediaRoutes);
app.use("/admin-api", adminRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
