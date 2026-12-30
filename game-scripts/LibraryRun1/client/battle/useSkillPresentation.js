import { useEffect, useRef, useState } from "react";
import { canSkipEnemyAction } from "../../engine/pendingAction";
import { easeInOutCubic } from "../animationTiming";

function nodeCenter(node) {
  const rect = node.getBoundingClientRect();
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
}

export function useSkillPresentation({
  allUnits, battle, battleEventPage, enemyConfirm, onAction, stageRef, nodeRefs, inspect, clearSelection,
}) {
  const dragPointerRef = useRef(null);
  const [spaceReorg, setSpaceReorg] = useState(null);
  const [timeElapseFx, setTimeElapseFx] = useState(null);
  const [skippedTurnBadge, setSkippedTurnBadge] = useState(null);
  const skillTimersRef = useRef([]);

  const skippedTurnUnitId = timeElapseFx?.active ? (battle?.stageRuntime?.timeElapseSkippedUnitId || null) : null;

  useEffect(() => () => clearSkillTimers(), []);

  useEffect(() => {
    clearSkillTimers();
    setSpaceReorg(null);
    setTimeElapseFx(null);
    setSkippedTurnBadge(null);
  }, [battle?.stageId]);

  useEffect(() => {
    if (!(spaceReorg?.active && spaceReorg.dragging && spaceReorg.sourceId)) {
      return undefined;
    }

    const handlePointerMove = (event) => {
      if (dragPointerRef.current !== null && event.pointerId !== dragPointerRef.current) {
        return;
      }
      setSpaceReorg((current) => current ? {
        ...current,
        dragChain: buildConnectionToPoint(current.sourceId, event.clientX, event.clientY),
      } : current);
    };

    const handlePointerUp = (event) => {
      if (dragPointerRef.current !== null && event.pointerId !== dragPointerRef.current) {
        return;
      }
      dragPointerRef.current = null;
      const sourceUnit = allUnits.find((unit) => unit.id === spaceReorg.sourceId);
      const targetUnit = findPointerUnit(event.clientX, event.clientY);
      const maxTransfer = Math.max(0, sourceUnit?.power || 0);

      if (!(targetUnit && targetUnit.id !== spaceReorg.sourceId && targetUnit.alive && maxTransfer >= 0)) {
        setSpaceReorg((current) => current ? {
          ...current,
          dragging: false,
          phase: "select-source",
          sourceId: null,
          targetId: null,
          chain: null,
          dragChain: null,
          message: "请从需要减少 POWER 的单位拖向需要增加 POWER 的单位。",
        } : current);
        return;
      }

      const chain = buildConnection(spaceReorg.sourceId, targetUnit.id);
      setSpaceReorg((current) => current ? {
        ...current,
        dragging: false,
        phase: "amount",
        targetId: targetUnit.id,
        chain,
        dragChain: null,
        amountMin: 0,
        amountMax: maxTransfer,
        amountValue: Math.min(Math.max(current.amountValue ?? 0, 0), maxTransfer),
        message: "请选择要转移的 POWER 数值。",
      } : current);
    };

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
    };
  }, [spaceReorg?.active, spaceReorg?.dragging, spaceReorg?.sourceId, allUnits]);

  useEffect(() => {
    if (!(spaceReorg?.active && (spaceReorg.sourceFloat || spaceReorg.targetFloat))) {
      return undefined;
    }

    const timer = setInterval(() => {
      setSpaceReorg((current) => {
        if (!current?.active) {
          return current;
        }
        const updateFloat = (item) => {
          if (!item) {
            return item;
          }
          const progress = Math.min(1, Math.max(0, (Date.now() - item.start) / item.duration));
          const eased = easeInOutCubic(progress);
          const value = item.from + (item.to - item.from) * eased;
          return {
            ...item,
            text: value.toFixed(3),
          };
        };
        return {
          ...current,
          sourceFloat: updateFloat(current.sourceFloat),
          targetFloat: updateFloat(current.targetFloat),
        };
      });
    }, 33);

    return () => clearInterval(timer);
  }, [spaceReorg?.active, spaceReorg?.sourceFloat?.start, spaceReorg?.targetFloat?.start]);

  useEffect(() => {
    if (!(spaceReorg?.active && spaceReorg.sourceId && spaceReorg.targetId)) {
      return;
    }
    const chain = buildConnection(spaceReorg.sourceId, spaceReorg.targetId);
    if (!chain) {
      return;
    }
    setSpaceReorg((current) => {
      if (!(current?.active && current.sourceId === spaceReorg.sourceId && current.targetId === spaceReorg.targetId)) {
        return current;
      }
      return { ...current, chain };
    });
  }, [spaceReorg?.active, spaceReorg?.sourceId, spaceReorg?.targetId, battle?.actionLog]);

  const canUseTimeElapseInConfirm = battle?.status === "ENEMY_CONFIRM" && canSkipEnemyAction(enemyConfirm);

  const buildConnectionToPoint = (sourceId, clientX, clientY) => {
    const stage = stageRef.current;
    const source = nodeRefs.current[sourceId];
    if (!stage || !source) return null;

    const bounds = stage.getBoundingClientRect();
    const from = nodeCenter(source);
    const px1 = from.x - bounds.left;
    const py1 = from.y - bounds.top;
    const px2 = clientX - bounds.left;
    const py2 = clientY - bounds.top;
    return {
      x1: px1 / bounds.width * 100,
      y1: py1 / bounds.height * 100,
      x2: px2 / bounds.width * 100,
      y2: py2 / bounds.height * 100,
      px1, py1, px2, py2,
    };
  };

  const buildConnection = (sourceId, targetId) => {
    const target = nodeRefs.current[targetId];
    if (!sourceId || !targetId || !target) return null;
    const { x, y } = nodeCenter(target);
    return buildConnectionToPoint(sourceId, x, y);
  };

  useEffect(() => {
    if (!(timeElapseFx?.active && skippedTurnUnitId)) {
      setSkippedTurnBadge(null);
      return;
    }
    const stageNode = stageRef.current;
    const unitNode = nodeRefs.current[skippedTurnUnitId];
    if (!(stageNode && unitNode)) {
      setSkippedTurnBadge(null);
      return;
    }
    const stageRect = stageNode.getBoundingClientRect();
    const unitRect = unitNode.getBoundingClientRect();
    setSkippedTurnBadge({
      x: ((unitRect.left + unitRect.width / 2 - stageRect.left) / stageRect.width) * 100,
      y: ((unitRect.top - stageRect.top) / stageRect.height) * 100,
    });
  }, [timeElapseFx?.active, skippedTurnUnitId, battle?.actionLog?.length]);

  const queueSkillTimer = (callback, delay) => {
    const timer = setTimeout(callback, delay);
    skillTimersRef.current.push(timer);
  };

  const clearSkillTimers = () => {
    skillTimersRef.current.forEach((timer) => clearTimeout(timer));
    skillTimersRef.current = [];
  };

  const findPointerUnit = (clientX, clientY, fallbackTarget = null) => {
    const target = fallbackTarget || (typeof document !== "undefined"
      ? document.elementFromPoint(clientX, clientY)
      : null);
    const button = target?.closest?.("[data-unit-id]");
    if (!button) {
      return null;
    }
    const unitId = button.getAttribute("data-unit-id");
    return allUnits.find((unit) => unit.id === unitId) || null;
  };

  const beginSpaceReorg = (skill) => {
    if (!(skill && battle?.status === "PLAYER_TURN" && !enemyConfirm) || battleEventPage) {
      return;
    }
    clearSkillTimers();
    clearSelection();
    setSpaceReorg({
      active: true,
      casterId: "p-robot",
      skill,
      phase: "select-source",
      sourceId: null,
      targetId: null,
      chain: null,
      dragging: false,
      amountMin: 0,
      amountMax: 0,
      amountValue: 0,
      message: "请从需要减少 POWER 的己方单位拖向需要增加 POWER 的其他单位。",
      dragChain: null,
      sourceFloat: null,
      targetFloat: null,
    });
  };

  const finishSpaceReorg = () => {
    clearSkillTimers();
    setSpaceReorg(null);
  };

  const beginTimeElapse = (skill) => {
    if (!(skill && canUseTimeElapseInConfirm) || timeElapseFx?.active || battleEventPage) {
      return;
    }
    if (!onAction("time-elapse", { casterId: "p-robot", actionKey: enemyConfirm?.key }, 3650)) return;
    clearSkillTimers();
    clearSelection();
    setTimeElapseFx({ active: true, phase: "drop" });

    queueSkillTimer(() => {
      setTimeElapseFx((current) => current ? { ...current, phase: "turn-pop" } : current);
    }, 2800);
    queueSkillTimer(() => {
      setTimeElapseFx((current) => current ? { ...current, phase: "fade-out" } : current);
    }, 5000);
    queueSkillTimer(() => setTimeElapseFx(null), 5900);
  };

  const executeSpaceReorg = (overlayState, amount) => {
    if (!overlayState?.sourceId || !overlayState?.targetId) {
      return;
    }
    const sourceUnit = allUnits.find((unit) => unit.id === overlayState.sourceId);
    const targetUnit = allUnits.find((unit) => unit.id === overlayState.targetId);
    if (!(sourceUnit && targetUnit)) {
      finishSpaceReorg();
      return;
    }

    if (!onAction("space-reorg", {
      casterId: overlayState.casterId,
      sourceId: overlayState.sourceId,
      targetId: overlayState.targetId,
      amount,
      stageId: battle.stageId,
      turn: battle.turn,
    }, 6200)) return;

    const startedAt = Date.now();
    const sourceFloat = {
      from: sourceUnit.power,
      to: sourceUnit.power - amount,
      start: startedAt,
      duration: 3400,
      text: String(sourceUnit.power.toFixed(3)),
      style: { left: `calc(${overlayState.chain?.x1 || 50}% - 3rem)`, top: `calc(${overlayState.chain?.y1 || 50}% - 3.6rem)` },
    };
    const targetFloat = {
      from: targetUnit.power,
      to: targetUnit.power + amount,
      start: startedAt,
      duration: 3400,
      text: String(targetUnit.power.toFixed(3)),
      style: { left: `calc(${overlayState.chain?.x2 || 50}% - 3rem)`, top: `calc(${overlayState.chain?.y2 || 50}% - 3.6rem)` },
    };

    setSpaceReorg((current) => ({
      ...current,
      phase: "animating",
      message: "空间质正在重组，请稍候……",
      sourceFloat,
      targetFloat,
      dragging: false,
    }));

    queueSkillTimer(() => {
      setSpaceReorg((current) => current ? {
        ...current,
        phase: "release",
        message: "重组完成，正在解除共振场。",
      } : current);
    }, 3900);

    queueSkillTimer(() => {
      inspect(overlayState.targetId);
      finishSpaceReorg();
    }, 6200);
  };

  const handleSpaceReorgPointerDown = (event) => {
    if (!(spaceReorg?.active) || spaceReorg.phase === "amount" || spaceReorg.phase === "animating" || spaceReorg.phase === "release") {
      return;
    }
    if (event.button !== 0) {
      return;
    }
    const unit = findPointerUnit(event.clientX, event.clientY, event.target);
    if (!(unit && unit.alive && (unit.baseSide ?? unit.side) === "player")) {
      return;
    }
    event.preventDefault();
    dragPointerRef.current = event.pointerId;
    inspect(unit.id);
    setSpaceReorg((current) => current ? {
      ...current,
      sourceId: unit.id,
      targetId: null,
      chain: null,
      dragChain: buildConnectionToPoint(unit.id, event.clientX, event.clientY),
      dragging: true,
      phase: "dragging",
      message: "拖到需要增加 POWER 的其他单位上，松开即可完成连接。",
    } : current);
  };

  function activateSkill(skill) {
    if (skill.key === "space-reorg") beginSpaceReorg(skill);
    else if (skill.key === "time-elapse") beginTimeElapse(skill);
  }

  return {
    spaceReorg, timeElapseFx, skippedTurnBadge, skippedTurnUnitId,
    activateSkill, onPointerDown: handleSpaceReorgPointerDown,
    changeAmount: amount => setSpaceReorg(current => current && { ...current, amountValue: amount }),
    confirmAmount: amount => executeSpaceReorg(spaceReorg, amount),
  };
}
