import React from "react";
import { UnitCell } from "./UnitCell";

export function ArrowLayer({ arrow }) {
  if (!arrow) {
    return null;
  }

  return (
    <svg
      className={`battle-arrow ${arrow.variant || (arrow.hostile ? "hostile" : "friendly")} ${arrow.dashed ? "dashed" : ""} ${arrow.chainPhase || ""}`.trim()}
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
    >
      <defs>
        <marker id="library-run-arrow-head" markerWidth="10" markerHeight="10" refX="8" refY="5" orient="auto">
          <path d="M0 0 L10 5 L0 10 Z" fill="currentColor" />
        </marker>
      </defs>
      <line
        x1={arrow.x1}
        y1={arrow.y1}
        x2={arrow.x2}
        y2={arrow.y2}
        pathLength="100"
        markerEnd="url(#library-run-arrow-head)"
      />
    </svg>
  );
}

function MotionLinkLayer({ link, phase }) {
  if (!(link && Number.isFinite(link.px1) && Number.isFinite(link.px2))) {
    return null;
  }

  const dx = link.px2 - link.px1;
  const dy = link.py2 - link.py1;
  const length = Math.sqrt(dx * dx + dy * dy);
  const angle = Math.atan2(dy, dx) * 180 / Math.PI;

  return (
    <div className={`motion-link-layer ${phase || ""}`.trim()}>
      <div
        className="motion-link-core"
        style={{
          left: `${link.px1}px`,
          top: `${link.py1}px`,
          width: `${length}px`,
          transform: `translateY(-50%) rotate(${angle}deg)`,
        }}
      />
      <div
        className="motion-link-trace"
        style={{
          left: `${link.px1}px`,
          top: `${link.py1}px`,
          width: `${length}px`,
          transform: `translateY(-50%) rotate(${angle}deg)`,
        }}
      />
    </div>
  );
}

