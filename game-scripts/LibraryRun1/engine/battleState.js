const { STAGE_DEFS } = require("../data/stages");
const { clone } = require("./common");
const { createGuideState } = require("./guide");
const { runEncounterPhase } = require("./encounterRules");
const { getAllUnits, instantiateLineup } = require("./units");

function createBattleEventState() {
  return {
    triggeredKeys: [],
    queue: [],
    active: null,
  };
}

function buildBattle(stageId, state) {
  const stageDefinition = STAGE_DEFS[stageId];
  const battle = {
    stageId: stageDefinition.stageId,
    title: stageDefinition.title,
    objective: stageDefinition.objective,
    enemyLogicText: clone(stageDefinition.enemyLogicText),
    enemyAi: stageDefinition.enemyAi,
    stageRuntime: clone(stageDefinition.runtimeState || {}),
    activeSkillUsage: {},
    status: "PLAYER_TURN",
    turn: 1,
    destroyedUnitIds: [],
    pendingTurnEffects: { ...stageDefinition.turnState },
    pendingEnemyAction: null,
    ...stageDefinition.choiceState,
    eventState: createBattleEventState(),
    lastEnemyAttackerId: null,
    lastPlayerAttackerId: null,
    lastCombatAttackerId: null,
    lastCombatDefenderId: null,
    playerUnits: instantiateLineup(state, stageId, stageDefinition.lineup.playerUnits),
    enemyUnits: instantiateLineup(state, stageId, stageDefinition.lineup.enemyUnits),
    actionLog: [
      {
        turn: 1,
        type: "system",
        text: stageDefinition.initialLogText,
      },
    ],
    guide: createGuideState(stageId),
  };
  const encounter = { ...state, battle };
  runEncounterPhase({ getAllUnits }, encounter, "battleCreated");
  runEncounterPhase({ getAllUnits }, encounter, "rosterChanged");
  return battle;
}

module.exports = {
  buildBattle,
};
