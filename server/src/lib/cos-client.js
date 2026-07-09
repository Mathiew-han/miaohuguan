const COS = require("cos-nodejs-sdk-v5");
const env = require("../config/env");

let cosClient = null;

function isConfiguredValue(value) {
  const text = String(value || "").trim();
  return Boolean(text) &&
    !text.startsWith("replace-") &&
    !text.includes("example.com");
}

function hasCosConfig() {
  return Boolean(
    isConfiguredValue(env.cosSecretId) &&
      isConfiguredValue(env.cosSecretKey) &&
      isConfiguredValue(env.cosBucket) &&
      isConfiguredValue(env.cosRegion) &&
      isConfiguredValue(env.cosPublicBaseUrl)
  );
}

function getCosClient() {
  if (!hasCosConfig()) {
    throw new Error("COS storage is not configured");
  }

  if (!cosClient) {
    cosClient = new COS({
      SecretId: env.cosSecretId,
      SecretKey: env.cosSecretKey
    });
  }

  return cosClient;
}

function normalizeBaseUrl() {
  return String(env.cosPublicBaseUrl || "").replace(/\/+$/, "");
}

function buildPublicUrl(key) {
  return `${normalizeBaseUrl()}/${String(key || "").replace(/^\/+/, "")}`;
}

function uploadBuffer({ key, body, contentType }) {
  const client = getCosClient();
  return new Promise((resolve, reject) => {
    client.putObject(
      {
        Bucket: env.cosBucket,
        Region: env.cosRegion,
        Key: key,
        Body: body,
        ContentType: contentType,
        CacheControl: "public, max-age=31536000, immutable"
      },
      (error) => {
        if (error) {
          reject(error);
          return;
        }
        resolve({
          key,
          url: buildPublicUrl(key)
        });
      }
    );
  });
}

module.exports = {
  hasCosConfig,
  buildPublicUrl,
  uploadBuffer
};
