import type { Column } from "./types";
import {
  db
} from "./database";
import {
  EVENT_COLOR_FALLBACKS,
  PLAN_COLOR_FALLBACKS
} from "./records";
let initialized = false;
function initLepidEyeDatabase() {
  if (initialized) return;
  db.exec(`
    CREATE TABLE IF NOT EXISTS lepid_eye_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      major_category TEXT NOT NULL,
      minor_category TEXT NOT NULL,
      task_name TEXT NOT NULL,
      start_at TEXT NOT NULL,
      end_at TEXT NOT NULL,
      repeat_type TEXT NOT NULL DEFAULT 'none',
      repeat_until TEXT,
      nature TEXT NOT NULL,
      permission_level INTEGER NOT NULL DEFAULT 0,
      color TEXT DEFAULT '',
      note TEXT DEFAULT '',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS lepid_eye_plans (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      major_category TEXT NOT NULL,
      minor_category TEXT NOT NULL,
      task_name TEXT NOT NULL,
      start_date TEXT NOT NULL,
      expected_due_date TEXT,
      completed_at TEXT,
      permission_level INTEGER NOT NULL DEFAULT 0,
      color TEXT DEFAULT '',
      note TEXT DEFAULT '',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS lepid_eye_plan_nodes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      plan_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      node_date TEXT NOT NULL,
      progress_value INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'active',
      note TEXT DEFAULT '',
      sort_order INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY(plan_id) REFERENCES lepid_eye_plans(id)
    );

    CREATE TABLE IF NOT EXISTS lepid_eye_account_roles (
      account_id TEXT PRIMARY KEY,
      role TEXT NOT NULL CHECK(role IN ('low','medium','high','creator'))
    );
  `);
  db.exec("DROP TABLE IF EXISTS lepid_eye_plan_logs");
  ensureColumn("lepid_eye_events", "color", "TEXT DEFAULT ''");
  ensureColumn("lepid_eye_plans", "color", "TEXT DEFAULT ''");
  ensureColumn("lepid_eye_plans", "completed_at", "TEXT");
  migratePlansTable();
  migratePlanNodesTable();
  backfillMissingPlanNodesFromLegacySnapshot();
  db.prepare(`
      UPDATE lepid_eye_events
      SET color = CASE nature
        WHEN 'core' THEN ?
        WHEN 'support' THEN ?
        ELSE ?
      END
      WHERE color IS NULL OR color = ''
    `).run(EVENT_COLOR_FALLBACKS.core, EVENT_COLOR_FALLBACKS.support, EVENT_COLOR_FALLBACKS.non_core);
  db.prepare(`
      UPDATE lepid_eye_plans
      SET color = ?
      WHERE color IS NULL OR color = ''
    `).run(PLAN_COLOR_FALLBACKS.active);
  db.exec(`
    CREATE INDEX IF NOT EXISTS lepidPlanNodesByDate ON lepid_eye_plan_nodes(plan_id, node_date, sort_order, id);
    CREATE INDEX IF NOT EXISTS lepidEventStart ON lepid_eye_events(datetime(start_at));
    CREATE INDEX IF NOT EXISTS lepidEventEnd ON lepid_eye_events(datetime(end_at));
  `);
  initialized = true;
}
function ensureColumn(tableName: string, columnName: string, columnDef: string) {
  const columns = db.prepare<[], Column>(`PRAGMA table_info(${tableName})`).all();
  const exists = columns.some(column => column.name === columnName);
  if (!exists) {
    db.exec(`ALTER TABLE ${tableName} ADD COLUMN ${columnName} ${columnDef}`);
  }
}
function hasLegacyPlanSnapshot() {
  return Boolean(db.prepare("SELECT 1 FROM sqlite_temp_master WHERE type = 'table' AND name = 'lepid_eye_plan_legacy_snapshot'").get());
}
function stageLegacyPlanSnapshot() {
  db.exec("DROP TABLE IF EXISTS temp.lepid_eye_plan_legacy_snapshot");
  db.exec(`
    CREATE TEMP TABLE lepid_eye_plan_legacy_snapshot AS
    SELECT
      id AS plan_id,
      task_name AS title,
      start_date AS node_date,
      progress AS progress_value,
      status,
      COALESCE(note, '') AS note
    FROM lepid_eye_plans
  `);
}
function backfillMissingPlanNodesFromLegacySnapshot() {
  if (!hasLegacyPlanSnapshot()) return;
  db.exec(`
    INSERT INTO lepid_eye_plan_nodes (
      plan_id,
      title,
      node_date,
      progress_value,
      status,
      note,
      sort_order
    )
    SELECT
      snapshot.plan_id,
      snapshot.title,
      snapshot.node_date,
      MIN(100, MAX(0, COALESCE(snapshot.progress_value, 0))),
      CASE
        WHEN snapshot.status IN ('primary', 'active', 'inactive', 'done', 'abandoned') THEN snapshot.status
        ELSE 'active'
      END,
      snapshot.note,
      0
    FROM lepid_eye_plan_legacy_snapshot snapshot
    WHERE NOT EXISTS (
      SELECT 1
      FROM lepid_eye_plan_nodes nodes
      WHERE nodes.plan_id = snapshot.plan_id
    )
  `);
  db.exec("DROP TABLE IF EXISTS temp.lepid_eye_plan_legacy_snapshot");
}
function migratePlansTable() {
  const columns = db.prepare<[], Column>("PRAGMA table_info(lepid_eye_plans)").all();
  const hasStatus = columns.some(column => column.name === "status");
  const hasProgress = columns.some(column => column.name === "progress");
  if (!hasStatus && !hasProgress) return;
  db.exec("PRAGMA foreign_keys = OFF");
  try {
    stageLegacyPlanSnapshot();
    db.exec(`
      CREATE TABLE IF NOT EXISTS lepid_eye_plans_next (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        major_category TEXT NOT NULL,
        minor_category TEXT NOT NULL,
        task_name TEXT NOT NULL,
        start_date TEXT NOT NULL,
        expected_due_date TEXT,
        completed_at TEXT,
        permission_level INTEGER NOT NULL DEFAULT 0,
        color TEXT DEFAULT '',
        note TEXT DEFAULT '',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);
    db.exec("DELETE FROM lepid_eye_plans_next");
    db.exec(`
      INSERT INTO lepid_eye_plans_next (
        id,
        major_category,
        minor_category,
        task_name,
        start_date,
        expected_due_date,
        completed_at,
        permission_level,
        color,
        note,
        created_at,
        updated_at
      )
      SELECT
        id,
        major_category,
        minor_category,
        task_name,
        start_date,
        expected_due_date,
        CASE
          WHEN status IN ('done', 'abandoned') AND (completed_at IS NULL OR completed_at = '') THEN COALESCE(expected_due_date, start_date)
          ELSE completed_at
        END,
        permission_level,
        COALESCE(color, ''),
        COALESCE(note, ''),
        COALESCE(created_at, CURRENT_TIMESTAMP),
        COALESCE(updated_at, CURRENT_TIMESTAMP)
      FROM lepid_eye_plans
    `);
    db.exec("DROP TABLE lepid_eye_plans");
    db.exec("ALTER TABLE lepid_eye_plans_next RENAME TO lepid_eye_plans");
  } finally {
    db.exec("PRAGMA foreign_keys = ON");
  }
}
function migratePlanNodesTable() {
  const columns = db.prepare<[], Column>("PRAGMA table_info(lepid_eye_plan_nodes)").all();
  const hasStatus = columns.some(column => column.name === "status");
  const hasImportanceDelta = columns.some(column => column.name === "importance_delta");
  if (hasStatus && !hasImportanceDelta) return;
  const tx = db.transaction(() => {
    db.exec(`
      CREATE TABLE IF NOT EXISTS lepid_eye_plan_nodes_next (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        plan_id INTEGER NOT NULL,
        title TEXT NOT NULL,
        node_date TEXT NOT NULL,
        progress_value INTEGER NOT NULL DEFAULT 0,
        status TEXT NOT NULL DEFAULT 'active',
        note TEXT DEFAULT '',
        sort_order INTEGER NOT NULL DEFAULT 0,
        FOREIGN KEY(plan_id) REFERENCES lepid_eye_plans(id)
      )
    `);
    db.exec("DELETE FROM lepid_eye_plan_nodes_next");
    if (columns.length) {
      db.exec(`
        INSERT INTO lepid_eye_plan_nodes_next (
          id,
          plan_id,
          title,
          node_date,
          progress_value,
          status,
          note,
          sort_order
        )
        SELECT
          n.id,
          n.plan_id,
          n.title,
          n.node_date,
          n.progress_value,
          CASE
            WHEN COALESCE(n.importance_delta, 0) > 0 THEN 'primary'
            WHEN COALESCE(n.importance_delta, 0) < 0 THEN 'inactive'
            ELSE 'active'
          END,
          COALESCE(n.note, ''),
          COALESCE(n.sort_order, 0)
        FROM lepid_eye_plan_nodes n
      `);
    }
    db.exec("DROP TABLE lepid_eye_plan_nodes");
    db.exec("ALTER TABLE lepid_eye_plan_nodes_next RENAME TO lepid_eye_plan_nodes");
  });
  tx();
}
export {
  initLepidEyeDatabase,
  ensureColumn,
  hasLegacyPlanSnapshot,
  stageLegacyPlanSnapshot,
  backfillMissingPlanNodesFromLegacySnapshot,
  migratePlansTable,
  migratePlanNodesTable
};
