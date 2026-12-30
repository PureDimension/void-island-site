const { defineUnit } = require("./definition");

module.exports = {
  "robot": defineUnit({
    name: "【影子】",
    power: 3,
    description: "若本单位被摧毁，则游戏失败。",
    tags: [],
  }),
  "robot-stage1-story": defineUnit({
    name: "【影子】",
    power: 3,
    description: "◆【空间重组】：每关限一次。选择一个己方单位和一个其他单位，将前者的部分 POWER 与其身上的 BUFF 一并转移给后者。若本单位被摧毁，则游戏失败。",
    tags: ["◆"],
    activeSkills: [
        {
          key: "space-reorg",
          label: "空间重组",
          style: "hive",
          oncePerStage: true,
        },
      ],
  }),
  "robot-stage2-story": defineUnit({
    name: "【影子】",
    power: 3,
    description: "◆【空间重组】：每关限一次。选择一个己方单位和一个其他单位，将前者的部分 POWER 与其身上的 BUFF 一并转移给后者。◆【时间流逝】：每关限一次。仅可在敌方行动前的 CONFIRM 阶段发动。取消敌方本轮行动及其全部后果，并直接进入下一个己方回合。若本单位被摧毁，则游戏失败。",
    tags: ["◆"],
    activeSkills: [
        {
          key: "space-reorg",
          label: "空间重组",
          style: "hive",
          oncePerStage: true,
        },
        {
          key: "time-elapse",
          label: "时间流逝",
          style: "clock",
          oncePerStage: true,
        },
      ],
  }),
  "robot-stage3-story": defineUnit({
    name: "【影子】",
    power: 3,
    description: "◆【空间重组】：每关限一次。选择一个己方单位和一个其他单位，将前者的部分 POWER 与其身上的 BUFF 一并转移给后者。◆【时间流逝】：每关限一次。仅可在敌方行动前的 CONFIRM 阶段发动。取消敌方本轮行动及其全部后果，并直接进入下一个己方回合。若本单位被摧毁，则游戏失败。",
    tags: ["◆", "●"],
    activeSkills: [
        {
          key: "space-reorg",
          label: "空间重组",
          style: "hive",
          oncePerStage: true,
        },
        {
          key: "time-elapse",
          label: "时间流逝",
          style: "clock",
          oncePerStage: true,
        },
      ],
  }),
  "robot-stage3-story-v2": defineUnit({
    name: "【影子】",
    power: 3,
    description: "◆【空间重组·改】：选择一个己方单位和一个其他单位，将前者的部分 POWER 与其身上的 BUFF 一并转移给后者。使用之前使自身 POWER -X，X 为本游戏中影子已经发动过的能力次数。◆【时间流逝·改】：仅可在敌方行动前的 CONFIRM 阶段发动。取消敌方本轮行动及其全部后果，并直接进入下一个己方回合。使用之前使自身 POWER -X，X 为本游戏中影子已经发动过的能力次数。●【记忆结晶】：当自身将被摧毁时，若场上存在友方记忆碎片，则可选择其中任意一个，使其减少影子当前 POWER，并令影子免疫本次摧毁。若本单位被摧毁，则游戏失败。",
    tags: ["◆", "◆"],
    activeSkills: [
      {
        key: "space-reorg",
        label: "空间重组·改",
        style: "hive",
        oncePerStage: false,
      },
      {
        key: "time-elapse",
        label: "时间流逝·改",
        style: "clock",
        oncePerStage: false,
      },
    ],
    viewHooks: {
      inspectorEntries: [
        (runtime, battle) => ({
          key: "已发动能力次数",
          value: `${battle?.stageRuntime?.shadowAbilityUseCount ?? 0}`,
        }),
      ],
    },
  }),
};
