const { STAGE_DEFS } = require("../data/stages");
const { ruleApi } = require("./battleRules");
const { clone } = require("./common");

function getStageBattleEvents(state) {
  const stageId = state?.battle?.stageId;
  return STAGE_DEFS[stageId]?.battleEvents || [];
}

function activateNextBattleEvent(state) {
  const eventState = state?.battle?.eventState;
  if (!eventState || eventState.active || !eventState.queue.length) {
    return;
  }
  eventState.active = eventState.queue.shift();
}

function queueBattleEvent(state, eventDefinition) {
  const eventState = state?.battle?.eventState;
  if (!eventState || !eventDefinition) {
    return;
  }
  const pages = clone(eventDefinition.pages || []);
  if (!pages.length) {
    return;
  }
  eventState.queue.push({
    key: eventDefinition.key,
    pages,
    index: 0,
  });
}

function matchBattleEvent(eventDefinition, trigger, turn) {
  if (!eventDefinition || eventDefinition.trigger !== trigger) {
    return false;
  }
  if (typeof eventDefinition.turn === "number") {
    return eventDefinition.turn === turn;
  }
  return true;
}

function runStageBattleEvents(state, trigger) {
  if (!state?.battle) {
    return;
  }

  const turn = state.battle.turn || 1;
  const { eventState } = state.battle;
  const runtime = ruleApi;

  for (const eventDefinition of getStageBattleEvents(state)) {
    if (eventState.triggeredKeys.includes(eventDefinition.key)) {
      continue;
    }
    if (!matchBattleEvent(eventDefinition, trigger, turn)) {
      continue;
    }
    eventState.triggeredKeys.push(eventDefinition.key);
    if (typeof eventDefinition.apply === "function") {
      eventDefinition.apply(runtime, state, eventDefinition);
    }
    queueBattleEvent(state, eventDefinition);
  }

  activateNextBattleEvent(state);
}

function runStageTurnStartHooks(state) {
  if (!state?.battle) {
    return;
  }
  const handler = STAGE_DEFS[state.battle.stageId]?.onTurnStart;
  if (typeof handler === "function") {
    handler(ruleApi, state);
  }
}

function runStageEnemyTurnStartHooks(state) {
  if (!state?.battle) {
    return;
  }
  const handler = STAGE_DEFS[state.battle.stageId]?.onEnemyTurnStart;
  if (typeof handler === "function") {
    handler(ruleApi, state);
  }
}

module.exports = {
  activateNextBattleEvent,
  runStageBattleEvents,
  runStageEnemyTurnStartHooks,
  runStageTurnStartHooks,
};
