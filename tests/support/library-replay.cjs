const { createHash } = require("node:crypto");

const playerId = "library-player";
const stages = ["stage1Battle", "stage2Battle", "stage3Battle"];
const actions = [
  "next-story", "select-mode", "next-guide", "guide-undo", "attack", "confirm-enemy",
  "next-battle-event", "undo", "reveal-tip", "time-elapse", "space-reorg",
  "resolve-memory-crystal", "set-overload", "give-up", "unsupported",
];

function randomSource(seed) {
  let state = seed;
  return limit => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state % limit;
  };
}

function replayLibrary(create, { rounds = 72, seeds = [17, 83] } = {}) {
  const results = {};
  for (const mode of ["story", "challenge"]) {
    for (const jumpTarget of [undefined, ...stages, "finalStory"]) {
      for (const seed of seeds) {
        const random = randomSource(seed);
        const vm = create();
        const hash = createHash("sha256");
        let state = vm.setup();
        let view;
        const changedActions = new Set();
        let operations = 0;
        function record() {
          view = vm.project(state);
          hash.update(JSON.stringify([state, view]));
        }
        function send(action, data, uuid = playerId) {
          operations += 1;
          const before = JSON.stringify(state);
          state = vm.execute(state, { action, data, uuid });
          if (before !== JSON.stringify(state)) changedActions.add(action);
          record();
        }
        record();
        send("next-story", { sceneId: "intro", pageIndex: 0 }, "other-player");
        send("next-story", { sceneId: "intro", pageIndex: -1 });
        send("next-story", { sceneId: "intro", pageIndex: 0 });
        send("select-mode", { mode, jumpTarget });
        for (let step = 0; step < rounds; step++) {
          const { battle, story, phase } = view;
          const playerUnits = battle?.playerUnits ?? [];
          const enemyUnits = battle?.enemyUnits ?? [];
          const pick = list => list[random(Math.max(1, list.length))];
          const pickUnit = list => pick(list.filter(unit => unit.alive))?.id;
          const casterId = "p-robot";
          const data = {
            sceneId: story?.sceneId, pageIndex: story?.index,
            mode, jumpTarget, stageId: battle?.stageId, turn: battle?.turn,
            actionKey: battle?.pendingEnemyAction?.key, casterId,
            attackerId: pickUnit(playerUnits), targetId: pickUnit(enemyUnits),
            sourceId: pickUnit(playerUnits), amount: random(4) + 1,
            unitId: pick(battle?.memoryCrystalPrompt?.candidateIds ?? []),
            power: pick([null, 1, 9, 5, 10, -1, "4", "bad"]),
            tipId: pick(["invalid-tip", "tutorial-1", "stage1-1", "stage2-1"]),
          };
          if (jumpTarget !== "finalStory" && step % 5 === 4) {
            const action = pick(actions);
            if (step % 10 === 9) data.targetId = "missing-unit";
            send(action, data, step % 20 === 9 ? "other-player" : playerId);
          } else if (phase === "STORY") {
            send("next-story", data);
          } else if (phase === "MODE_SELECT") {
            send("select-mode", data);
          } else if (view.finalResults) {
            send(pick(actions), data);
            break;
          } else if (view.pendingDefeat) {
            send(random(3) ? "undo" : "give-up", data);
          } else if (battle?.memoryCrystalPrompt) {
            send("resolve-memory-crystal", data);
          } else if (battle?.eventState?.active) {
            send("next-battle-event", data);
          } else if (battle?.pendingEnemyAction) {
            send(random(5) ? "confirm-enemy" : "time-elapse", data);
          } else if (battle?.currentGuideStep?.mode === "undo") {
            send("guide-undo", data);
          } else if (battle?.currentGuideStep?.requirement && battle.currentGuideStep.mode === "attack") {
            const { attackerId, targetId } = battle.currentGuideStep.requirement;
            send("attack", { attackerId, targetId });
          } else if (battle?.currentGuideStep && !["free", "attack"].includes(battle.currentGuideStep.mode)) {
            send("next-guide", data);
          } else {
            send(random(5) ? "attack" : "space-reorg", data);
          }
        }
        const key = [mode, jumpTarget ?? "normal", seed].join("/");
        results[key] = { hash: hash.digest("hex"), operations, changedActions: [...changedActions].sort() };
      }
    }
  }
  return results;
}

module.exports = { playerId, replayLibrary };
