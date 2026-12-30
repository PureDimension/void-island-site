const { clone } = require("./common");

function makeHistorySnapshot(state) {
  const snapshot = clone(state);
  snapshot.history = [];
  return snapshot;
}

function pushHistory(state) {
  state.history = [...(state.history || []), makeHistorySnapshot(state)].slice(-40);
}

module.exports = { makeHistorySnapshot, pushHistory };
