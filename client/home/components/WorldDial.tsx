"use client";

import { useState, type CSSProperties } from "react";
import type { components } from "@/client/api/generated/schema";
import { TransitionLink as Link } from "@/client/shared/components/PageTransition";
import { DIAL_SECTOR_PRESETS, type SectorMotif } from "../dialConfig";
import styles from "./WorldDial.module.css";

type SectionSummary = components["schemas"]["SectionSummary"];

const CX = 220;
const CY = 220;
const R_IN = 0;
const R_OUT = 176;
const R_RAIL = 198;

type ParticleDef = {
  degOffset: number;
  r: number;
  s: number;
  color: string;
  stroke?: string;
  cls: string;
  kind: "petal" | "bubble" | "leaf" | "diamond" | "spark" | "star";
};

/** 每个扇区精选 3 个轻量化飘浮粒子，保持意象的同时大幅降低合成层数量 */
const SECTOR_PARTICLES: Record<string, ParticleDef[]> = {
  "island-world": [
    { degOffset: -18, r: 148, s: 1.0,  color: "#ff922b", stroke: "#fff3bf", cls: styles.petalA, kind: "petal" },
    { degOffset: 15,  r: 150, s: 1.05, color: "#ff922b", stroke: "#fff3bf", cls: styles.petalC, kind: "petal" },
    { degOffset: 5,   r: 96,  s: 0.92, color: "#ffa94d", stroke: "#fff3bf", cls: styles.petalB, kind: "petal" },
  ],
  "fog-radio": [
    { degOffset: -17, r: 148, s: 1.1,  color: "#e0f2fe", stroke: "#bae6fd", cls: styles.petalA, kind: "bubble" },
    { degOffset: 16,  r: 146, s: 1.15, color: "#7dd3fc", stroke: "#e0f2fe", cls: styles.petalC, kind: "bubble" },
    { degOffset: 4,   r: 100, s: 0.9,  color: "#bae6fd", stroke: "#ffffff", cls: styles.petalB, kind: "bubble" },
  ],
  "cloud-leaf": [
    { degOffset: -16, r: 146, s: 1.08, color: "#4ade80", stroke: "#dcfce7", cls: styles.petalB, kind: "leaf" },
    { degOffset: 17,  r: 144, s: 1.12, color: "#22c55e", stroke: "#bbf7d0", cls: styles.petalC, kind: "leaf" },
    { degOffset: 3,   r: 104, s: 0.92, color: "#86efac", stroke: "#ffffff", cls: styles.petalA, kind: "leaf" },
  ],
  "white-hall": [
    { degOffset: -15, r: 150, s: 1.08, color: "#ffffff", stroke: "#cbd5e1", cls: styles.petalA, kind: "diamond" },
    { degOffset: 15,  r: 148, s: 0.98, color: "#f8fafc", stroke: "#94a3b8", cls: styles.petalC, kind: "diamond" },
    { degOffset: 2,   r: 102, s: 0.9,  color: "#ffffff", stroke: "#cbd5e1", cls: styles.petalB, kind: "diamond" },
  ],
  ark: [
    { degOffset: -16, r: 146, s: 1.08, color: "#fb923c", stroke: "#fff7ed", cls: styles.petalC, kind: "spark" },
    { degOffset: 16,  r: 148, s: 1.12, color: "#ffffff", stroke: "#bae6fd", cls: styles.petalB, kind: "spark" },
    { degOffset: 4,   r: 102, s: 1.0,  color: "#38bdf8", stroke: "#e0f2fe", cls: styles.petalA, kind: "spark" },
  ],
  "star-dream": [
    { degOffset: -17, r: 148, s: 1.12, color: "#fae8ff", stroke: "#e879f9", cls: styles.petalB, kind: "star" },
    { degOffset: 17,  r: 144, s: 0.98, color: "#e879f9", stroke: "#fae8ff", cls: styles.petalC, kind: "star" },
    { degOffset: 3,   r: 102, s: 0.95, color: "#f0abfc", stroke: "#ffffff", cls: styles.petalA, kind: "star" },
  ],
};

function polar(deg: number, r: number): [number, number] {
  const rad = ((deg - 90) * Math.PI) / 180;
  return [CX + r * Math.cos(rad), CY + r * Math.sin(rad)];
}

