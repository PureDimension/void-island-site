const tutorialStage = require("./tutorial");
const stage1 = require("./stage1");
const stage2 = require("./stage2");
const stage3 = require("./stage3");

const { bookTurnRules } = require("../../rules/books");
const { memoryChoiceState } = require("../../rules/memoryCrystal");
const { shadowCampaignState, shadowRules, shadowTurnState } = require("../../rules/shadow");

const STAGE_DEFS = Object.fromEntries([tutorialStage, stage1, stage2, stage3].map(stage => [
  stage.stageId,
  { ...stage, turnState: shadowTurnState, choiceState: memoryChoiceState, rules: [...(stage.rules ?? []), shadowRules, bookTurnRules] },
]));

module.exports = { STAGE_DEFS, initialCampaignRules: shadowCampaignState };
