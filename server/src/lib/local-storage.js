const fs = require("fs");
const path = require("path");
const env = require("../config/env");

const SERVER_ROOT = path.resolve(__dirname, "..", "..");

function resolveUploadRoot() {
  const configured = env.uploadDir || "uploads";
  if (path.isAbsolute(configured)) {
    return configured;
  }
  return path.join(SERVER_ROOT, configured);
}

function normalizeRelativeKey(key) {
  return String(key || "")
    .replace(/\\/g, "/")
    .replace(/^\/+/, "")
    .split("/")
    .filter((part) => part && part !== "." && part !== "..")
    .join("/");
}

function buildLocalPublicUrl(key) {
  const cleanKey = normalizeRelativeKey(key);
  const configuredBase = String(env.uploadPublicBaseUrl || "").replace(/\/+$/, "");
  if (configuredBase) {
    return `${configuredBase}/uploads/${cleanKey}`;
  }
  return `/uploads/${cleanKey}`;
}

async function saveUploadBuffer({ key, body }) {
  const cleanKey = normalizeRelativeKey(key);
  if (!cleanKey) {
    throw new Error("Invalid upload key");
  }

  const uploadRoot = resolveUploadRoot();
  const targetPath = path.join(uploadRoot, cleanKey);
  const relativeTarget = path.relative(uploadRoot, targetPath);
  if (relativeTarget.startsWith("..") || path.isAbsolute(relativeTarget)) {
    throw new Error("Upload path escapes upload root");
  }

  await fs.promises.mkdir(path.dirname(targetPath), { recursive: true });
  await fs.promises.writeFile(targetPath, body);

  return {
    key: cleanKey,
    path: targetPath,
    url: buildLocalPublicUrl(cleanKey)
  };
}

module.exports = {
  resolveUploadRoot,
  buildLocalPublicUrl,
  saveUploadBuffer
};
