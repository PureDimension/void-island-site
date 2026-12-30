function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function uniquePush(list, item) {
  if (!list.includes(item)) {
    list.push(item);
  }
}

function addLog(state, type, text, extra = {}) {
  state.battle.actionLog.push({
    turn: state.battle.turn,
    type,
    text,
    ...extra,
  });
}

module.exports = { addLog, clone, uniquePush };
