const fs = require("fs");
const path = require("path");
const { query, close } = require("../lib/db");

async function main() {
  const schemaPath = path.resolve(__dirname, "../../sql/schema.sql");
  const schema = fs.readFileSync(schemaPath, "utf8");
  await query(schema);
  console.log("[migrate] schema applied");
}

main()
  .catch((error) => {
    console.error("[migrate] failed", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await close();
  });
