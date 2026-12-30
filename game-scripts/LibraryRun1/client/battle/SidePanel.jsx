import React, { useMemo } from "react";
import { canSkipEnemyAction } from "../../engine/pendingAction";
const {
  getBuffDescriptions: modelGetBuffDescriptions,
  getPowerDisplay: modelGetPowerDisplay,
  getAbilityContextEntries: modelGetAbilityContextEntries,
  getUnitActiveSkills: modelGetUnitActiveSkills,
} = require("../battleModel");
import { hasHighlight } from "./UnitCell";

export function SidePanel({
  battle,
  selectedUnit,
  gameState,
  enemyConfirm,
  canAttack,
  onAttack,
  onConfirmEnemy,
  onUseActiveSkill,
  skillLocked,
  guideStep,
}) {
  const power = modelGetPowerDisplay(selectedUnit, gameState);
  const buffDescriptions = modelGetBuffDescriptions(selectedUnit, battle);
  const abilityContextEntries = modelGetAbilityContextEntries(selectedUnit, battle);
  const activeSkills = modelGetUnitActiveSkills(selectedUnit, battle);
  const canUseTimeElapseNow = canSkipEnemyAction(enemyConfirm);
  const getSkillBadgeText = (skill) => {
    if (skill.used) {
      return "已发动";
    }
    if (skill.key === "time-elapse" && !canUseTimeElapseNow) {
      return "只能在敌方攻击回合发动";
    }
    return "可发动";
  };
  const isSkillDisabled = (skill) => {
    if (skillLocked) {
      return true;
    }
    if (skill.oncePerStage && skill.used) {
      return true;
    }
    if (skill.key === "time-elapse") {
      return !canUseTimeElapseNow;
    }
    return !!enemyConfirm;
  };
  const descriptionLines = useMemo(() => {
    const text = selectedUnit?.description || "";
    if (!text) {
      return [];
    }
    return text
      .split(/(?<=[。；])/)
      .map((line) => line.trim())
      .filter(Boolean);
  }, [selectedUnit]);

  return (
    <aside className="side-panel">
      <div className={`panel-card script-card ${hasHighlight(guideStep, "panel", "enemy-script") ? "guide-glow" : ""}`}>
        <div className="panel-kicker">{battle?.title}</div>
        <div className="panel-title">敌方行动</div>
        <div className="script-lines">
          {(battle?.enemyLogicText || []).map((line) => (
            <p key={line} className="panel-copy mono">
              {line}
            </p>
          ))}
        </div>
      </div>

      <div className="panel-card detail-card">
        {selectedUnit ? (
          <>
            <div className="detail-head">
              <div>
                <div className="panel-title">{selectedUnit.name}</div>
                <div className={`unit-tags side-tags ${hasHighlight(guideStep, "area", "unit-tags") ? "guide-glow-inline" : ""}`}>
                  {selectedUnit.tags.map((tag, index) => (
                    <span key={`${selectedUnit.id}-${index}-${tag}`} className="tag-chip large">
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
              <div className="side-power">
                <span className="side-power-main">{power.value}</span>
                {power.suffix ? <span className="side-power-suffix">{power.suffix}</span> : null}
              </div>
            </div>

            <div className={hasHighlight(guideStep, "area", "panel-description") ? "guide-glow-inline blockish" : ""}>
              {descriptionLines.map((line, index) => (
                <div
                  key={`${index}-${line}`}
                  className={`panel-copy description-line ${/【警告】|【TURN5 \/ TURN10】/.test(line) ? "alert" : ""}`.trim()}
                >
                  {line}
                </div>
              ))}
            </div>
            {abilityContextEntries.map((entry) => (
              <div key={`${entry.key}-${entry.value}`} className="panel-copy context-line">
                <span className="context-key">{entry.key}</span>
                <span>{entry.value}</span>
              </div>
            ))}

            <div className="panel-subtitle">BUFF</div>
            <div className={hasHighlight(guideStep, "area", "panel-buffs") ? "guide-glow-inline blockish" : ""}>
            {buffDescriptions.length > 0 ? (
                buffDescriptions.map((buff) => (
                  <div key={buff} className="panel-copy">
                    {buff}
                  </div>
                ))
              ) : (
                <div className="panel-copy dim">当前没有异常状态。</div>
              )}
            </div>

            {activeSkills.length > 0 ? (
              <>
                <div className="panel-subtitle">主动技能</div>
                <div className="skill-grid">
                  {activeSkills.map((skill) => (
                    <button
                      key={skill.key}
                      type="button"
                      className={`mini-button skill-button ${skill.used ? "used" : "strong"}`}
                      onClick={() => onUseActiveSkill?.(skill)}
                      disabled={isSkillDisabled(skill)}
                    >
                      <span>{skill.label}</span>
                      <span className="skill-badge">{getSkillBadgeText(skill)}</span>
                    </button>
                  ))}
                </div>
              </>
            ) : null}
          </>
        ) : (
          <>
            <div className="panel-title">单位信息</div>
            <p className="panel-copy dim">点击任意单位后，这里会显示它的描述、BUFF 与主动操作。</p>
          </>
        )}
      </div>

      <button
        type="button"
        className={`action-button ${enemyConfirm ? "confirm" : ""} ${hasHighlight(guideStep, "area", "action-button") ? "guide-glow" : ""}`}
        onClick={enemyConfirm ? onConfirmEnemy : onAttack}
        disabled={enemyConfirm ? false : !canAttack}
      >
        {enemyConfirm ? "CONFIRM" : "ATTACK"}
      </button>
    </aside>
  );
}