export function SpaceReorgOverlay({ state, onAmountChange, onConfirm }) {
  if (!state?.active) {
    return null;
  }

  const cols = 14;
  const rows = 9;
  const choosingAmount = state.phase === "amount";
  const isAnimating = state.phase === "animating" || state.phase === "release";
  const isClosing = state.phase === "release";
  const currentLink = state.dragChain || state.chain || null;
  const displayMessage = (() => {
    if (state.phase === "amount") {
      return "请选择要转移的 POWER 数值。";
    }
    if (false && state.phase === "animating" && state.targetFloat) {
      return "前段重组完成，正在将 POWER 重塑到目标单元。";
    }
    if (state.phase === "animating") {
      return "空间质正在重组，请稍候……";
    }
    if (state.phase === "release") {
      return "重组完成，正在解除蜂巢网络。";
    }
    if (state.phase === "dragging") {
      return "拖到需要增加 POWER 的己方单位上，松开即可完成连接。";
    }
    return "请从需要减少 POWER 的单位拖向需要增加 POWER 的单位。";
  })();
  const horizontalLines = [];
  const verticalLines = [];
  const cells = [];

  for (let row = 0; row <= rows; row += 1) {
    horizontalLines.push({
      key: `h-${row}`,
      style: {
        left: "0%",
        top: `${row * (100 / rows)}%`,
        width: "100%",
        "--order": row,
      },
    });
  }

  for (let col = 0; col <= cols; col += 1) {
    verticalLines.push({
      key: `v-${col}`,
      style: {
        left: `${col * (100 / cols)}%`,
        top: "0%",
        height: "100%",
        "--order": col,
      },
    });
  }

  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      const seed = (row * 17 + col * 29) % 7;
      cells.push({
        key: `c-${row}-${col}`,
        style: {
          left: `${col * (100 / cols)}%`,
          top: `${row * (100 / rows)}%`,
          width: `${100 / cols}%`,
          height: `${100 / rows}%`,
          "--order": row * cols + col,
          "--cell-delay": `${seed * 0.33}s`,
          "--cell-duration": `${2.6 + seed * 0.24}s`,
        },
      });
    }
  }

  return (
    <>
      <div className={`space-reorg-backdrop ${isAnimating ? "animating" : ""} ${isClosing ? "closing" : ""}`}>
        <div className="space-reorg-whitewash" />
        <div className="space-reorg-grid-field">
          {horizontalLines.map((item) => (
            <div key={item.key} className="space-reorg-grid-line horizontal" style={item.style}>
              <span className="space-reorg-grid-stroke horizontal" />
            </div>
          ))}
          {verticalLines.map((item) => (
            <div key={item.key} className="space-reorg-grid-line vertical" style={item.style}>
              <span className="space-reorg-grid-stroke vertical" />
            </div>
          ))}
        </div>
        <div className="space-reorg-cell-field">
          {cells.map((item) => (
            <div key={item.key} className="space-reorg-cell" style={item.style} />
          ))}
        </div>
      </div>
      <div className={`space-reorg-overlay ${isAnimating ? "animating" : ""} ${isClosing ? "closing" : ""}`}>
        {currentLink ? <MotionLinkLayer link={currentLink} phase={state.phase} /> : null}
        <div className="space-reorg-center">
          <div className="space-reorg-kicker">空间重组</div>
          <div className="space-reorg-copy">{displayMessage}</div>
          {choosingAmount ? (
            <div className="space-reorg-amounts slider-mode">
              <div className="space-reorg-slider-readout">{state.amountValue}</div>
              <input
                type="range"
                className="space-reorg-slider"
                min={state.amountMin}
                max={state.amountMax}
                step="1"
                value={state.amountValue}
                onChange={(event) => onAmountChange(Number(event.target.value))}
              />
              <div className="space-reorg-slider-scale">
                <span>{state.amountMin}</span>
                <span>{state.amountMax}</span>
              </div>
              <button
                type="button"
                className="space-reorg-amount confirm"
                onClick={() => onConfirm(state.amountValue)}
              >
                确认
              </button>
            </div>
          ) : null}
        </div>
        {state.sourceFloat ? (
          <div className="space-reorg-float source" style={state.sourceFloat.style}>
            {state.sourceFloat.text}
          </div>
        ) : null}
        {state.targetFloat ? (
          <div className="space-reorg-float target" style={state.targetFloat.style}>
            {state.targetFloat.text}
          </div>
        ) : null}
      </div>
    </>
  );
}

function TimeElapseBoardClone({
  enemyUnits,
  playerUnits,
  gameState,
  centerFeed,
}) {
  return (
    <div className="time-elapse-clone-board">
      <div className="row enemy-row time-elapse-clone-row">
        {enemyUnits.map((unit) => (
          <UnitCell
            key={`time-enemy-${unit.id}`}
            unit={unit}
            gameState={gameState}
          />
        ))}
      </div>
      <div className="stage-middle time-elapse-clone-middle">
        <div className="center-feed">
          {centerFeed.map((item) => (
            <div key={`time-feed-${item.key}`} className={`feed-line ${item.type}`}>
              {item.text}
            </div>
          ))}
        </div>
      </div>
      <div className="row player-row time-elapse-clone-row">
        {playerUnits.map((unit) => (
          <UnitCell
            key={`time-player-${unit.id}`}
            unit={unit}
            gameState={gameState}
          />
        ))}
      </div>
    </div>
  );
}

