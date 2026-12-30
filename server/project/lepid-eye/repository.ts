import type { Entity, EventRow, PlanNode, PlanRow, RecordPayload } from "./types";
import {
  initLepidEyeDatabase
} from "./migrations";
import {
  db
} from "./database";
import {
  normalizePlanNodes,
  validatePlanNodes,
  getLatestPlanNode,
  getPlanTerminalDate
} from "./records";

function preparePlanNodes(input: PlanNode[] | undefined, startDate: string | undefined) {
  const nodes = normalizePlanNodes(input);
  if (!nodes.length) throw new Error("Plan requires at least one node");
  validatePlanNodes(nodes);
  if (nodes[0].node_date !== startDate) throw new Error("First plan node must start on the same day as the plan");
  return nodes;
}
function syncPlanNodes(planId: number, normalizedNodes: PlanNode[]) {
  db.prepare("DELETE FROM lepid_eye_plan_nodes WHERE plan_id = ?").run(planId);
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
function addLepidEyeRecord({
  entity,
  payload
}: { entity: Entity; payload: RecordPayload }) {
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
    const normalizedNodes = preparePlanNodes(payload.nodes, payload.start_date);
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
}: { entity: Entity; id: number } & ({ action: "update"; payload: RecordPayload } | { action: "delete"; payload?: never })) {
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
      const current = db.prepare<[number], EventRow>("SELECT * FROM lepid_eye_events WHERE id = ?").get(id);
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
      const current = db.prepare<[number], PlanRow>("SELECT * FROM lepid_eye_plans WHERE id = ?").get(id);
      if (!current) throw new Error("Plan not found");
      const nextStartDate = payload.start_date ?? current.start_date;
      const normalizedNodes = preparePlanNodes(payload.nodes, nextStartDate);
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
export {
  addLepidEyeRecord,
  mutateLepidEyeRecord
};
