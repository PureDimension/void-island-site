const {
  initLepidEyeDatabase
} = require("./migrations");
const {
  db
} = require("./database");
const {
  getCurrentPlanSnapshot,
  normalizePlanNodes,
  validatePlanNodes,
  getLatestPlanNode,
  getPlanTerminalDate
} = require("./records");
function syncPlanNodes(planId, nodes) {
  const normalizedNodes = normalizePlanNodes(nodes);
  validatePlanNodes(normalizedNodes);
  db.prepare("DELETE FROM lepid_eye_plan_nodes WHERE plan_id = ?").run(planId);
  if (!normalizedNodes.length) return;
  const insertNode = db.prepare(`
    INSERT INTO lepid_eye_plan_nodes (
      plan_id,
      title,
      node_date,
      progress_value,
      status,
      note,
      sort_order
    ) VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  normalizedNodes.forEach(node => {
    insertNode.run(planId, node.title, node.node_date, node.progress_value, node.status, node.note, node.sort_order);
  });
}
function getLepidEyeBootstrap({
  accessLevel = "low"
}) {
  initLepidEyeDatabase();
  const events = db.prepare("SELECT * FROM lepid_eye_events ORDER BY start_at ASC").all();
  const plans = db.prepare("SELECT * FROM lepid_eye_plans ORDER BY start_date ASC").all();
  const planNodes = db.prepare("SELECT * FROM lepid_eye_plan_nodes ORDER BY plan_id ASC, sort_order ASC, node_date ASC, id ASC").all();
  const planNodesByPlanId = new Map();
  planNodes.forEach(node => {
    const current = planNodesByPlanId.get(node.plan_id) ?? [];
    current.push(node);
    planNodesByPlanId.set(node.plan_id, current);
  });
  const plansWithSnapshot = plans.map(plan => {
    const nodes = planNodesByPlanId.get(plan.id) ?? [];
    return {
      ...plan,
      ...getCurrentPlanSnapshot(plan, nodes)
    };
  });
  return {
    accessLevel,
    events,
    plans: plansWithSnapshot,
    planNodes,
    aiStatus: "暂未上线"
  };
}
function addLepidEyeRecord({
  entity,
  payload
}) {
  initLepidEyeDatabase();
  if (entity === "event") {
    const statement = db.prepare(`
      INSERT INTO lepid_eye_events (
        major_category,
        minor_category,
        task_name,
        start_at,
        end_at,
        repeat_type,
        repeat_until,
        nature,
        permission_level,
        color,
        note
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const result = statement.run(payload.major_category, payload.minor_category, payload.task_name, payload.start_at, payload.end_at, payload.repeat_type ?? "none", payload.repeat_until ?? null, payload.nature, Number(payload.permission_level ?? 0), payload.color ?? "", payload.note ?? "");
    return {
      entity,
      id: Number(result.lastInsertRowid)
    };
  }
  if (entity === "plan") {
    const normalizedNodes = normalizePlanNodes(payload.nodes ?? []);
    if (!normalizedNodes.length) {
      throw new Error("Plan requires at least one node");
    }
    validatePlanNodes(normalizedNodes);
    if (normalizedNodes[0].node_date !== payload.start_date) {
      throw new Error("First plan node must start on the same day as the plan");
    }
    const latestNode = getLatestPlanNode(normalizedNodes);
    const completedAt = getPlanTerminalDate({}, latestNode);
    const insertPlan = db.prepare(`
      INSERT INTO lepid_eye_plans (
        major_category,
        minor_category,
        task_name,
        start_date,
        expected_due_date,
        completed_at,
        permission_level,
        color,
        note
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const tx = db.transaction(() => {
      const result = insertPlan.run(payload.major_category, payload.minor_category, payload.task_name, payload.start_date, payload.expected_due_date ?? null, completedAt, Number(payload.permission_level ?? 0), payload.color ?? "", payload.note ?? "");
      const planId = Number(result.lastInsertRowid);
      syncPlanNodes(planId, normalizedNodes);
      return {
        entity,
        id: planId
      };
    });
    return tx();
  }
  throw new Error("Unsupported entity");
}
function mutateLepidEyeRecord({
  entity,
  action,
  id,
  payload
}) {
  initLepidEyeDatabase();
  if (action === "delete") {
    if (entity === "event") {
      db.prepare("DELETE FROM lepid_eye_events WHERE id = ?").run(id);
      return {
        entity,
        id,
        action
      };
    }
    if (entity === "plan") {
      const tx = db.transaction(() => {
        db.prepare("DELETE FROM lepid_eye_plan_nodes WHERE plan_id = ?").run(id);
        db.prepare("DELETE FROM lepid_eye_plans WHERE id = ?").run(id);
      });
      tx();
      return {
        entity,
        id,
        action
      };
    }
  }
  if (action === "update") {
    if (entity === "event") {
      const current = db.prepare("SELECT * FROM lepid_eye_events WHERE id = ?").get(id);
      if (!current) throw new Error("Event not found");
      db.prepare(`
        UPDATE lepid_eye_events
        SET major_category = ?, minor_category = ?, task_name = ?, start_at = ?, end_at = ?,
            repeat_type = ?, repeat_until = ?, nature = ?, permission_level = ?, color = ?, note = ?,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `).run(payload.major_category ?? current.major_category, payload.minor_category ?? current.minor_category, payload.task_name ?? current.task_name, payload.start_at ?? current.start_at, payload.end_at ?? current.end_at, payload.repeat_type ?? current.repeat_type, payload.repeat_until ?? current.repeat_until, payload.nature ?? current.nature, Number(payload.permission_level ?? current.permission_level), payload.color ?? current.color, payload.note ?? current.note, id);
      return {
        entity,
        id,
        action
      };
    }
    if (entity === "plan") {
      const current = db.prepare("SELECT * FROM lepid_eye_plans WHERE id = ?").get(id);
      if (!current) throw new Error("Plan not found");
      const normalizedNodes = normalizePlanNodes(payload.nodes ?? []);
      if (!normalizedNodes.length) {
        throw new Error("Plan requires at least one node");
      }
      validatePlanNodes(normalizedNodes);
      const nextStartDate = payload.start_date ?? current.start_date;
      if (normalizedNodes[0].node_date !== nextStartDate) {
        throw new Error("First plan node must start on the same day as the plan");
      }
      const latestNode = getLatestPlanNode(normalizedNodes);
      const completedAt = getPlanTerminalDate(current, latestNode);
      const tx = db.transaction(() => {
        db.prepare(`
          UPDATE lepid_eye_plans
          SET major_category = ?, minor_category = ?, task_name = ?, start_date = ?,
              expected_due_date = ?, completed_at = ?, permission_level = ?, color = ?, note = ?,
              updated_at = CURRENT_TIMESTAMP
          WHERE id = ?
        `).run(payload.major_category ?? current.major_category, payload.minor_category ?? current.minor_category, payload.task_name ?? current.task_name, nextStartDate, payload.expected_due_date ?? current.expected_due_date, completedAt, Number(payload.permission_level ?? current.permission_level), payload.color ?? current.color, payload.note ?? current.note, id);
        syncPlanNodes(id, normalizedNodes);
      });
      tx();
      return {
        entity,
        id,
        action
      };
    }
  }
  throw new Error("Unsupported mutation");
}
module.exports = {
  syncPlanNodes,
  getLepidEyeBootstrap,
  addLepidEyeRecord,
  mutateLepidEyeRecord
};