export function TimeElapseOverlay({
  state,
  enemyUnits,
  playerUnits,
  gameState,
  centerFeed,
  skippedBadge,
}) {
  if (!state?.active) {
    return null;
  }

  const wavePresets = [
    { key: "r1", duration: "2.4s", delay: "0s" },
    { key: "r2", duration: "2.9s", delay: "0.56s" },
    { key: "r3", duration: "2.66s", delay: "1.08s" },
  ];

  const distortionPresets = [
    { key: "d1", duration: "2.42s", delay: "0s", filter: "time-elapse-displace-a", drift: "time-elapse-distort-drift-a" },
    { key: "d2", duration: "2.94s", delay: "0.48s", filter: "time-elapse-displace-b", drift: "time-elapse-distort-drift-b" },
    { key: "d3", duration: "2.72s", delay: "1.02s", filter: "time-elapse-displace-c", drift: "time-elapse-distort-drift-c" },
  ];

  return (
    <div className={`time-elapse-overlay ${state.phase || ""}`.trim()}>
      <svg className="time-elapse-defs" aria-hidden="true" width="0" height="0" focusable="false">
        <defs>
          <filter id="time-elapse-displace-a" x="-8%" y="-8%" width="116%" height="116%">
            <feTurbulence type="fractalNoise" baseFrequency="0.008 0.02" numOctaves="1" seed="17" result="noise">
              <animate attributeName="baseFrequency" values="0.008 0.02;0.014 0.028;0.009 0.022;0.008 0.02" dur="2.42s" repeatCount="indefinite" />
            </feTurbulence>
            <feDisplacementMap in="SourceGraphic" in2="noise" scale="14" xChannelSelector="R" yChannelSelector="G">
              <animate attributeName="scale" values="0;15;10;4;0" dur="2.42s" repeatCount="indefinite" />
            </feDisplacementMap>
          </filter>
          <filter id="time-elapse-displace-b" x="-8%" y="-8%" width="116%" height="116%">
            <feTurbulence type="fractalNoise" baseFrequency="0.01 0.017" numOctaves="1" seed="29" result="noise">
              <animate attributeName="baseFrequency" values="0.01 0.017;0.016 0.024;0.011 0.018;0.01 0.017" dur="2.94s" repeatCount="indefinite" />
            </feTurbulence>
            <feDisplacementMap in="SourceGraphic" in2="noise" scale="13" xChannelSelector="B" yChannelSelector="G">
              <animate attributeName="scale" values="0;14;9;4;0" dur="2.94s" repeatCount="indefinite" />
            </feDisplacementMap>
          </filter>
          <filter id="time-elapse-displace-c" x="-8%" y="-8%" width="116%" height="116%">
            <feTurbulence type="fractalNoise" baseFrequency="0.009 0.024" numOctaves="1" seed="41" result="noise">
              <animate attributeName="baseFrequency" values="0.009 0.024;0.014 0.032;0.01 0.026;0.009 0.024" dur="2.72s" repeatCount="indefinite" />
            </feTurbulence>
            <feDisplacementMap in="SourceGraphic" in2="noise" scale="15" xChannelSelector="R" yChannelSelector="B">
              <animate attributeName="scale" values="0;16;11;5;0" dur="2.72s" repeatCount="indefinite" />
            </feDisplacementMap>
          </filter>
        </defs>
      </svg>
      <div className="time-elapse-distortions">
        {distortionPresets.map((layer) => (
          <div
            key={layer.key}
            className={`time-elapse-distortion ${layer.key}`}
            style={{
              "--distort-duration": layer.duration,
              "--distort-delay": layer.delay,
            }}
          >
            <div
              className={`time-elapse-distortion-board ${layer.drift}`}
              style={{ filter: `url(#${layer.filter})` }}
            >
              <TimeElapseBoardClone
                enemyUnits={enemyUnits}
                playerUnits={playerUnits}
                gameState={gameState}
                centerFeed={centerFeed}
              />
            </div>
          </div>
        ))}
      </div>
      <div className="time-elapse-stage">
        <div className="time-elapse-ripples">
          {wavePresets.map((wave) => (
            <span
              key={wave.key}
              className={`time-elapse-ripple ${wave.key}`}
              style={{
                "--wave-duration": wave.duration,
                "--wave-delay": wave.delay,
              }}
            />
          ))}
        </div>
        <div className="time-elapse-clock">
          <span className="time-elapse-hand minute" />
          <span className="time-elapse-hand hour" />
          <span className="time-elapse-center-dot" />
        </div>
      </div>
      <div className={`time-elapse-turn ${state.phase === "turn-pop" ? "pop" : ""}`.trim()}>
        TURN+1
      </div>
      {skippedBadge ? (
        <div
          className="time-elapse-skip-badge"
          style={{
            left: `${skippedBadge.x}%`,
            top: `${skippedBadge.y}%`,
          }}
        >
          已跳过该单位的回合
        </div>
      ) : null}
    </div>
  );
}
