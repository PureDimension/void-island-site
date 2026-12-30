import type { Identity } from "../../identity/session";
import type { AccessLevel } from "./types";
import { db } from "./database";
import { initLepidEyeDatabase } from "./migrations";

function getAccessLevel(user: Identity | null): AccessLevel {
  if (!user) return "low";
  initLepidEyeDatabase();
  const record = db.prepare<[string], { role: AccessLevel }>("SELECT role FROM lepid_eye_account_roles WHERE account_id = ?").get(user.id);
  return record?.role ?? "low";
}

export { getAccessLevel };
