const Busboy = require("busboy");

function parseMultipart(req, { maxFileSize = 2 * 1024 * 1024 } = {}) {
  return new Promise((resolve, reject) => {
    const contentType = req.headers["content-type"] || "";
    if (!contentType.includes("multipart/form-data")) {
      reject(new Error("Request content-type must be multipart/form-data"));
      return;
    }

    const busboy = Busboy({
      headers: req.headers,
      limits: {
        files: 1,
        fileSize: maxFileSize
      }
    });

    const fields = {};
    let file = null;
    let hasFile = false;
    let failed = false;

    busboy.on("field", (name, value) => {
      fields[name] = value;
    });

    busboy.on("file", (name, stream, info) => {
      hasFile = true;
      const chunks = [];
      let total = 0;

      stream.on("data", (chunk) => {
        total += chunk.length;
        chunks.push(chunk);
      });

      stream.on("limit", () => {
        failed = true;
        reject(new Error("Uploaded file exceeds size limit"));
      });

      stream.on("end", () => {
        file = {
          fieldName: name,
          filename: info.filename,
          mimeType: info.mimeType,
          encoding: info.encoding,
          size: total,
          buffer: Buffer.concat(chunks)
        };
      });
    });

    busboy.on("error", reject);

    busboy.on("finish", () => {
      if (failed) {
        return;
      }

      if (!hasFile || !file) {
        reject(new Error("No file uploaded"));
        return;
      }
      resolve({ fields, file });
    });

    req.pipe(busboy);
  });
}

module.exports = {
  parseMultipart
};
