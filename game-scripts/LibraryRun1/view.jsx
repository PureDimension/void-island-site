import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useActionPresentation } from "./client/useActionPresentation";
const {
  buildCenterFeed: modelBuildCenterFeed,
  getUnitDisplayMode: modelGetUnitDisplayMode,
  isManualTargetable: modelIsManualTargetable,
  isPlayerCommandable: modelIsPlayerCommandable,
  canPlayerChooseTarget: modelCanPlayerChooseTarget,
  getForcedTargetId: modelGetForcedTargetId,
  getVirusState: modelGetVirusState,
  hasLockedTarget: modelHasLockedTarget,
  getStage3Polarity: modelGetStage3Polarity,
} = require("./client/battleModel");
const { VIRUS_BUFF } = require("./data/buffs");
const { getStoryBackground } = require("./data/backgrounds");
const { getTipsForStage } = require("./data/tips");
import { MusicPlayIcon, MusicPauseIcon, useStageMusic } from "./client/music";
import { StoryView } from "./client/Story";
import { LogOverlay, RulesOverlay, ModeSelectOverlay, TipsOverlay, TipDetailOverlay, FailureOverlay, ResultOverlay, MemoryCrystalOverlay } from "./client/overlays";
import { ArrowLayer, SpaceReorgOverlay, TimeElapseOverlay } from "./client/battle/animations";
import { hasHighlight, UnitCell } from "./client/battle/UnitCell";
import { SidePanel } from "./client/battle/SidePanel";
import { GuideCard, BattleEventCard, Stage3TimeLoopOverlay } from "./client/battle/overlays";
import { useSkillPresentation } from "./client/battle/useSkillPresentation";
import { useBattleViewport } from "./client/battle/useBattleViewport";
import { StyleBlock } from "./client/LibraryStyles";

function findHighlightedUnit(step) {
  return step?.highlights?.find((item) => item.type === "unit")?.id || null;
}