function pt(deg: number, r: number): string {
  const [x, y] = polar(deg, r);
  return `${x.toFixed(2)},${y.toFixed(2)}`;
}

/** 生成零缝隙连续 60° 扇形路径 */
function wedgePath(a0: number, a1: number, rIn = R_IN, rOut = R_OUT): string {
  const [x1, y1] = polar(a0, rOut);
  const [x2, y2] = polar(a1, rOut);
  if (rIn <= 0) {
    return `M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${rOut} ${rOut} 0 0 1 ${x2.toFixed(2)} ${y2.toFixed(2)} L ${CX} ${CY} Z`;
  }
  const [x3, y3] = polar(a1, rIn);
  const [x4, y4] = polar(a0, rIn);
  return `M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${rOut} ${rOut} 0 0 1 ${x2.toFixed(2)} ${y2.toFixed(2)} L ${x3.toFixed(2)} ${y3.toFixed(2)} A ${rIn} ${rIn} 0 0 0 ${x4.toFixed(2)} ${y4.toFixed(2)} Z`;
}

/** 为五个非实景扇区绘制多层次程序化世界观场景底纹 */
function SectorSceneBackdrop({ title, centerDeg, tone }: { title: string; centerDeg: number; tone: string }) {
  if (title === "fog-radio") {
    return (
      <g pointerEvents="none">
        <polygon points={`${pt(centerDeg - 2, 168)} ${pt(centerDeg - 26, 42)} ${pt(centerDeg - 8, 42)}`} fill="#bae6fd" fillOpacity="0.16" />
        <polygon points={`${pt(centerDeg + 8, 174)} ${pt(centerDeg - 6, 36)} ${pt(centerDeg + 18, 36)}`} fill="#e0f2fe" fillOpacity="0.13" />
        {[148, 124, 100, 74].map((r, idx) => (
          <path
            key={r}
            d={`M ${pt(centerDeg - 29, r)} A ${r} ${r} 0 0 1 ${pt(centerDeg + 29, r)}`}
            fill="none"
            stroke="#e0f2fe"
            strokeWidth={idx === 1 ? 1.4 : 0.8}
            strokeOpacity={0.22 - idx * 0.03}
            strokeDasharray={idx % 2 === 0 ? "5 4" : undefined}
          />
        ))}
        <path
          d={`M ${pt(centerDeg - 30, 178)} L ${pt(centerDeg - 18, 158)} L ${pt(centerDeg - 10, 162)} L ${pt(centerDeg + 2, 150)} L ${pt(centerDeg + 12, 160)} L ${pt(centerDeg + 30, 178)} Z`}
          fill="#0f172a"
          fillOpacity="0.32"
        />
      </g>
    );
  }

  if (title === "cloud-leaf") {
    return (
      <g pointerEvents="none">
        <path
          d={`M ${pt(centerDeg - 28, 152)} Q ${pt(centerDeg + 4, 184)} ${pt(centerDeg + 28, 134)} Q ${pt(centerDeg + 2, 152)} ${pt(centerDeg - 28, 152)} Z`}
          fill="#14532d"
          fillOpacity="0.45"
          stroke="#bbf7d0"
          strokeWidth="0.9"
          strokeOpacity="0.45"
        />
        {[140, 114, 86].map((r, idx) => (
          <path
            key={r}
            d={`M ${pt(centerDeg - 28, r)} Q ${pt(centerDeg, r + 14)} ${pt(centerDeg + 28, r - 6)}`}
            fill="none"
            stroke="#dcfce7"
            strokeWidth="1.1"
            strokeOpacity={0.28 - idx * 0.06}
          />
        ))}
        {[-16, -6, 6, 15].map((d, idx) => {
          const [wx, wy] = polar(centerDeg + d, 156 - (idx % 2) * 8);
          return <circle key={d} cx={wx} cy={wy} r={idx % 2 === 0 ? 1.8 : 1.3} fill="#fde68a" fillOpacity="0.88" />;
        })}
      </g>
    );
  }

  if (title === "white-hall") {
    return (
      <g pointerEvents="none">
        <polygon points="154,226 196,226 178,402 128,402" fill="#ffffff" fillOpacity="0.24" />
        <polygon points="242,226 278,226 308,402 252,402" fill="#e2e8f0" fillOpacity="0.22" />
        {[-22, -12, 12, 22].map((d, idx) => {
          const [x1, y1] = polar(centerDeg + d, 68);
          const [x2, y2] = polar(centerDeg + d, 174);
          return (
            <line
              key={d}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke="#ffffff"
              strokeWidth={idx === 1 || idx === 2 ? 3.5 : 2}
              strokeOpacity="0.26"
            />
          );
        })}
        <path
          d={`M ${pt(centerDeg - 26, 152)} A 152 152 0 0 1 ${pt(centerDeg + 26, 152)}`}
          fill="none"
          stroke="#ffffff"
          strokeWidth="1"
          strokeOpacity="0.35"
          strokeDasharray="6 4"
        />
      </g>
    );
  }

  if (title === "ark") {
    return (
      <g pointerEvents="none">
        {[148, 122, 96].map((r, idx) => (
          <path
            key={r}
            d={`M ${pt(centerDeg - 28, r + 8)} Q ${pt(centerDeg, r - 12)} ${pt(centerDeg + 28, r + 4)}`}
            fill="none"
            stroke={idx % 2 === 0 ? "#38bdf8" : "#fb923c"}
            strokeWidth={1.6 - idx * 0.25}
            strokeOpacity="0.34"
            strokeDasharray="10 4"
          />
        ))}
        <line
          x1={polar(centerDeg - 22, 166)[0]}
          y1={polar(centerDeg - 22, 166)[1]}
          x2={polar(centerDeg + 14, 78)[0]}
          y2={polar(centerDeg + 14, 78)[1]}
          stroke="#38bdf8"
          strokeWidth="2.2"
          strokeOpacity="0.35"
          strokeLinecap="round"
        />
        <line
          x1={polar(centerDeg - 18, 164)[0]}
          y1={polar(centerDeg - 18, 164)[1]}
          x2={polar(centerDeg + 18, 86)[0]}
          y2={polar(centerDeg + 18, 86)[1]}
          stroke="#fb923c"
          strokeWidth="1.6"
          strokeOpacity="0.38"
          strokeLinecap="round"
        />
      </g>
    );
  }

  if (title === "star-dream") {
    return (
      <g pointerEvents="none">
        <path
          d={`M ${pt(centerDeg - 29, 146)} C ${pt(centerDeg - 8, 118)} ${pt(centerDeg + 12, 162)} ${pt(centerDeg + 29, 130)} L ${pt(centerDeg + 29, 178)} L ${pt(centerDeg - 29, 178)} Z`}
          fill="#c084fc"
          fillOpacity="0.22"
        />
        {[154, 126, 94].map((r, idx) => (
          <path
            key={r}
            d={`M ${pt(centerDeg - 29, r)} A ${r} ${r} 0 0 1 ${pt(centerDeg + 29, r)}`}
            fill="none"
            stroke={tone}
            strokeWidth="0.9"
            strokeOpacity={0.3 - idx * 0.05}
            strokeDasharray="3 4"
          />
        ))}
        <rect
          x="52"
          y="74"
          width="96"
          height="96"
          transform={`rotate(-18 ${polar(centerDeg, 122)[0]} ${polar(centerDeg, 122)[1]})`}
          fill="none"
          stroke="#f5d0fe"
          strokeWidth="0.7"
          strokeOpacity="0.22"
          strokeDasharray="4 4"
        />
      </g>
    );
  }

  return null;
}

