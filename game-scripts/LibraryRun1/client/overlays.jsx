import React, { useState } from "react";
import { MODE_JUMP_OPTIONS } from "../data/flow";

function Overlay({ title, children, onClose, cardClassName = "" }) {
  return (
    <div className="overlay-mask" onClick={onClose}>
      <div className={`overlay-card ${cardClassName}`.trim()} onClick={(event) => event.stopPropagation()}>
        <div className="panel-title">{title}</div>
        {children}
      </div>
    </div>
  );
}

export function LogOverlay({ battle, onClose }) {
  return (
    <Overlay title="行动记录" onClose={onClose} cardClassName="log-card">
      <div className="log-list">
        {(battle?.actionLog || []).slice().reverse().map((entry, index) => (
          <div key={`${entry.turn}-${entry.type}-${index}`} className="log-line">
            <span className="log-turn">T{entry.turn}</span>
            <span className={`log-type ${entry.type}`}>{entry.type}</span>
            <span>{entry.text}</span>
          </div>
        ))}
      </div>
    </Overlay>
  );
}

export function RulesOverlay({ rules, onClose }) {
  return (
    <Overlay title="RULES" onClose={onClose} cardClassName="rules-card">
      <div className="rules-list">
        {(rules || []).map((rule, index) => (
          <div key={rule} className="rule-line">
            <span className="rule-index">{String(index + 1).padStart(2, "0")}</span>
            <span>{rule}</span>
          </div>
        ))}
      </div>
    </Overlay>
  );
}

export function ModeSelectOverlay({ onPick }) {
  const [jumpTarget, setJumpTarget] = useState("disabled");

  return (
    <div className="overlay-mask mode-select-mask">
      <div className="overlay-card mode-select-card" onClick={(event) => event.stopPropagation()}>
        <div className="panel-title">选择模式</div>
        <p className="panel-copy">
          故事模式中，影子会随着剧情推进逐步解锁能力，适合喜欢剧情和愉快体验的休闲玩家；挑战模式中，影子将保持无能力的状态，适合想要充分体验解谜乐趣的玩家。即使是在故事模式中，也可以尝试在不发动影子能力的情况下通关游戏！
        </p>
        <div className="mode-select-grid">
          <button type="button" className="mode-option story" onClick={() => onPick("story", jumpTarget)}>
            <div className="mode-option-title">故事模式</div>
            <div className="mode-option-copy">保留剧情能力解锁与专属演出。</div>
          </button>
          <button type="button" className="mode-option challenge" onClick={() => onPick("challenge", jumpTarget)}>
            <div className="mode-option-title">挑战模式</div>
            <div className="mode-option-copy">影子不获得额外能力，按纯解谜规则推进。</div>
          </button>
        </div>
        <div className="mode-jump-row">
          <div className="mode-jump-label">跳关</div>
          <div className="mode-jump-options">
            {MODE_JUMP_OPTIONS.map((item) => (
              <button
                key={item.key}
                type="button"
                className={`mode-jump-chip ${jumpTarget === item.key ? "active" : ""}`.trim()}
                onClick={() => setJumpTarget(item.key)}
                title={item.label}
              >
                <span className="mode-jump-dot" />
                <span className="mode-jump-text">{item.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function TipsOverlay({ items, onSelect, onClose }) {
  return (
    <Overlay title="TIPS" onClose={onClose} cardClassName="tips-card">
      <div className="tips-list">
        {items.map((item, index) => (
          <button
            key={item.id}
            type="button"
            className={`tip-row ${item.status}`}
            disabled={item.status === "locked"}
            onClick={() => onSelect(item)}
          >
            <div className="tip-index">
              {item.status === "locked"
                ? "\uD83D\uDD12"
                : item.status === "revealed"
                  ? "\uD83D\uDD13"
                  : String(index + 1).padStart(2, "0")}
            </div>
            <div className="tip-text">
              {item.text}
            </div>
          </button>
        ))}
      </div>
    </Overlay>
  );
}

export function TipDetailOverlay({ item, onClose }) {
  if (!item) {
    return null;
  }
  return (
    <Overlay title={item.teaser} onClose={onClose} cardClassName="tips-card">
      <div className="tip-detail-copy">
        {item.revealedText}
      </div>
    </Overlay>
  );
}

function OutcomeCard({ title, tone = "", children }) {
  return (
    <div className="overlay-mask">
      <div className={`overlay-card outcome-card ${tone}`.trim()}>
        <div className="panel-title">{title}</div>
        {children}
      </div>
    </div>
  );
}

export function FailureOverlay({ reason, onUndo, onGiveUp }) {
  return (
    <OutcomeCard title="行动失败" tone="tone-red">
      <p className="panel-copy">{reason}</p>
      <div className="overlay-actions">
        <button type="button" className="mini-button strong" onClick={onUndo}>
          返回上一步
        </button>
        <button type="button" className="mini-button" onClick={onGiveUp}>放弃</button>
      </div>
    </OutcomeCard>
  );
}

const resultPresentation = {
  victory: { title: "突破完成", tone: "tone-red" },
  defeat: { title: "行动结束" },
};

export function ResultOverlay({ result }) {
  return (
    <OutcomeCard {...resultPresentation[result.outcome]}>
      {result.rating ? <p className="panel-copy">评级：{result.rating}</p> : null}
      {result.reason ? <p className="panel-copy">{result.reason}</p> : null}
    </OutcomeCard>
  );
}

export function MemoryCrystalOverlay({ prompt, candidates, onChoose, onBack }) {
  if (!prompt) {
    return null;
  }

  return (
    <div className="overlay-mask">
      <div className="overlay-card outcome-card memory-crystal-card">
        <button type="button" className="mini-button overlay-corner-button" onClick={onBack}>
          BACK
        </button>
        <div className="panel-title">记忆结晶</div>
        <p className="panel-copy">【记忆结晶触发，请选择一个友方单位】</p>
        <div className="memory-crystal-grid">
          {candidates.map((unit) => (
            <button
              key={unit.id}
              type="button"
              className="mini-button strong memory-crystal-choice"
              onClick={() => onChoose(unit.id)}
            >
              <span>{unit.name}</span>
              <span className="memory-crystal-cost">承担 {prompt.shadowPower} POWER</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
