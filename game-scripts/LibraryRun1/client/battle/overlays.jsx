import React from "react";

export function GuideCard({ step, onNext }) {
  if (!step) {
    return null;
  }

  const canAdvance = step.mode === "manual" || step.mode === "free";

  return (
    <div className={`guide-card ${step.placement === "side" ? "side" : "center"}`}>
      <div className="guide-speaker">{step.speaker}</div>
      <p className="guide-text">{step.text}</p>
      {step.callouts?.length ? (
        <div className="guide-callouts">
          {step.callouts.map((item) => (
            <div key={item} className="guide-callout">
              {item}
            </div>
          ))}
        </div>
      ) : null}
      {canAdvance ? (
        <button type="button" className="mini-button strong" onClick={onNext}>
          {step.mode === "free" ? "开始行动" : "继续"}
        </button>
      ) : (
        <div className="guide-hint">
          {step.mode === "attack"
            ? "请按提示选择攻击者与目标"
            : step.mode === "undo"
              ? "请点击右上角 BACK 回到上一步"
              : "请用右侧 CONFIRM 确认敌方回合"}
        </div>
      )}
    </div>
  );
}

export function BattleEventCard({ page, onNext }) {
  if (!page) {
    return null;
  }

  return (
    <button type="button" className={`battle-event-card ${page.tone === "red" ? "tone-red" : ""}`.trim()} onClick={onNext}>
      <div className="battle-event-speaker">{page.speaker}</div>
      <div className="battle-event-copy">
        {(page.paragraphs?.length ? page.paragraphs : [page.text]).map((item) => (
          <p key={item}>{item}</p>
        ))}
      </div>
      <div className="battle-event-hint">点击继续</div>
    </button>
  );
}

export function Stage3TimeLoopOverlay({ battle }) {
  if (battle?.stageId !== "stage3-core") {
    return null;
  }

  const protect = battle?.stageRuntime?.stage3TimeLoopProtect || [];
  const destroy = battle?.stageRuntime?.stage3TimeLoopDestroy || [];
  const thresholds = battle?.stageRuntime?.stage3EndgameThresholds || [2, 3, 4, 5, 6];
  const thresholdIndex = battle?.stageRuntime?.stage3EndgameIndex || 0;
  const leftValues = [0, 1, 2, 3, 4];
  const rightValues = [5, 6, 7, 8, 9];
  const renderGroup = (values) => values.map((value) => (
    <div
      key={value}
      className={[
        "stage3-loop-slot",
        protect.includes(value) ? "protect" : "",
        destroy.includes(value) ? "destroy" : "",
      ].filter(Boolean).join(" ")}
    >
      <div className="stage3-loop-number">{value}</div>
    </div>
  ));

  return (
    <div className="stage3-loop-overlay" aria-hidden="true">
      <div className="stage3-loop-label">时空闭环计数</div>
      <div className="stage3-loop-row">
        <div className="stage3-loop-group left">{renderGroup(leftValues)}</div>
        <div className="stage3-loop-gap" />
        <div className="stage3-loop-group right">{renderGroup(rightValues)}</div>
      </div>
      <div className="stage3-endgame-row">
        <div className="stage3-endgame-label">终局阶段</div>
        <div className="stage3-endgame-values">
          {thresholds.map((value, index) => (
            <span
              key={`endgame-${value}-${index}`}
              className={`stage3-endgame-value ${index === thresholdIndex ? "active" : ""}`.trim()}
            >
              {value}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
