import React from "react";
const {
  getBuffShortLabels: modelGetBuffShortLabels,
  getPowerDisplay: modelGetPowerDisplay,
  getUnitDisplayMode: modelGetUnitDisplayMode,
  getVirusState: modelGetVirusState,
  hasLockedTarget: modelHasLockedTarget,
  getStage3Polarity: modelGetStage3Polarity,
} = require("../battleModel");
const { MARK_BUFF } = require("../../data/buffs");

export function hasHighlight(step, type, id) {
  return !!step?.highlights?.some((item) => item.type === type && item.id === id);
}

function CellMeta({ unit, gameState, virusStateOverride }) {
  const power = modelGetPowerDisplay(unit, gameState);
  const virusState = virusStateOverride ?? modelGetVirusState(unit);
  const buffLabels = modelGetBuffShortLabels(unit, gameState?.battle)
    .map((label) => (
      label === "【病毒】"
        ? (virusState === "active" ? "【病毒生效】" : "【病毒潜伏】")
        : label
    ))
    .filter((label) => label !== "【标记】");
  const hasMark = !!(unit?.buffs?.[MARK_BUFF] > 0);

  return (
    <div className="cell-meta">
      <div className="unit-power-line">
        <span className="power-label">POWER</span>
        {hasMark ? <span className="power-mark">✛</span> : null}
        <span className="power-value">{power.value}</span>
        {power.suffix ? <span className="power-suffix">{power.suffix}</span> : null}
      </div>
      <div className="unit-name">{unit.name}</div>
      <div className="unit-tags">
        {unit.tags.map((tag, index) => (
          <span key={`${unit.id}-${index}-${tag}`} className="tag-chip">
            {tag}
          </span>
        ))}
      </div>
      {buffLabels.length > 0 ? (
        <div className="unit-buffs">
          {buffLabels.map((buff) => (
            <span
              key={`${unit.id}-${buff}`}
              className={`buff-chip ${buff === "复活回合无法攻击" ? "revive-lock" : ""}`.trim()}
            >
              {buff}
            </span>
          ))}
        </div>
      ) : null}
    </div>
  );
}

export function UnitCell({
  unit,
  gameState,
  inspected,
  guideGlow,
  attackerReady,
  attackerSelected,
  targetReady,
  targetSelected,
  friendlyAttacker,
  friendlyDefender,
  hostileAttacker,
  hostileDefender,
  onClick,
  onTopClick,
  onBottomClick,
  onCancelAttacker,
  onCancelTarget,
  registerRef,
  incomingBuffText,
  spaceReorgSource,
  spaceReorgTarget,
  virusStateOverride,
  timeSkipHighlight,
  stage3CurrentAttacker,
  stage3UpcomingCoop,
}) {
  const isDisguise = modelGetUnitDisplayMode(unit) === "split";
  const forceTargetLocked = modelHasLockedTarget(unit);
  const stage3Polarity = modelGetStage3Polarity(unit);

  const rootClassName = [
    "unit-cell",
    inspected ? "inspected" : "",
    guideGlow ? "guide-glow" : "",
    attackerReady ? "attacker-ready" : "",
    attackerSelected ? "attacker-selected" : "",
    targetReady ? "target-ready" : "",
    targetSelected ? "target-selected" : "",
    friendlyAttacker ? "friendly-attacker" : "",
    friendlyDefender ? "friendly-defender" : "",
    hostileAttacker ? "hostile-attacker" : "",
    hostileDefender ? "hostile-defender" : "",
    spaceReorgSource ? "space-reorg-source" : "",
    spaceReorgTarget ? "space-reorg-target" : "",
    timeSkipHighlight ? "time-skip-highlight" : "",
    stage3CurrentAttacker ? "stage3-turn-attacker" : "",
    stage3UpcomingCoop ? "stage3-upcoming-coop" : "",
    stage3Polarity ? `stage3-${stage3Polarity}` : "",
    !unit.alive ? "dead" : "",
    isDisguise ? "disguise-cell" : "",
  ].filter(Boolean).join(" ");

  if (!isDisguise) {
    return (
      <div className={rootClassName} ref={registerRef} data-unit-id={unit.id}>
        {stage3CurrentAttacker ? <div className="stage3-turn-attacker-badge">本轮攻击者</div> : null}
        {stage3UpcomingCoop ? <div className="stage3-turn-attacker-badge coop">将要协同攻击</div> : null}
        {(spaceReorgSource || spaceReorgTarget) ? <div className={`space-reorg-aura ${spaceReorgSource ? "source" : "target"}`} /> : null}
        <div className="unit-shell" data-unit-id={unit.id}>
          {stage3Polarity ? <div className={`stage3-polarity-frame ${stage3Polarity}`} /> : null}
          {(spaceReorgSource || spaceReorgTarget) ? <div className={`space-reorg-inner ${spaceReorgSource ? "source" : "target"}`} /> : null}
          <button type="button" className="unit-button" onClick={onClick} data-unit-id={unit.id} />
          {incomingBuffText ? <div className="incoming-buff-callout">{incomingBuffText}</div> : null}
          <CellMeta unit={unit} gameState={gameState} virusStateOverride={virusStateOverride} />
          {attackerSelected && onCancelAttacker ? (
            <button type="button" className="cancel-chip" onClick={onCancelAttacker}>
              ×
            </button>
          ) : null}
          {targetSelected && onCancelTarget && !forceTargetLocked ? (
            <button type="button" className="cancel-chip" onClick={onCancelTarget}>
              ×
            </button>
          ) : null}
        </div>
      </div>
    );
  }

  return (
    <div className={rootClassName} ref={registerRef} data-unit-id={unit.id}>
      {stage3CurrentAttacker ? <div className="stage3-turn-attacker-badge">本轮攻击者</div> : null}
      {stage3UpcomingCoop ? <div className="stage3-turn-attacker-badge coop">将要协同攻击</div> : null}
      {(spaceReorgSource || spaceReorgTarget) ? <div className={`space-reorg-aura ${spaceReorgSource ? "source" : "target"}`} /> : null}
      <div className="unit-shell disguise-shell" data-unit-id={unit.id}>
        {stage3Polarity ? <div className={`stage3-polarity-frame ${stage3Polarity}`} /> : null}
        {(spaceReorgSource || spaceReorgTarget) ? <div className={`space-reorg-inner ${spaceReorgSource ? "source" : "target"}`} /> : null}
        {incomingBuffText ? <div className="incoming-buff-callout">{incomingBuffText}</div> : null}
        <button
          type="button"
          className={[
            "segment-button",
            "top",
            targetReady ? "target-ready" : "",
            targetSelected ? "target-selected" : "",
          ].filter(Boolean).join(" ")}
          onClick={onTopClick}
          data-unit-id={unit.id}
        />
        <button
          type="button"
          className={[
            "segment-button",
            "bottom",
            attackerReady ? "attacker-ready" : "",
            attackerSelected ? "attacker-selected" : "",
          ].filter(Boolean).join(" ")}
          onClick={onBottomClick}
          data-unit-id={unit.id}
        />
        <CellMeta unit={unit} gameState={gameState} virusStateOverride={virusStateOverride} />
        {attackerSelected && onCancelAttacker ? (
          <button type="button" className="cancel-chip bottom" onClick={onCancelAttacker}>
            ×
          </button>
        ) : null}
        {targetSelected && onCancelTarget && !forceTargetLocked ? (
          <button type="button" className="cancel-chip top" onClick={onCancelTarget}>
            ×
          </button>
        ) : null}
      </div>
    </div>
  );
}
