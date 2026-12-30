import type { Passenger, PublicPassenger } from "../../../contracts/aether";
import type { Identity } from "../../identity/session";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";

const db = new Database(process.env.AETHER_DB || "database.db");
db.exec(readFileSync(path.join(process.cwd(), "server/project/aether/passengers.sql"), "utf8"));
const find = db.prepare<[string], Passenger>("SELECT * FROM aetherPassengers WHERE identityId = ?");
const findByUuid = db.prepare<[string], Passenger>("SELECT * FROM aetherPassengers WHERE uuid = ?");
const publicProfile = db.prepare<[string], PublicPassenger>("SELECT uuid AS playerId, username, currentAvatar AS avatar FROM aetherPassengers WHERE uuid = ?");
const insert = db.prepare("INSERT INTO aetherPassengers (identityId, uuid, username) VALUES (?, ?, ?)");

// Reserve the actual profile before issuing a credential in the separate auth database.
db.exec(`CREATE TABLE IF NOT EXISTS aetherTicketClaims (
  identityId TEXT PRIMARY KEY REFERENCES aetherPassengers(identityId) ON DELETE CASCADE,
  createdAt INTEGER NOT NULL
)`);
const reserveNickname = db.transaction((nickname: string) => {
  const id = randomUUID();
  insert.run(id, randomUUID(), nickname);
  db.prepare("INSERT INTO aetherTicketClaims VALUES (?, ?)").run(id, Date.now());
  return id;
});
const pendingClaim = db.prepare<[string], {identityId: string; createdAt: number}>(`SELECT c.identityId, c.createdAt FROM aetherTicketClaims c
  JOIN aetherPassengers p ON p.identityId = c.identityId WHERE p.username = ?`);
const confirmClaim = db.prepare("DELETE FROM aetherTicketClaims WHERE identityId = ?");
const releaseClaim = db.prepare(`DELETE FROM aetherPassengers WHERE identityId = ?
  AND identityId IN (SELECT identityId FROM aetherTicketClaims)`);

const passengerFor = db.transaction(({ id }: Pick<Identity, "id">) => {
  const saved = find.get(id);
  if (saved) return saved;
  let uuid, nickname;
  do {
    uuid = randomUUID();
    nickname = `乘客-${uuid.slice(0, 8)}`;
  } while (db.prepare("SELECT 1 FROM aetherPassengers WHERE username = ?").get(nickname));
  insert.run(id, uuid, nickname);
  return find.get(id)!;
});

function nicknameValue(input: unknown) {
  const name = typeof input === "string" ? input.trim() : "";
  if (name.length < 2 || name.length > 20) throw new Error("昵称长度需在2-20字之间");
  return name;
}

function updatePassenger(identityId: string, field: string, value: unknown): string {
  if (typeof value !== "string") throw new Error("资料格式有误");
  switch (field) {
    case "profile":
      if (value.length > 400) throw new Error("简介字数超限");
      db.prepare("UPDATE aetherPassengers SET profile = ? WHERE identityId = ?").run(value, identityId);
      break;
    case "username":
      value = nicknameValue(value);
      try {
        db.prepare("UPDATE aetherPassengers SET username = ? WHERE identityId = ?").run(value, identityId);
      } catch (error) {
        if ((error as {code?: string}).code === "SQLITE_CONSTRAINT_UNIQUE") throw new Error("该昵称已被占用");
        throw error;
      }
      break;
    case "currentAvatar":
      if (!JSON.parse(find.get(identityId)?.unlockedAvatars ?? "[]").includes(value)) throw new Error("尚未获得该头像");
      db.prepare("UPDATE aetherPassengers SET currentAvatar = ? WHERE identityId = ?").run(value, identityId);
      break;
    default:
      throw new Error("未知资料项");
  }
  return value as string;
}

export const publicPassenger = (id: string) => publicProfile.get(id);
export const getPassenger = (uuid: string) => findByUuid.get(uuid);
export const findNicknameClaim = (nickname: string) => pendingClaim.get(nickname);
export const confirmNicknameClaim = (id: string) => { confirmClaim.run(id); };
export const releaseNicknameClaim = (id: string) => { releaseClaim.run(id); };
export { nicknameValue, passengerFor, updatePassenger, reserveNickname };
