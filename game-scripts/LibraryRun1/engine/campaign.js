const { FLOW } = require("../data/flow");
const { STORY_SCENES } = require("../data/stories");
const { STAGE_DEFS, initialCampaignRules } = require("../data/stages");
const { ruleApi } = require("./battleRules");
const { runStageBattleEvents, runStageTurnStartHooks } = require("./battleEvents");
const { decideEncounterRule, runEncounterPhase } = require("./encounterRules");
const { buildBattle } = require("./battleState");
const { clone, uniquePush } = require("./common");
const { syncCurrentGuideRules } = require("./guide");
const { aliveEnemyUnits, alivePlayerUnits } = require("./units");

function closeBattle(state, status) {
  const { battle } = state;
  if (!battle) return;
  battle.status = status;
  runEncounterPhase(ruleApi, state, "afterPlayerAttack");
  battle.pendingEnemyAction = null;
}

function finishResult(state, results) {
  closeBattle(state, results.outcome === "victory" ? "CLEARED" : "FAILED");
  state.finalResults = results;
}

function setPendingDefeat(state, reason, triggerSource) {
  state.phase = "DEFEAT";
  closeBattle(state, "FAILED");
  state.pendingDefeat = {
    outcome: "defeat",
    stageId: state.battle.stageId,
    reason,
    triggerSource,
  };
}

function buildStoryState(sceneId, mode = null) {
  return {
    sceneId,
    index: 0,
    pages: clone(STORY_SCENES[sceneId] || []).filter((page) => !page.onlyMode || page.onlyMode === mode),
  };
}

function getStoryPageBackground(page, fallback = "default") {
  return page?.background || fallback;
}

function moveToFlow(state, flowIndex) {
  const entry = FLOW[flowIndex];
  state.flowIndex = flowIndex;
  state.pendingDefeat = null;
  state.finalResults = null;

  if (!entry) {
    state.phase = "VICTORY";
    finishResult(state, {
      outcome: "victory",
      stageId: FLOW.findLast(node => node.type === "battle")?.stageId,
      survivors: [],
      triggerSource: "flow-end",
    });
    return;
  }

  if (entry.type === "story") {
    state.phase = "STORY";
    state.story = buildStoryState(entry.sceneId, state.campaign.mode);
    state.storyBackground = getStoryPageBackground(state.story.pages[0], state.storyBackground || "default");
    state.battle = null;
    return;
  }

  state.phase = "BATTLE";
  state.story = null;
  state.battle = buildBattle(entry.stageId, state);
  syncCurrentGuideRules(state);
  runStageTurnStartHooks(state);
  runStageBattleEvents(state, "turn-start");
}

function clearStage(state) {
  const { stageId } = state.battle;
  uniquePush(state.campaign.clearedStages, stageId);
  const calculateRating = STAGE_DEFS[stageId].calculateRating;
  if (calculateRating) state.campaign.ratings[stageId] = calculateRating(ruleApi, state);
  moveToFlow(state, state.flowIndex + 1);
  return true;
}

function checkTurnVictory(state) {
  const check = STAGE_DEFS[state.battle.stageId].isTurnVictory;
  return check?.(ruleApi, state) ? clearStage(state) : false;
}

function evaluateBattleState(state, triggerSource) {
  if (!state.battle) return false;

  const defeat = decideEncounterRule(ruleApi, state, "checkDefeat");
  if (defeat) {
    setPendingDefeat(state, defeat, triggerSource);
    return true;
  }

  if (!aliveEnemyUnits(state).length) return clearStage(state);

  if (!alivePlayerUnits(state).length) {
    setPendingDefeat(state, "己方已无可行动单位。", triggerSource);
    return true;
  }

  return false;
}

function setup() {
  const state = {
    phase: "STORY",
    flowIndex: 0,
    story: null,
    storyBackground: "default",
    modeSelectResume: null,
    campaign: {
      mode: null,
      ...initialCampaignRules,
      clearedStages: [],
      ratings: {},
      revealedTips: {},
    },
    history: [],
    battle: null,
    pendingDefeat: null,
    finalResults: null,
    rulebook: [],
  };

  moveToFlow(state, 0);
  return state;
}

module.exports = {
  buildStoryState,
  evaluateBattleState,
  finishResult,
  getStoryPageBackground,
  moveToFlow,
  checkTurnVictory,
  setup,
};
