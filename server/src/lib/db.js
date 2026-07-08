const fs = require("fs");
const path = require("path");
const { Pool } = require("pg");
const env = require("../config/env");

let pool = null;
let memDb = null;
let memSchemaReady = false;

function normalizeSqlForPgMem(sql) {
  return sql
    .replace(/create\s+(unique\s+)?index if not exists [^;]+;/gi, "")
    .replace(/alter table if exists [^;]+;/gi, "")
    .replace(/create table if not exists ([\s\S]*?)\);/gi, (match) => match.replace(/timestamptz/gi, "timestamp"));
}

function ensurePgMemPool() {
  if (!pool) {
    const { newDb } = require("pg-mem");
    memDb = newDb({ autoCreateForeignKeyIndices: true });
    memDb.public.registerFunction({
      name: "now",
      returns: "timestamp",
      implementation: () => new Date()
    });
    const adapters = memDb.adapters.createPg();
    pool = new adapters.Pool();
  }

  return pool;
}

async function ensurePgMemSchema() {
  if (memSchemaReady) {
    return;
  }
  ensurePgMemPool();
  const schemaPath = path.resolve(__dirname, "../../sql/schema.sql");
  const schema = normalizeSqlForPgMem(fs.readFileSync(schemaPath, "utf8"));
  await pool.query(schema);
  memSchemaReady = true;
}

function ensurePool() {
  if (env.usePgMem) {
    return ensurePgMemPool();
  }

  if (!env.databaseUrl) {
    throw new Error("DATABASE_URL 未配置，无法连接 PostgreSQL");
  }

  if (!pool) {
    pool = new Pool({
      connectionString: env.databaseUrl,
      ssl: env.databaseSsl ? { rejectUnauthorized: false } : false
    });
  }

  return pool;
}

async function query(text, params = []) {
  if (env.usePgMem) {
    await ensurePgMemSchema();
  }
  return ensurePool().query(text, params);
}

async function transaction(callback) {
  if (env.usePgMem) {
    await ensurePgMemSchema();
  }
  const client = await ensurePool().connect();
  try {
    await client.query("begin");
    const result = await callback(client);
    await client.query("commit");
    return result;
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
  }
}

async function close() {
  if (pool) {
    await pool.end();
    pool = null;
    memDb = null;
    memSchemaReady = false;
  }
}

module.exports = {
  query,
  transaction,
  close
};
