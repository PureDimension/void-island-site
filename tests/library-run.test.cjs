const assert = require("node:assert/strict");
const { createHash } = require("node:crypto");
const { test } = require("node:test");
const { game } = require("../.server-build/game-scripts/LibraryRun1/script");
const { playerId, replayLibrary } = require("./support/library-replay.cjs");
const { stress, ...baseline } = require("./support/library-baseline.json");

const seat = { uuid: playerId, username: "乘客", avatar: "default", role: "user", joinedAt: 0 };

function createSpiReplay() {
  const script = game.createScript();
  let version = 0;
  let view;
  function dispatch(state, event) {
    const result = script.handleEvent(JSON.parse(JSON.stringify({
      state, event, version, seats: [seat], players: [seat],
      matchId: "library-replay", eventId: String(version++), occurredAt: 0,
    })));
    assert.ok(result.state);
    const [effect] = result.effects;
    view = (effect.view ?? effect.shared).data;
    if (effect.type === "enterSettlement") {
      assert.equal(state.finalResults, null);
      assert.equal(view.finalResults.outcome, result.state.finalResults.outcome);
    }
    return result.state;
  }
  return {
    setup: () => dispatch(null, { type: "matchStarted" }),
    project: () => view,
    execute: (state, { action, data, uuid }) => dispatch(state, { type: "playerAction", action, data, playerId: uuid }),
  };
}

test("图书馆经 SPI 重放旧引擎记录的完整状态和视图", () => {
  const traces = replayLibrary(createSpiReplay);
  assert.deepEqual(Object.fromEntries(Object.entries(traces).map(([key, trace]) => [key, trace.hash])), baseline);
});

if (process.env.LIBRARY_REPLAY_STRESS === "1") {
  test("图书馆通过同一 SPI 重放旧引擎的随机压力记录", () => {
    const seeds = Array.from({ length: 24 }, (_, index) => ((index + 1) * 2654435761) >>> 0);
    const traces = replayLibrary(createSpiReplay, { rounds: 180, seeds });
    assert.deepEqual({
      hash: createHash("sha256").update(JSON.stringify(traces)).digest("hex"),
      scenarios: Object.keys(traces).length,
      operations: Object.values(traces).reduce((count, trace) => count + trace.operations, 0),
    }, stress);
  });
}