/** 扇区内侧紧凑世界观意象徽章 */
function SectorMotifGraphic({ motif, tone, x, y }: { motif: SectorMotif; tone: string; x: number; y: number }) {
  const common = { stroke: tone, fill: "none", strokeWidth: 1.7, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  if (motif === "lantern") {
    return (
      <g transform={`translate(${x}, ${y})`} {...common}>
        <circle cx="0" cy="-4" r="14" strokeOpacity="0.28" strokeDasharray="3 3" />
        <path d="M-8 -6 Q0 -16 8 -6 Q10 4 0 11 Q-10 4 -8 -6 Z" fill={tone} fillOpacity="0.22" />
        <path d="M0 -13 V-18 M-5 -4 H5 M0 11 V17" />
        <line x1="-18" y1="-12" x2="-11" y2="-7" strokeOpacity="0.6" />
        <line x1="18" y1="-12" x2="11" y2="-7" strokeOpacity="0.6" />
      </g>
    );
  }
  if (motif === "cradle") {
    return (
      <g transform={`translate(${x}, ${y})`} {...common}>
        <path d="M-16 -8 C-18 12, 6 20, 18 8 C8 14, -10 8, -11 -10 Z" fill={tone} fillOpacity="0.24" />
        <path d="M-4 -2 C-2 -10, 8 -10, 10 -2 C5 -2, 0 2, -4 -2 Z" />
        <circle cx="2" cy="5" r="2.2" fill={tone} />
      </g>
    );
  }
  if (motif === "cube") {
    return (
      <g transform={`translate(${x}, ${y})`} {...common}>
        <polygon points="0,-14 13,-7 13,7 0,14 -13,7 -13,-7" fill={tone} fillOpacity="0.2" />
        <path d="M0,-14 V0 M13,-7 L0,0 M-13,-7 L0,0" strokeOpacity="0.78" />
        <rect x="-19" y="-19" width="38" height="38" rx="2" strokeOpacity="0.28" strokeDasharray="4 4" />
      </g>
    );
  }
  if (motif === "ark") {
    return (
      <g transform={`translate(${x}, ${y})`} {...common}>
        <circle cx="0" cy="4" r="15" stroke="#38bdf8" strokeOpacity="0.52" strokeDasharray="5 3" />
        <circle cx="0" cy="4" r="8" stroke="#fb923c" strokeOpacity="0.7" />
        <path d="M-12 -10 L-5 -16 L9 -13 L2 -7 Z" fill="#ffffff" fillOpacity="0.88" stroke="#ffffff" />
      </g>
    );
  }
  if (motif === "canopy") {
    return (
      <g transform={`translate(${x}, ${y})`} {...common}>
        <path d="M-18 4 A 18 14 0 0 1 18 4" strokeOpacity="0.88" />
        <rect x="-12" y="4" width="24" height="8" rx="1" strokeOpacity="0.52" />
        <path d="M0 -13 L1.8 -7.8 L7 -6 L1.8 -4.2 L0 1 L-1.8 -4.2 L-7 -6 L-1.8 -7.8 Z" fill={tone} fillOpacity="0.55" />
      </g>
    );
  }
  return null;
}

export default function WorldDial({
  sections,
  filterOn,
  isMobile,
}: {
  sections: SectionSummary[];
  filterOn: boolean;
  isMobile: boolean;
}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const items = sections.map((sec, idx) => {
    const preset = DIAL_SECTOR_PRESETS[sec.title];
    return {
      section: sec,
      angle: preset?.angle ?? idx * 60,
      tone: preset?.tone ?? sec.themeColors?.card ?? "#ffffff",
      bgDark: preset?.bgDark ?? sec.themeColors?.altDark ?? "#334155",
      bgLit: preset?.bgLit ?? sec.themeColors?.card ?? "#64748b",
      motif: preset?.motif ?? "island",
      textContrast: preset?.textContrast ?? "light",
      image: preset?.image,
    };
  });

  const minorTicks = Array.from({ length: 72 }, (_, idx) => idx * 5);

  return (
    <div
      className="relative flex items-center justify-center my-1"
      style={{
        width: isMobile ? "min(90vw, 340px)" : "clamp(320px, 53vh, 445px)",
        height: isMobile ? "min(90vw, 340px)" : "clamp(320px, 53vh, 445px)",
      }}
    >
      {/* 静态底层柔光圆晕，代替昂贵的 SVG 容器 drop-shadow 实时滤镜 */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute rounded-full"
        style={{
          inset: "10%",
          boxShadow: "0 18px 44px rgba(0, 0, 0, 0.44)",
        }}
      />

      <svg
        viewBox="0 0 440 440"
        className={`relative w-full h-full overflow-visible ${hoveredIdx === null ? "" : styles.paused}`}
        role="navigation"
        aria-label="空岛世界板块导航表盘"
      >
        <defs>
          {items.map((item, i) => {
            const [gx1, gy1] = polar(item.angle, R_OUT * 0.25);
            const [gx2, gy2] = polar(item.angle, R_OUT);
            return (
              <g key={item.section.title}>
                <clipPath id={`dial-clip-${i}`}>
                  <path d={wedgePath(item.angle - 30, item.angle + 30)} />
                </clipPath>
                <linearGradient
                  id={`dial-grad-${i}`}
                  x1={gx1}
                  y1={gy1}
                  x2={gx2}
                  y2={gy2}
                  gradientUnits="userSpaceOnUse"
                >
                  <stop offset="0%" stopColor={item.bgDark} />
                  <stop offset="100%" stopColor={item.bgLit} />
                </linearGradient>
              </g>
            );
          })}

          <radialGradient id="dial-soft-vignette">
            <stop offset="0%" stopColor="rgba(7,10,18,0.46)" />
            <stop offset="22%" stopColor="rgba(0,0,0,0)" />
            <stop offset="76%" stopColor="rgba(0,0,0,0)" />
            <stop offset="100%" stopColor="rgba(7,10,18,0.42)" />
          </radialGradient>
        </defs>

        {/* 星象花钟外环：最外虚线轨 + 主星轨 + 72 道角度刻度 */}
        <circle cx={CX} cy={CY} r={R_RAIL + 11} fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="0.9" strokeDasharray="2 6" />
        <circle cx={CX} cy={CY} r={R_RAIL} fill="none" stroke="rgba(255,255,255,0.44)" strokeWidth="1.1" />
        <circle cx={CX} cy={CY} r={R_OUT + 4} fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="0.7" />

        <g pointerEvents="none">
          {minorTicks.map((deg) => {
            const isSeam = deg % 60 === 30;
            const isMajor = deg % 15 === 0;
            const rStart = R_OUT + 3;
            const rEnd = isSeam ? R_RAIL - 3 : isMajor ? R_OUT + 12 : R_OUT + 7;
            const [x1, y1] = polar(deg, rStart);
            const [x2, y2] = polar(deg, rEnd);
            return (
              <line
                key={deg}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke="#ffffff"
                strokeWidth={isSeam ? 1.2 : isMajor ? 0.9 : 0.55}
                strokeOpacity={isSeam ? 0.62 : isMajor ? 0.45 : 0.24}
              />
            );
          })}

          {[30, 90, 150, 210, 270, 330].map((deg) => {
            const [mx, my] = polar(deg, R_RAIL);
            return (
              <polygon
                key={deg}
                points={`${mx},${my - 3.2} ${mx + 3.2},${my} ${mx},${my + 3.2} ${mx - 3.2},${my}`}
                fill="rgba(255,255,255,0.58)"
              />
            );
          })}
        </g>

        {/* 六块无缝拼合扇形 */}
        {items.map((item, i) => {
          const a0 = item.angle - 30;
          const a1 = item.angle + 30;
          const path = wedgePath(a0, a1);
          const label = filterOn ? item.section.titleOn : item.section.titleOff;
          const [motifX, motifY] = polar(item.angle, R_OUT * 0.40);
          const [textX, textY] = polar(item.angle, item.image ? R_OUT * 0.78 : R_OUT * 0.73);
          const [dotX, dotY] = polar(item.angle, R_RAIL);
          const labelWidth = item.image ? 122 : 120;
          const labelHeight = (labelWidth * 64) / 260;
          const labelSrc = `/home/labels/${item.section.title}-${filterOn ? "on" : "off"}.svg`;
          const particles = SECTOR_PARTICLES[item.section.title] || [];

          const emphasisClass = hoveredIdx === null ? "" : hoveredIdx === i ? styles.lit : styles.dim;
          const sectorStyle = {
            "--sector-offset": (item.angle % 360) / 360 - 1,
            "--glow-max": item.image ? "0.14" : "0.22",
          } as CSSProperties;

          return (
            <Link
              key={item.section.title}
              href={`/blog/${item.section.title}`}
              aria-label={`${label}：进入专栏`}
              onMouseEnter={() => setHoveredIdx(i)}
              onMouseLeave={() => setHoveredIdx((prev) => (prev === i ? null : prev))}
              onFocus={() => setHoveredIdx(i)}
              onBlur={() => setHoveredIdx((prev) => (prev === i ? null : prev))}
              className={`cursor-pointer outline-none ${emphasisClass}`}
              style={sectorStyle}
            >
              <g clipPath={`url(#dial-clip-${i})`}>
                <path d={path} fill={`url(#dial-grad-${i})`} />

                {item.image ? (
                  <image
                    href={item.image.src}
                    x={item.image.x - 6}
                    y={item.image.y}
                    width={item.image.width}
                    height={item.image.height}
                    preserveAspectRatio="xMidYMid slice"
                    style={{
                      opacity: filterOn ? 0.82 : 0.98,
                      transition: "opacity 300ms ease",
                    }}
                  />
                ) : (
                  <SectorSceneBackdrop title={item.section.title} centerDeg={item.angle} tone={item.tone} />
                )}

                {/* 各扇区专属轻量化 SVG+CSS 粒子 */}
                <g pointerEvents="none">
                  {particles.map((p, idx) => {
                    const [px, py] = polar(item.angle + p.degOffset, p.r);
                    return (
                      <g key={idx} transform={`translate(${px.toFixed(1)}, ${py.toFixed(1)}) scale(${p.s})`}>
                        {p.kind === "petal" ? (
                          <path
                            d="M0,-4.5 C3,-2.5 3.4,2.4 0,4.5 C-2.8,2.4 -2.8,-2.5 0,-4.5 Z"
                            fill={p.color}
                            fillOpacity="0.92"
                            stroke={p.stroke}
                            strokeWidth="0.45"
                            className={p.cls}
                          />
                        ) : p.kind === "leaf" ? (
                          <path
                            d="M-4,3 C-4.5,-2.5 1,-5 4.5,-3.5 C4,1.5 0.5,4.5 -4,3 Z"
                            fill={p.color}
                            fillOpacity="0.9"
                            stroke={p.stroke}
                            strokeWidth="0.55"
                            className={p.cls}
                          />
                        ) : p.kind === "bubble" ? (
                          <circle
                            cx="0"
                            cy="0"
                            r="3.6"
                            fill={p.color}
                            fillOpacity="0.34"
                            stroke={p.stroke}
                            strokeWidth="0.95"
                            className={p.cls}
                          />
                        ) : p.kind === "diamond" ? (
                          <path
                            d="M0,-4.5 L4,0 L0,4.5 L-4,0 Z"
                            fill={p.color}
                            fillOpacity="0.56"
                            stroke={p.stroke}
                            strokeWidth="0.85"
                            className={p.cls}
                          />
                        ) : p.kind === "spark" ? (
                          <path
                            d="M-4.5,2.5 L4.5,-2.5"
                            stroke={p.color}
                            strokeWidth="1.8"
                            strokeLinecap="round"
                            className={p.cls}
                          />
                        ) : (
                          <path
                            d="M0,-5 L1.3,-1.3 L5,0 L1.3,1.3 L0,5 L-1.3,1.3 L-5,0 L-1.3,-1.3 Z"
                            fill={p.color}
                            fillOpacity="0.92"
                            stroke={p.stroke}
                            strokeWidth="0.4"
                            className={p.cls}
                          />
                        )}
                      </g>
                    );
                  })}
                </g>

                {/* 纯 Alpha 暗幕遮罩 + 亮起高光层（零 CSS filter 重绘） */}
                <path d={path} fill="#050811" className={`${styles.sweep} ${styles.veil}`} pointerEvents="none" />
                <path d={path} fill={item.tone} className={`${styles.sweep} ${styles.glow}`} pointerEvents="none" />
              </g>

              {/* 极细半透明分界光丝 */}
              <path
                d={path}
                fill="none"
                stroke="rgba(255,255,255,0.28)"
                strokeWidth="0.85"
                pointerEvents="none"
              />

              {/* 意象图标与魏碑矢量标题 */}
              <g
                className={`${styles.sweep} ${styles.fg}`}
                style={{ transformOrigin: `${CX}px ${CY}px` }}
              >
                {!item.image && (
                  <g transform={`translate(${motifX.toFixed(1)}, ${motifY.toFixed(1)}) scale(0.62)`}>
                    <SectorMotifGraphic motif={item.motif} tone={item.tone} x={0} y={0} />
                  </g>
                )}

                <image
                  href={labelSrc}
                  x={textX - labelWidth / 2}
                  y={textY - labelHeight / 2}
                  width={labelWidth}
                  height={labelHeight}
                  preserveAspectRatio="xMidYMid meet"
                />
              </g>

              {/* 外环同位宝石座、静态柔光晕（无 drop-shadow）与色点 */}
              <circle
                cx={dotX}
                cy={dotY}
                r="8.5"
                fill={item.tone}
                className={`${styles.sweep} ${styles.dotHalo}`}
                pointerEvents="none"
              />
              <circle
                cx={dotX}
                cy={dotY}
                r="7.2"
                fill="rgba(10,14,22,0.74)"
                stroke="rgba(255,255,255,0.48)"
                strokeWidth="0.9"
                pointerEvents="none"
              />
              <circle
                cx={dotX}
                cy={dotY}
                r="4.2"
                fill={item.tone}
                stroke="rgba(255,255,255,0.88)"
                strokeWidth="1"
              />
            </Link>
          );
        })}

        {/* 内环虚线星环 + 表盘边界亮环 */}
        <circle cx={CX} cy={CY} r={86} fill="none" stroke="rgba(255,255,255,0.16)" strokeWidth="0.7" strokeDasharray="3 5" pointerEvents="none" />
        <circle cx={CX} cy={CY} r={R_OUT} fill="url(#dial-soft-vignette)" pointerEvents="none" />
        <circle cx={CX} cy={CY} r={R_OUT} fill="none" stroke="rgba(255,255,255,0.68)" strokeWidth="1.35" pointerEvents="none" />

        {/* 东方纤细星针（纯 CSS 合成器旋转，零 SVG filter） */}
        <g
          className={`${styles.sweep} ${styles.hand}`}
          style={{ transformOrigin: `${CX}px ${CY}px` }}
          pointerEvents="none"
        >
          <line x1={CX} y1={CY + 8} x2={CX} y2={CY + 24} stroke="rgba(255,255,255,0.78)" strokeWidth="1.2" strokeLinecap="round" />
          <polygon
            points={`${CX},${CY + 29} ${CX - 3.5},${CY + 24} ${CX},${CY + 19} ${CX + 3.5},${CY + 24}`}
            fill="rgba(10,14,22,0.8)"
            stroke="#ffffff"
            strokeWidth="1"
          />
          <line x1={CX} y1={CY - 13} x2={CX} y2={CY - R_RAIL + 3} stroke="#ffffff" strokeWidth="1.5" strokeLinecap="round" />
          <polygon
            points={`${CX},${CY - 154} ${CX - 5.2},${CY - 146} ${CX},${CY - 138} ${CX + 5.2},${CY - 146}`}
            fill="#ffffff"
            fillOpacity="0.92"
          />
          <polygon
            points={`${CX},${CY - R_RAIL - 7} ${CX - 3.2},${CY - R_RAIL + 5} ${CX},${CY - R_RAIL + 1.5} ${CX + 3.2},${CY - R_RAIL + 5}`}
            fill="#ffffff"
          />
        </g>

        {/* 中心梅花简笔画 SVG（半透明暗底托圈代替 drop-shadow） */}
        <g transform={`translate(${CX}, ${CY})`} pointerEvents="none">
          <circle cx="0" cy="0" r="19" fill="rgba(10,14,22,0.46)" stroke="rgba(255,255,255,0.24)" strokeWidth="0.7" />
          <g
            fill="rgba(255, 255, 255, 0.30)"
            stroke="#ffffff"
            strokeWidth="1.25"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            {[0, 72, 144, 216, 288].map((deg) => (
              <path
                key={deg}
                d="M 0,-2.6 C 3.8,-3.8 6.4,-8.2 4.2,-11.4 C 2.4,-13.6 -2.4,-13.6 -4.2,-11.4 C -6.4,-8.2 -3.8,-3.8 0,-2.6 Z"
                transform={`rotate(${deg})`}
              />
            ))}
          </g>
          <g stroke="#ffe8cc" strokeWidth="0.9" strokeLinecap="round">
            {[36, 108, 180, 252, 324].map((deg) => (
              <g key={deg} transform={`rotate(${deg})`}>
                <line x1="0" y1="-1.5" x2="0" y2="-5.4" />
                <circle cx="0" cy="-6" r="0.9" fill="#ffd166" stroke="none" />
              </g>
            ))}
          </g>
          <circle
            cx="0"
            cy="0"
            r="2.2"
            fill={filterOn ? "#bae6fd" : "#ffb74d"}
            stroke="#ffffff"
            strokeWidth="0.9"
          />
        </g>
      </svg>
    </div>
  );
}
