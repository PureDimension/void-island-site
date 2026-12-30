const { addLog } = require("./common");
const { FLOW_JUMP_TARGETS } = require("../data/flow");
const { buildStoryState, getStoryPageBackground, moveToFlow } = require("./campaign");
const { pushHistory } = require("./history");

function nextStory(state, data) {
  if (state.phase !== "STORY") {
    return state;
  }

  if (data?.sceneId !== undefined && (data.sceneId !== state.story.sceneId || data.pageIndex !== state.story.index)) {
    return state;
  }

  pushHistory(state);
  if (state.story.sceneId === "intro" && state.story.index === 0 && !state.campaign.mode) {
    state.phase = "MODE_SELECT";
    state.modeSelectResume = {
      sceneId: "prologue",
      index: 0,
      flowIndex: 1,
    };
    state.battle = null;
    return state;
  }
  if (state.story.index < state.story.pages.length - 1) {
    state.story.index += 1;
    state.storyBackground = getStoryPageBackground(
      state.story.pages[state.story.index],
      state.storyBackground || "default"
    );
  } else {
    moveToFlow(state, state.flowIndex + 1);
    if (state.phase === "BATTLE") {
      addLog(state, "system", "剧情结束，进入战斗。");
    }
  }
  return state;
}

function selectMode(state, data) {
  if (state.phase !== "MODE_SELECT") {
    return state;
  }
  if (!(data?.mode === "story" || data?.mode === "challenge")) {
    return state;
  }
  state.campaign.mode = data.mode;
  const jumpIndex = Object.prototype.hasOwnProperty.call(FLOW_JUMP_TARGETS, data?.jumpTarget)
    ? FLOW_JUMP_TARGETS[data.jumpTarget]
    : null;
  if (typeof jumpIndex === "number") {
    state.modeSelectResume = null;
    moveToFlow(state, jumpIndex);
  } else if (state.modeSelectResume) {
    state.phase = "STORY";
    state.story = buildStoryState(state.modeSelectResume.sceneId, state.campaign.mode);
    state.story.index = state.modeSelectResume.index;
    if (typeof state.modeSelectResume.flowIndex === "number") {
      state.flowIndex = state.modeSelectResume.flowIndex;
    }
    state.storyBackground = getStoryPageBackground(
      state.story.pages[state.story.index],
      state.storyBackground || "default"
    );
    state.modeSelectResume = null;
  } else {
    moveToFlow(state, state.flowIndex + 1);
  }
  state.history = [];
  return state;
}

module.exports = { nextStory, selectMode };
