const assert = require("node:assert/strict");
const { test } = require("node:test");
const { game } = require("../.server-build/game-scripts/LibraryRun1/script");
const { setup, execute, project } = require("../.server-build/game-scripts/LibraryRun1/engine/vm");
const { createRooms } = require("../.server-build/server/project/aether/rooms");

const playerId = "library-rules-test";
const emp = "electromagnetic-interference";
const shadowId = "p-robot";
const elementId = "s3-book-element";
const carterId = "s3-alchemist-carter";
const fragmentId = "s3-memory-impurity-1";

function boardUnit(battle, id) {
  return [...battle.playerUnits, ...battle.enemyUnits].find(unit => unit.id === id);
}

function stageState(jumpTarget, mode, arrange) {
  const step = (state, action, data) => execute(state, { action, data, uuid: playerId }, [{ uuid: playerId }]);
  let state = step(step(setup(), "next-story"), "select-mode", { mode, jumpTarget });
  while (state.battle.eventState.active) state = step(state, "next-battle-event");
  arrange(state.battle);
  return state;
}

async function roomWithBattle(t, jumpTarget, mode, arrange) {
  const fixtureGame = {
    ...game,
    createScript() {
      const script = game.createScript();
      return {
        ...script,
        handleEvent(input) {
          if (input.event.type !== "matchStarted") return script.handleEvent(input);
          const state = stageState(jumpTarget, mode, arrange);
          return { state, effects: [{ type: "setView", shared: { viewKey: game.meta.id, data: project(state) } }] };
        },
      };
    },
  };
  const rooms = createRooms({
    games: [fixtureGame],
    changed() {},
    departed() {},
    seatProfile: () => ({ username: "Test", avatar: "default", role: "guest" }),
  });
  t.after(() => rooms.close());
  const user = { uuid: playerId };
  const { roomId } = await rooms.command(user, { action: "create" });
  const view = () => rooms.view(playerId, roomId);
  assert.equal((await rooms.command(user, { roomId, action: "startGame", expectedVersion: view().version })).success, true);
  return async (action, data = {}) => {
    const result = await rooms.gameAction(playerId, { roomId, matchId: view().matchId, action, data });
    assert.equal(result.success, true, JSON.stringify(result));
    return view().gameView.data.battle;
  };
}

function queueEnemyAttack(battle, attackerId) {
  battle.status = "ENEMY_CONFIRM";
  battle.pendingEnemyAction = {
    kind: "combat", key: "enemy-opening", attackerId, defenderId: shadowId,
    source: "enemy-open-strike", controllerSide: "enemy", sequenceOwner: "enemy", dashed: false,
  };
}

test("复制 B 细胞能力后按注册顺序预告、发出支援攻击和结算", async t => {
  const act = await roomWithBattle(t, "stage2Battle", "challenge", battle => {
    boardUnit(battle, "p-lantern").abilityCode = "gateway-b-cell";
    for (const [index, id] of ["s2-monocyte", "s2-lysosome"].entries()) {
      const supporter = structuredClone(boardUnit(battle, id));
      battle.playerUnits.push({ ...supporter, id: "ally-" + id, side: "player", baseSide: "player", slot: 20 + index });
    }
  });
  const announced = await act("attack", { attackerId: "p-lantern", targetId: "s2-gateway" });
  assert.equal(announced.pendingEnemyAction.phase, "announce");
  assert.deepEqual(announced.pendingEnemyAction.supportIds, ["ally-s2-monocyte", "ally-s2-lysosome"]);
  const readied = await act("confirm-enemy");
  assert.equal(readied.pendingEnemyAction.attackerId, "ally-s2-monocyte");
  assert.equal(readied.actionLog.filter(entry => entry.type === "combat").length, 0);
  assert.equal(readied.actionLog.filter(entry => entry.sourceUnitId === "p-lantern" && entry.text.includes("获得【抗体】")).length, 1);
  const first = await act("confirm-enemy");
  assert.equal(first.pendingEnemyAction.attackerId, "ally-s2-lysosome");
  const second = await act("confirm-enemy");
  assert.deepEqual(second.actionLog.filter(entry => entry.type === "combat").map(entry => entry.attackerId),
    ["ally-s2-monocyte", "ally-s2-lysosome"]);
});

