const path = require("path");
const Database = require("better-sqlite3");
const dbPath = path.join(process.cwd(), "database.db");
const db = new Database(dbPath);
module.exports = {
  path,
  Database,
  dbPath,
  db
};
