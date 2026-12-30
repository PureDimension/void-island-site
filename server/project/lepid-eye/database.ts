import path from "path";
import Database from "better-sqlite3";
const dbPath = path.join(process.cwd(), "database.db");
const db = new Database(dbPath);
export {
  path,
  Database,
  dbPath,
  db
};
