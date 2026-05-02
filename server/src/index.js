const app = require("./app");
const env = require("./config/env");

app.listen(env.port, () => {
  console.log(`[cat-care-api] listening on http://localhost:${env.port}`);
});