test("闭环保护在战后释放，先排协同，再摧毁，卡特复活后跳过电磁干扰转移", async t => {
  const act = await roomWithBattle(t, "stage3Battle", "story", battle => {
    const element = boardUnit(battle, elementId);
    element.power = 1;
    element.buffs[emp] = 1;
    element.runtimeState.stage3CoopPartnerId = carterId;
    boardUnit(battle, shadowId).power = 8;
    boardUnit(battle, carterId).power = 7;
    Object.assign(battle.stageRuntime, {
      stage3TimeLoopProtect: [1], stage3CooperationEnabled: true, stage3InstantReviveEnabled: true,
    });
    battle.turn = 10;
    queueEnemyAttack(battle, elementId);
  });
  const first = await act("confirm-enemy");
  const log = first.actionLog;
  const phases = [
    log.findIndex(entry => entry.text.includes("【时空闭环-保护】生效")),
    log.findIndex(entry => entry.type === "combat" && entry.attackerId === elementId),
    log.findIndex(entry => entry.text.includes("触发【真伪逆转】")),
    log.findIndex(entry => entry.text.includes("触发协同攻击")),
    log.findIndex(entry => entry.reason === "stage3-time-loop-protect-expired"),
    log.findIndex(entry => entry.reason === "stage3-carter-turn10"),
  ];
  assert.ok(phases.every((index, offset) => index >= 0 && (offset === 0 || index > phases[offset - 1])), phases.join(","));
  assert.equal(boardUnit(first, elementId).alive, true);
  assert.equal(boardUnit(first, shadowId).buffs[emp], 0);
  assert.equal(first.pendingEnemyAction.attackerId, carterId);
  const followUp = await act("confirm-enemy");
  assert.equal(followUp.actionLog.filter(entry => entry.type === "combat" && entry.attackerId === carterId).length, 1);
});

test("记忆结晶在敌方攻击后等待选择，撤销和恢复都通过同一对局", async t => {
  const act = await roomWithBattle(t, "stage3Battle", "story", battle => {
    boardUnit(battle, carterId).power = 7;
    boardUnit(battle, fragmentId).power = 5;
    queueEnemyAttack(battle, carterId);
  });
  const prompted = await act("confirm-enemy");
  assert.equal(prompted.memoryCrystalPrompt.resumeFlow.kind, "after-enemy-confirm");
  assert.deepEqual(prompted.memoryCrystalPrompt.candidateIds, [fragmentId]);
  assert.equal(boardUnit(prompted, shadowId).alive, true);
  assert.equal(boardUnit(prompted, fragmentId).power, 5);
  assert.deepEqual(await act("attack", { attackerId: shadowId, targetId: carterId }), prompted);
  assert.deepEqual(await act("resolve-memory-crystal", { unitId: carterId }), prompted);
  const undone = await act("undo");
  assert.equal(undone.memoryCrystalPrompt, null);
  assert.equal(undone.pendingEnemyAction.attackerId, carterId);

  await act("confirm-enemy");
  const resumed = await act("resolve-memory-crystal", { unitId: fragmentId });
  assert.equal(resumed.memoryCrystalPrompt, null);
  assert.equal(resumed.status, "PLAYER_TURN");
  assert.equal(boardUnit(resumed, fragmentId).power, 2);
  const protection = resumed.actionLog.findIndex(entry => entry.text.includes("【记忆结晶】发动"));
  const turnStarted = resumed.actionLog.findLastIndex(entry => entry.type === "system" && entry.text.includes("回合开始"));
  assert.ok(protection >= 0 && turnStarted > protection);
});