export default function LibraryRun1View({ gameState: serverState, settlement, onAction: sendAction, musicControl }) {
  const { state: gameState, animatedAction, submit: onAction } = useActionPresentation(serverState, sendAction);
  const rootRef = useRef(null);
  const stageRef = useRef(null);
  const nodeRefs = useRef({});

  const [selectedAttackerId, setSelectedAttackerId] = useState(null);
  const [selectedTargetId, setSelectedTargetId] = useState(null);
  const [inspectId, setInspectId] = useState(null);
  const [showLog, setShowLog] = useState(false);
  const [showRules, setShowRules] = useState(false);
  const [showTips, setShowTips] = useState(false);
  const [openTipId, setOpenTipId] = useState(null);
  const [arrow, setArrow] = useState(null);
  const [selectionNotice, setSelectionNotice] = useState(null);
  useBattleViewport(rootRef, gameState?.phase !== "STORY" && gameState?.phase !== "MODE_SELECT");
  const music = useStageMusic(gameState);
  const musicAction = useRef(music.toggle);
  useLayoutEffect(() => { musicAction.current = music.toggle; }, [music.toggle]);
  useLayoutEffect(() => musicControl?.register(() => musicAction.current()), [musicControl]);
  const isStoryPhase = gameState?.phase === "STORY";
  const isModeSelectPhase = gameState?.phase === "MODE_SELECT";

  const battle = gameState?.battle || null;
  const rootBackground = useMemo(
    () => getStoryBackground(gameState?.storyBackground || "default"),
    [gameState?.storyBackground]
  );
  const enemyConfirm = battle?.pendingEnemyAction || null;
  const displayTurn = enemyConfirm ? Math.max(1, (battle?.turn || 1) - 1) : (battle?.turn || 1);

  const guideStep = battle?.currentGuideStep || null;
  const battleEventPage = battle?.eventState?.active
    ? battle.eventState.active.pages?.[battle.eventState.active.index] || null
    : null;

  const allUnits = useMemo(
    () => (battle ? [...battle.playerUnits, ...battle.enemyUnits] : []),
    [battle]
  );
  const playerUnits = useMemo(
    () => allUnits
      .filter((unit) => (unit.baseSide ?? unit.side) === "player")
      .sort((a, b) => a.slot - b.slot),
    [allUnits]
  );
  const enemyUnits = useMemo(
    () => allUnits
      .filter((unit) => (unit.baseSide ?? unit.side) === "enemy")
      .sort((a, b) => a.slot - b.slot),
    [allUnits]
  );
  const stage3PlayerRowScrollable = battle?.stageId === "stage3-core" && playerUnits.length > 6;
  const stage3CurrentAttackerId = useMemo(() => {
    if (battle?.stageId !== "stage3-core") {
      return null;
    }
    if (enemyConfirm?.attackerId) {
      return enemyConfirm.attackerId;
    }
    const attackerOrder = [
      "s3-book-element",
      "s3-book-strength",
      "s3-book-soul",
      "s3-book-space",
      "s3-alchemist-carter",
    ];
    const attackerId = attackerOrder[(Math.max(1, displayTurn) - 1) % attackerOrder.length];
    return allUnits.find((unit) => unit.id === attackerId && unit.alive)?.id || null;
  }, [allUnits, battle?.stageId, displayTurn, enemyConfirm?.attackerId]);
  const stage3UpcomingCoopIds = useMemo(() => {
    if (!(battle?.stageId === "stage3-core" && battle?.stageRuntime?.stage3CooperationEnabled && stage3CurrentAttackerId)) {
      return [];
    }

    const findAliveUnit = (unitId) => allUnits.find((unit) => unit.id === unitId && unit.alive) || null;
    const result = [];
    const visited = new Set([stage3CurrentAttackerId]);
    let current = findAliveUnit(stage3CurrentAttackerId);

    while (current?.alive) {
      const currentPolarity = modelGetStage3Polarity(current);
      if (!currentPolarity) {
        break;
      }

      const partner = findAliveUnit(current.runtimeState?.stage3CoopPartnerId);
      if (
        !(
          partner
          && !visited.has(partner.id)
          && partner.runtimeState?.stage3NoAttackTurn !== battle?.turn
        )
      ) {
        break;
      }

      const partnerPolarity = modelGetStage3Polarity(partner);
      if (!partnerPolarity) {
        break;
      }
      const isOpposite = (
        (currentPolarity === "upright" && partnerPolarity === "reversed")
        || (currentPolarity === "reversed" && partnerPolarity === "upright")
      );
      if (!isOpposite) {
        break;
      }

      result.push(partner.id);
      visited.add(partner.id);
      current = partner;
    }

    return result;
  }, [allUnits, battle?.stageId, battle?.stageRuntime?.stage3CooperationEnabled, battle?.turn, stage3CurrentAttackerId]);

  const selectedAttacker = allUnits.find((unit) => unit.id === selectedAttackerId) || null;
  const selectedTarget = allUnits.find((unit) => unit.id === selectedTargetId) || null;
  const memoryCrystalPrompt = battle?.memoryCrystalPrompt || null;
  const memoryCrystalCandidates = useMemo(
    () => (memoryCrystalPrompt?.candidateIds || [])
      .map((unitId) => allUnits.find((unit) => unit.id === unitId))
      .filter(Boolean),
    [allUnits, memoryCrystalPrompt?.candidateIds]
  );
  const skills = useSkillPresentation({
    allUnits, battle, battleEventPage, enemyConfirm, onAction, stageRef, nodeRefs, inspect: setInspectId,
    clearSelection() {
      setSelectionNotice(null);
      setSelectedAttackerId(null);
      setSelectedTargetId(null);
    },
  });
  const { spaceReorg, timeElapseFx, skippedTurnBadge, skippedTurnUnitId } = skills;
  const activeSkillOverlay = spaceReorg?.active || timeElapseFx?.active;
  const forcedTargetId = selectedAttacker ? modelGetForcedTargetId(battle, selectedAttacker) : null;
  const stageTips = useMemo(() => getTipsForStage(battle?.stageId), [battle?.stageId]);
  const revealedTipIds = battle?.stageId ? (gameState?.campaign?.revealedTips?.[battle.stageId] || []) : [];
  const inspectedUnit = allUnits.find((unit) => unit.id === inspectId)
    || selectedAttacker
    || playerUnits.find((unit) => unit.alive)
    || enemyUnits.find((unit) => unit.alive)
    || null;

  const centerFeed = useMemo(() => modelBuildCenterFeed(battle?.actionLog || []), [battle?.actionLog]);
  const tipItems = useMemo(() => {
    const revealed = new Set(revealedTipIds);
    return stageTips.map((tip) => {
      const available = (tip.require || []).every((id) => revealed.has(id));
      const isRevealed = revealed.has(tip.id);
      return {
        ...tip,
        status: isRevealed ? "revealed" : (available ? "available" : "locked"),
        text: isRevealed || available ? tip.teaser : "",
      };
    });
  }, [stageTips, revealedTipIds]);
  const openTipItem = useMemo(
    () => tipItems.find((item) => item.id === openTipId && item.status === "revealed") || null,
    [tipItems, openTipId]
  );
  const incomingAntibodyTargetId = useMemo(() => {
    if (!enemyConfirm?.attackerId) {
      return null;
    }
    const attacker = allUnits.find((unit) => unit.id === enemyConfirm.attackerId);
    if (!(attacker && (attacker.abilityCode === "macrophage-command" || attacker.abilityCode === "gateway-b-cell"))) {
      return null;
    }

    const sameSideUnits = allUnits
      .filter((unit) => unit.alive)
      .filter((unit) => (unit.baseSide ?? unit.side) === (attacker.baseSide ?? attacker.side))
      .filter((unit) => Object.values(unit.buffs || {}).every((value) => !value));

    if (!sameSideUnits.length) {
      return null;
    }

    const sorted = [...sameSideUnits].sort((left, right) => {
      if (attacker.abilityCode === "gateway-b-cell") {
        if (right.power !== left.power) {
          return right.power - left.power;
        }
      } else if (left.power !== right.power) {
        return left.power - right.power;
      }
      return left.slot - right.slot;
    });

    return sorted[0]?.id || null;
  }, [enemyConfirm, allUnits]);
  const getDisplayedVirusState = (unit) => {
    const currentState = modelGetVirusState(unit);
    if (!(unit && enemyConfirm && currentState === "active" && unit.buffs?.[VIRUS_BUFF] > 0)) {
      return currentState;
    }
    const currentTurn = battle?.turn || 1;
    const previousTurn = Math.max(0, currentTurn - 1);
    if (previousTurn < unit.power && currentTurn >= unit.power) {
      return "latent";
    }
    return currentState;
  };
  useEffect(() => {
    if (!battle) {
      return;
    }
    const defaultUnit = battle.playerUnits.find((unit) => unit.id === "p-robot" && unit.alive)
      || battle.playerUnits.find((unit) => unit.alive)
      || battle.enemyUnits.find((unit) => unit.alive)
      || null;
    setSelectedAttackerId(defaultUnit?.side === "player" ? defaultUnit.id : null);
    setSelectedTargetId(null);
    setInspectId(defaultUnit?.id || null);
    setArrow(null);
  }, [battle?.stageId]);

  useEffect(() => {
    if (!selectionNotice) {
      return undefined;
    }
    const timer = setTimeout(() => setSelectionNotice(null), 1600);
    return () => clearTimeout(timer);
  }, [selectionNotice]);

  useEffect(() => {
    const highlightedId = findHighlightedUnit(guideStep);
    if (highlightedId) {
      setInspectId(highlightedId);
    }
  }, [guideStep]);

  useEffect(() => {
    setOpenTipId(null);
  }, [battle?.stageId]);

  useEffect(() => {
    if (enemyConfirm?.defenderId) {
      setInspectId(enemyConfirm.defenderId);
    }
  }, [enemyConfirm?.defenderId]);

  useEffect(() => {
    const sourceId = enemyConfirm?.attackerId || selectedAttackerId;
    const targetId = enemyConfirm?.defenderId || selectedTargetId;

    if (!sourceId || !targetId) {
      setArrow(null);
      return;
    }

    const stageNode = stageRef.current;
    const sourceNode = nodeRefs.current[sourceId];
    const targetNode = nodeRefs.current[targetId];
    if (!stageNode || !sourceNode || !targetNode) {
      return;
    }

    const stageRect = stageNode.getBoundingClientRect();
    const sourceRect = sourceNode.getBoundingClientRect();
    const targetRect = targetNode.getBoundingClientRect();

    const sourceCenterX = sourceRect.left + sourceRect.width / 2;
    const sourceCenterY = sourceRect.top + sourceRect.height / 2;
    const targetCenterX = targetRect.left + targetRect.width / 2;
    const targetCenterY = targetRect.top + targetRect.height / 2;

    let sourceX = sourceCenterX;
    let sourceY = sourceCenterY;
    let targetX = targetCenterX;
    let targetY = targetCenterY;

    if (sourceCenterY < targetCenterY - 6) {
      sourceY = sourceRect.bottom - 3;
      targetY = targetRect.top + 3;
    } else if (sourceCenterY > targetCenterY + 6) {
      sourceY = sourceRect.top + 3;
      targetY = targetRect.bottom - 3;
    } else if (sourceCenterX < targetCenterX) {
      sourceX = sourceRect.right - 3;
      targetX = targetRect.left + 3;
    } else {
      sourceX = sourceRect.left + 3;
      targetX = targetRect.right - 3;
    }

    const x1 = ((sourceX - stageRect.left) / stageRect.width) * 100;
    const y1 = ((sourceY - stageRect.top) / stageRect.height) * 100;
    const x2 = ((targetX - stageRect.left) / stageRect.width) * 100;
    const y2 = ((targetY - stageRect.top) / stageRect.height) * 100;

    setArrow({
      x1,
      y1,
      x2,
      y2,
      hostile: enemyConfirm ? enemyConfirm.controllerSide === "enemy" : false,
      dashed: !!enemyConfirm?.dashed,
    });
  }, [selectedAttackerId, selectedTargetId, enemyConfirm, battle?.actionLog]);

  useEffect(() => {
    if (!selectedTarget || enemyConfirm) {
      return;
    }
    if (!isTargetCandidate(selectedTarget)) {
      setSelectedTargetId(null);
    }
  }, [selectedTargetId, selectedAttackerId, enemyConfirm, battle]);

  useEffect(() => {
    if (enemyConfirm) {
      return;
    }
    if (!selectedAttacker) {
      if (selectedTargetId) {
        setSelectedTargetId(null);
      }
      return;
    }
    if (forcedTargetId) {
      if (selectedTargetId !== forcedTargetId) {
        setSelectedTargetId(forcedTargetId);
      }
      return;
    }
    if (modelHasLockedTarget(selectedAttacker)) {
      if (selectedTargetId) {
        setSelectedTargetId(null);
      }
      setSelectionNotice("\u65e0\u53ef\u6307\u5b9a\u7684\u76ee\u6807");
      return;
    }
    if (selectedTargetId && !isTargetCandidate(selectedTarget, selectedAttacker)) {
      setSelectedTargetId(null);
    }
  }, [
    selectedAttackerId,
    forcedTargetId,
    selectedTargetId,
    enemyConfirm,
    battle?.turn,
    battle?.actionLog?.length,
  ]);

  const confirmControllerSide = enemyConfirm?.controllerSide || null;
  const confirmAttackerId = enemyConfirm?.attackerId || null;
  const confirmDefenderId = enemyConfirm?.defenderId || null;
  const dissonanceWarnings = useMemo(() => {
    const previewAttacker = enemyConfirm
      ? allUnits.find((unit) => unit.id === enemyConfirm.attackerId)
      : selectedAttacker;
    const previewDefender = enemyConfirm
      ? allUnits.find((unit) => unit.id === enemyConfirm.defenderId)
      : selectedTarget;

    if (!(previewAttacker && previewDefender)) {
      return [];
    }

    return [previewAttacker, previewDefender]
      .filter((unit) => unit?.runtimeState?.selfPowerFixed != null)
      .map((holder) => {
        const holderSide = holder.side === "enemy" ? "敌方" : "己方";
        return {
          key: `${holder.id}-${holder.runtimeState.selfPowerFixed}`,
          side: holder.side,
          text: `由于${holderSide}单位持有【认知失调】，该单位本场战斗自身POWER被视为${holder.runtimeState.selfPowerFixed}。`,
        };
      });
  }, [enemyConfirm, allUnits, selectedAttacker, selectedTarget]);
  const isAttackerCandidate = (unit) => !!(
    unit
    && unit.alive
    && modelIsPlayerCommandable(unit)
    && !enemyConfirm
    && !battleEventPage
  );

  const isTargetCandidate = (unit, attacker = selectedAttacker) => !!(
    attacker
    && attacker.alive
    && unit
    && unit.alive
    && !enemyConfirm
    && !battleEventPage
    && modelIsManualTargetable(unit)
    && modelCanPlayerChooseTarget(battle, attacker, unit)
  );

  const canAttack = !!(
    selectedAttacker
    && selectedTarget
    && selectedAttacker.alive
    && selectedTarget.alive
    && battle?.status === "PLAYER_TURN"
    && !enemyConfirm
    && !battleEventPage
    && !activeSkillOverlay
    && isTargetCandidate(selectedTarget, selectedAttacker)
  );

  const registerNode = (id) => (node) => {
    if (node) {
      nodeRefs.current[id] = node;
    }
  };

  const selectAttacker = (unit) => {
    setInspectId(unit.id);
    if (spaceReorg?.active) {
      return;
    }

    if (!isAttackerCandidate(unit)) {
      return;
    }
    if (selectedAttackerId === unit.id) {
      setSelectedAttackerId(null);
      setSelectedTargetId(null);
      return;
    }
    setSelectedAttackerId(unit.id);
    if (selectedTargetId === unit.id) {
      setSelectedTargetId(null);
    }
    if (modelHasLockedTarget(unit) && !modelGetForcedTargetId(battle, unit)) {
      setSelectionNotice("\u65e0\u53ef\u6307\u5b9a\u7684\u76ee\u6807");
    } else {
      setSelectionNotice(null);
    }
  };

  const selectTarget = (unit) => {
    setInspectId(unit.id);
    if (spaceReorg?.active) {
      return;
    }
    if (selectedAttacker && modelHasLockedTarget(selectedAttacker)) {
      if (!modelGetForcedTargetId(battle, selectedAttacker)) {
        setSelectionNotice("\u65e0\u53ef\u6307\u5b9a\u7684\u76ee\u6807");
      }
      return;
    }
    if (!isTargetCandidate(unit)) {
      return;
    }
    setSelectedTargetId(unit.id);
  };

  const selectEnemyRowUnit = (unit) => {
    setInspectId(unit.id);
    if (spaceReorg?.active) {
      return;
    }
    if (isAttackerCandidate(unit) && (!selectedAttacker || selectedAttacker.id !== unit.id)) {
      setSelectedAttackerId(unit.id);
      if (selectedTargetId === unit.id) {
        setSelectedTargetId(null);
      }
      if (modelHasLockedTarget(unit) && !modelGetForcedTargetId(battle, unit)) {
        setSelectionNotice("\u65e0\u53ef\u6307\u5b9a\u7684\u76ee\u6807");
      } else {
        setSelectionNotice(null);
      }
      return;
    }
    if (selectedAttacker && modelHasLockedTarget(selectedAttacker)) {
      if (!modelGetForcedTargetId(battle, selectedAttacker)) {
        setSelectionNotice("\u65e0\u53ef\u6307\u5b9a\u7684\u76ee\u6807");
      }
      return;
    }
    if (isTargetCandidate(unit)) {
      setSelectedTargetId(unit.id);
    }
  };

  const handleAttack = () => {
    if (!canAttack) {
      return;
    }
    onAction("attack", {
      attackerId: selectedAttacker.id,
      targetId: selectedTarget.id,
    });
    setInspectId(selectedTarget.id);
  };

  const handleConfirmEnemy = () => {
    onAction("confirm-enemy", {});
    setSelectedTargetId(null);
    setArrow(null);
  };

  const handleBack = () => {
    if (spaceReorg?.active) {
      finishSpaceReorg();
      return;
    }
    if (guideStep?.mode === "undo") {
      onAction("guide-undo", {});
      setSelectedTargetId(null);
      setArrow(null);
      return;
    }
    setSelectedTargetId(null);
    setArrow(null);
    onAction("undo", {});
  };

  const handleTipSelect = (item) => {
    if (item.status === "locked") {
      return;
    }
    if (item.status === "revealed") {
      setOpenTipId(item.id);
      return;
    }
    onAction("reveal-tip", { tipId: item.id });
    setOpenTipId(item.id);
  };

  function renderUnit(unit, isEnemyRow) {
    const isDisguise = !isEnemyRow && modelGetUnitDisplayMode(unit) === "split";
    return (
      <UnitCell
        key={unit.id}
        unit={unit}
        gameState={gameState}
        inspected={inspectId === unit.id}
        guideGlow={hasHighlight(guideStep, "unit", unit.id) || hasHighlight(guideStep, "area", "power-readout")}
        attackerReady={isAttackerCandidate(unit)}
        attackerSelected={selectedAttackerId === unit.id}
        targetReady={(isEnemyRow || isDisguise) && isTargetCandidate(unit)}
        targetSelected={selectedTargetId === unit.id}
        friendlyAttacker={confirmAttackerId === unit.id && confirmControllerSide === "player"}
        friendlyDefender={confirmDefenderId === unit.id && confirmControllerSide === "enemy"}
        hostileAttacker={confirmAttackerId === unit.id && confirmControllerSide === "enemy"}
        hostileDefender={confirmDefenderId === unit.id && confirmControllerSide === "player"}
        onClick={() => isEnemyRow ? selectEnemyRowUnit(unit) : selectAttacker(unit)}
        onTopClick={isDisguise ? () => selectTarget(unit) : null}
        onBottomClick={isDisguise ? () => selectAttacker(unit) : null}
        onCancelAttacker={selectedAttackerId === unit.id ? () => {
          setSelectedAttackerId(null);
          setSelectedTargetId(null);
        } : null}
        onCancelTarget={selectedTargetId === unit.id ? () => setSelectedTargetId(null) : null}
        incomingBuffText={incomingAntibodyTargetId === unit.id ? "将要在攻击前获得抗体" : null}
        spaceReorgSource={spaceReorg?.sourceId === unit.id}
        spaceReorgTarget={spaceReorg?.targetId === unit.id}
        virusStateOverride={getDisplayedVirusState(unit)}
        timeSkipHighlight={skippedTurnUnitId === unit.id}
        stage3CurrentAttacker={isEnemyRow && stage3CurrentAttackerId === unit.id}
        stage3UpcomingCoop={isEnemyRow && stage3UpcomingCoopIds.includes(unit.id)}
        registerRef={registerNode(unit.id)}
      />
    );
  }

  if (!gameState) {
    return (
      <div className="library-run-root">
        <StyleBlock />
      </div>
    );
  }

  return (
    <div className={`library-run-root ${rootBackground.rootClassName || ""}`.trim()} ref={rootRef}>
      <div className="scene-backdrop-stack" aria-hidden="true">
        {rootBackground.layers.map((layer, index) => (
          <div key={`${rootBackground.key}-${index}`} className={layer.className} />
        ))}
      </div>
      <audio ref={music.audioRef} hidden />
      <audio ref={music.sampleRef} hidden />
      <div className="battle-toolbar">
        {!isStoryPhase && !isModeSelectPhase ? (
          <>
            <div className="mini-status">Turn {displayTurn}</div>
            <button
              type="button"
              className={`mini-button ${hasHighlight(guideStep, "area", "toolbar-back") ? "guide-glow" : ""}`}
              onClick={handleBack}
              disabled={Boolean(animatedAction)}
            >
              BACK
            </button>
            <button
              type="button"
              className={`mini-button ${hasHighlight(guideStep, "area", "toolbar-rules") ? "guide-glow" : ""}`}
              onClick={() => setShowRules(true)}
            >
              RULES
            </button>
            <button
              type="button"
              className={`mini-button ${hasHighlight(guideStep, "area", "toolbar-tips") ? "guide-glow" : ""}`}
              onClick={() => setShowTips(true)}
            >
              TIPS
            </button>
            <button
              type="button"
              className={`mini-button ${hasHighlight(guideStep, "area", "toolbar-log") ? "guide-glow" : ""}`}
              onClick={() => setShowLog(true)}
            >
              LOG
            </button>
          </>
        ) : null}
        <button
          type="button"
          className={`mini-button music-button ${music.isPlaying ? "strong" : ""}`}
          onClick={musicControl?.run ?? music.toggle}
          title={music.track ? `${music.track.source} / ${music.track.title}` : "BGM"}
        >
          {music.isPlaying ? <MusicPauseIcon /> : <MusicPlayIcon />}
        </button>
      </div>

      {music.notice ? (
        <button type="button" className="music-notice fade-in" onClick={() => music.setNotice(null)}>
          <div className="music-notice-kicker">NOW PLAYING</div>
          <div className="music-notice-title">{music.notice.title}</div>
          <div className="music-notice-copy">借用来源：{music.notice.source}</div>
          <div className="music-notice-copy">音频名称：{music.notice.title}</div>
          <div className="music-notice-copy">作者：{music.notice.credit}</div>
        </button>
      ) : null}

      {isStoryPhase ? (
        <StoryView gameState={gameState} onAction={onAction} music={music} isExiting={animatedAction === "next-story"} />
      ) : isModeSelectPhase ? (
        <ModeSelectOverlay onPick={(mode, jumpTarget) => onAction("select-mode", { mode, jumpTarget })} />
      ) : (
        <div className="battle-shell">
          <div className="battle-layout">
              <section
                className={`stage-board ${spaceReorg?.active ? "space-reorg-active space-reorg-cursor" : ""}`.trim()}
                ref={stageRef}
                onPointerDownCapture={skills.onPointerDown}
              >
              <SpaceReorgOverlay
                state={spaceReorg}
                onAmountChange={skills.changeAmount}
                onConfirm={skills.confirmAmount}
              />
              <TimeElapseOverlay
                state={timeElapseFx}
                enemyUnits={enemyUnits}
                playerUnits={playerUnits}
                gameState={gameState}
                centerFeed={centerFeed}
                skippedBadge={skippedTurnBadge}
              />
              <ArrowLayer arrow={spaceReorg?.active ? null : arrow} />
              {dissonanceWarnings.length > 0 ? (
                <div className="dissonance-notice-stack">
                  {dissonanceWarnings.map((warning) => (
                    <div
                      key={warning.key}
                      className={`dissonance-notice ${warning.side === "enemy" ? "enemy-side" : "player-side"}`.trim()}
                    >
                      {warning.text}
                    </div>
                  ))}
                </div>
              ) : null}
              <div className={`row enemy-row ${hasHighlight(guideStep, "area", "enemy-row") ? "guide-glow" : ""}`.trim()}>
                {enemyUnits.map(unit => renderUnit(unit, true))}
              </div>

              <div className={`stage-middle ${hasHighlight(guideStep, "area", "center-feed") ? "guide-glow" : ""}`.trim()}>
                <Stage3TimeLoopOverlay battle={battle} />
                {selectionNotice ? (
                  <div className="selection-notice fade-in">
                    {selectionNotice}
                  </div>
                ) : null}
                {battle?.stageId === "stage3-core" ? null : (
                  <div className="center-feed">
                    {centerFeed.map((item) => (
                      <div key={item.key} className={`feed-line ${item.type}`}>
                        {item.text}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className={`row player-row ${stage3PlayerRowScrollable ? "scroll-x-stage3" : ""} ${hasHighlight(guideStep, "area", "player-row") ? "guide-glow" : ""}`.trim()}>
                {playerUnits.map(unit => renderUnit(unit, false))}
              </div>
              <GuideCard step={guideStep} onNext={() => onAction("next-guide", {})} />
              <BattleEventCard page={battleEventPage} onNext={() => onAction("next-battle-event", {})} />
            </section>

            <SidePanel
              battle={battle}
              selectedUnit={inspectedUnit}
              gameState={gameState}
              enemyConfirm={enemyConfirm}
              canAttack={canAttack}
              onAttack={handleAttack}
              onConfirmEnemy={handleConfirmEnemy}
              onUseActiveSkill={skills.activateSkill}
                skillLocked={!!spaceReorg?.active || !!timeElapseFx?.active || !!battleEventPage}
                guideStep={guideStep}
              />
          </div>
        </div>
      )}

      {!isStoryPhase && !isModeSelectPhase && showLog ? <LogOverlay battle={battle} onClose={() => setShowLog(false)} /> : null}
      {!isStoryPhase && !isModeSelectPhase && showRules ? <RulesOverlay rules={gameState.rulebook} onClose={() => setShowRules(false)} /> : null}
      {!isStoryPhase && !isModeSelectPhase && showTips ? <TipsOverlay items={tipItems} onSelect={handleTipSelect} onClose={() => setShowTips(false)} /> : null}
      {!isStoryPhase && !isModeSelectPhase && openTipItem ? <TipDetailOverlay item={openTipItem} onClose={() => setOpenTipId(null)} /> : null}
      {!isStoryPhase && !isModeSelectPhase && memoryCrystalPrompt ? (
        <MemoryCrystalOverlay
          prompt={memoryCrystalPrompt}
          candidates={memoryCrystalCandidates}
          onChoose={(unitId) => onAction("resolve-memory-crystal", { unitId })}
          onBack={() => onAction("undo", {})}
        />
      ) : null}
      {!settlement && !isStoryPhase && !isModeSelectPhase && gameState.pendingDefeat ? (
        <FailureOverlay
          reason={gameState.pendingDefeat.reason}
          onUndo={() => onAction("undo", {})}
          onGiveUp={() => onAction("give-up", {})}
        />
      ) : null}
      {settlement ? <ResultOverlay result={serverState.finalResults} /> : null}
      <StyleBlock />
    </div>
  );
}
