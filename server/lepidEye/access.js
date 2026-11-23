const {
  initLepidEyeDatabase
} = require("./migrations");
const {
  db
} = require("./database");
const crypto = require("crypto");
const ACCESS_LEVELS = new Set(["low", "medium", "high", "creator"]);
function hashAccessToken(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}
function normalizeAccessRole(role) {
  if (typeof role !== "string") return "low";
  return ACCESS_LEVELS.has(role) ? role : "low";
}
function resolveLepidEyeAccess(requestKey) {
  initLepidEyeDatabase();
  if (typeof requestKey !== "string" || requestKey === "") {
    return {
      accessLevel: "low",
      viewerName: "",
      role: "low",
      editorKey: ""
    };
  }
  const tokenHash = hashAccessToken(requestKey);
  const tokenRecord = db.prepare(`
      SELECT viewer_name, role
      FROM lepid_eye_access_tokens
      WHERE token_hash = ? AND enabled = 1
      LIMIT 1
    `).get(tokenHash);
  if (!tokenRecord) {
    return {
      accessLevel: "low",
      viewerName: "",
      role: "low",
      editorKey: ""
    };
  }
  const role = normalizeAccessRole(tokenRecord.role);
  return {
    accessLevel: role,
    viewerName: tokenRecord.viewer_name,
    role,
    editorKey: role === "creator" ? requestKey : ""
  };
}
function verifyLepidEyeCreatorToken(requestKey) {
  return resolveLepidEyeAccess(requestKey).role === "creator";
}
module.exports = {
  crypto,
  ACCESS_LEVELS,
  hashAccessToken,
  normalizeAccessRole,
  resolveLepidEyeAccess,
  verifyLepidEyeCreatorToken
};
