const { clone } = require("../engine/common");

function planGatewayAttack(runtime, state, { attacker, defender, controllerSide, source }) {
  const supportIds = runtime.sortByPriority(
    runtime.getFriendlySupportUnits(state, attacker, controllerSide === "enemy" ? attacker.side : controllerSide)
      .filter(unit => unit.alive && runtime.unitRoles(unit).includes("gateway-support")),
    controllerSide === "enemy" ? attacker : null
  ).map(unit => unit.id);
  return {
    kind: "gateway-burst",
    attackerId: attacker.id,
    defenderId: defender.id,
    supportIds,
    source,
    controllerSide,
  };
}

function begin(state, action, sequenceOwner) {
  return {
    key: `${state.battle.turn}-${action.attackerId}-${action.defenderId}-gateway-announce`,
    kind: "gateway-sequence",
    phase: "announce",
    gatewayId: action.attackerId,
    attackerId: action.attackerId,
    defenderId: action.defenderId,
    supportIds: clone(action.supportIds || []),
    supportIndex: -1,
    controllerSide: action.controllerSide || "enemy",
    source: action.source || "enemy-open-strike",
    sequenceOwner,
    dashed: true,
  };
}

function queueSupport(state, pendingAction, gateway, target, nextSupport) {
  state.battle.pendingEnemyAction = {
    ...pendingAction,
    key: `${state.battle.turn}-${gateway.id}-${target.id}-gateway-${nextSupport.index}`,
    phase: "support",
    attackerId: nextSupport.support.id,
    supportIndex: nextSupport.index,
    dashed: false,
  };
}

function findNextGatewaySupport(runtime, state, pendingAction, startIndex) {
  const supportIds = pendingAction.supportIds || [];
  for (let index = startIndex; index < supportIds.length; index += 1) {
    const support = runtime.findUnit(state.battle, supportIds[index]);
    if (support && support.alive) {
      return { support, index };
    }
  }
  return null;
}

function finishGatewaySequence(runtime, state, pendingAction, gateway, target) {
  if (gateway?.alive) {
    runtime.runHooks("afterCombat", state, {
      attacker: gateway,
      defender: target,
      source: pendingAction.source || "enemy-open-strike",
      gatewayBurst: true,
      controllerSide: pendingAction.controllerSide || gateway.side,
    }, [gateway]);
  }
  return { completed: true };
}

function advance(runtime, state, pendingAction) {
  const gateway = runtime.findUnit(state.battle, pendingAction.gatewayId || pendingAction.attackerId);
  const target = runtime.findUnit(state.battle, pendingAction.defenderId);

  if (!(gateway && gateway.alive)) {
    return { completed: true };
  }

  if (pendingAction.phase === "announce") {
    if (target?.alive) {
      runtime.runHooks("beforeCombat", state, {
        attacker: gateway,
        defender: target,
        source: pendingAction.source || "enemy-open-strike",
        controllerSide: pendingAction.controllerSide || gateway.side,
      }, [gateway]);
    }

    const nextSupport = target?.alive
      ? findNextGatewaySupport(runtime, state, pendingAction, 0)
      : null;

    if (!nextSupport || !target?.alive) {
      return finishGatewaySequence(runtime, state, pendingAction, gateway, target);
    }

    queueSupport(state, pendingAction, gateway, target, nextSupport);
    return { completed: false };
  }

  const currentSupport = runtime.findUnit(state.battle, pendingAction.attackerId);
  if (currentSupport?.alive && target?.alive) {
    runtime.settleCombatOutcome(state, {
      attacker: currentSupport,
      defender: target,
      source: pendingAction.sequenceOwner === "player" ? "player-gateway-chain" : "enemy-gateway-chain",
      controllerId: gateway.id,
      controllerSide: pendingAction.controllerSide || gateway.side,
    });
  }

  const nextSupport = target?.alive
    ? findNextGatewaySupport(runtime, state, pendingAction, (pendingAction.supportIndex || 0) + 1)
    : null;

  if (nextSupport && target?.alive) {
    queueSupport(state, pendingAction, gateway, target, nextSupport);
    return { completed: false };
  }

  return finishGatewaySequence(runtime, state, pendingAction, gateway, target);
}

const gatewayAction = { begin, advance, canSkip: action => action.phase !== "support" };

const gatewayActions = { "gateway-burst": gatewayAction, "gateway-sequence": gatewayAction };

module.exports = { gatewayActions, planGatewayAttack };
