const mysql = require("mysql2/promise");

const host = process.env.DB_HOST || "localhost";
// Hosted databases such as TiDB Cloud only accept encrypted connections.
const useSsl = process.env.DB_SSL === "true" || host.endsWith(".tidbcloud.com");

const config = {
  host,
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "foodvai",
  ssl: useSsl ? { minVersion: "TLSv1.2", rejectUnauthorized: true } : undefined,
  timezone: "+06:00", // Bangladesh time
  // A MySQL 8 server on your own computer usually has no TLS; this lets password login work there.
  allowPublicKeyRetrieval: ["localhost", "127.0.0.1"].includes(host)
};

const pool = mysql.createPool({
  ...config,
  waitForConnections: true,
  connectionLimit: 5,
  maxIdle: 2,
  idleTimeout: 30000,
  queueLimit: 0
});

// Make NOW() and CURDATE() use Bangladesh time too.
pool.on("connection", connection => connection.query("SET time_zone = '+06:00'"));

module.exports = pool;
module.exports.config = config;
