// Creates the FoodVai tables in the database named in .env. Safe to run again.
require("dotenv").config();
const fs = require("fs");
const path = require("path");
const mysql = require("mysql2/promise");
const pool = require("../backend/db");
const { config } = pool;

(async () => {
  let db;
  try {
    const { database, ...server } = config;
    db = await mysql.createConnection({ ...server, multipleStatements: true });
    await db.query("CREATE DATABASE IF NOT EXISTS ?? CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci", [database]);
    await db.query("USE ??", [database]);
    const schema = fs.readFileSync(path.join(__dirname, "../database/foodvai.sql"), "utf8")
      .replace(/CREATE DATABASE[^;]*;/i, "")
      .replace(/^USE [^;]*;/im, "");
    await db.query(schema);
    console.log(`Database "${database}" is ready.`);
  } catch (error) {
    console.error("Database setup failed:", error.message);
    process.exitCode = 1;
  } finally {
    await db?.end();
    await pool.end();
  }
})();
