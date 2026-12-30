const TUTORIAL_STAGE_ID = "stage0-hive";
const STAGE_1_ID = "stage1-io";
const STAGE_2_ID = "stage2-quarantine";
const STAGE_3_ID = "stage3-core";
const FINAL_SCENE_ID = "final-story";

const FLOW = [
  { type: "story", sceneId: "intro" },
  { type: "story", sceneId: "prologue" },
  { type: "story", sceneId: "tutorial-pre" },
  { type: "battle", stageId: TUTORIAL_STAGE_ID },
  { type: "story", sceneId: "stage1-pre", jump: { key: "stage1Story", label: "01剧情" } },
  { type: "battle", stageId: STAGE_1_ID, jump: { key: "stage1Battle", label: "01战斗" } },
  { type: "story", sceneId: "stage2-pre", jump: { key: "stage2Story", label: "02剧情" } },
  { type: "battle", stageId: STAGE_2_ID, jump: { key: "stage2Battle", label: "02战斗" } },
  { type: "story", sceneId: "stage3-pre", jump: { key: "stage3Story", label: "03剧情" } },
  { type: "battle", stageId: STAGE_3_ID, jump: { key: "stage3Battle", label: "03战斗" } },
  { type: "story", sceneId: FINAL_SCENE_ID, jump: { key: "finalStory", label: "最终剧情" } },
];

const MODE_JUMP_OPTIONS = [
  { key: "disabled", label: "不启用", flowIndex: null },
  ...FLOW.flatMap(({ jump }, flowIndex) => jump ? [{ ...jump, flowIndex }] : []),
];

const FLOW_JUMP_TARGETS = Object.fromEntries(MODE_JUMP_OPTIONS.map(({ key, flowIndex }) => [key, flowIndex]));

module.exports = {
  FLOW,
  TUTORIAL_STAGE_ID,
  STAGE_1_ID,
  STAGE_2_ID,
  STAGE_3_ID,
  FINAL_SCENE_ID,
  FLOW_JUMP_TARGETS,
  MODE_JUMP_OPTIONS,
};
