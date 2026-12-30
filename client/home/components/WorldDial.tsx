"use client";

import { useState, type CSSProperties } from "react";
import type { components } from "@/client/api/generated/schema";
import { TransitionLink as Link } from "@/client/shared/components/PageTransition";
import { DIAL_SECTOR_PRESETS, type SectorMotif } from "../dialConfig";
import styles from "./WorldDial.module.css";

type SectionSummary = components["schemas"]["SectionSummary"];

const CX = 220;
const CY = 220;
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

function wedgePath(a0: number, a1: number): string {
  const [x1, y1] = polar(a0, R_OUT);
  const [x2, y2] = polar(a1, R_OUT);
  return `M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${R_OUT} ${R_OUT} 0 0 1 ${x2.toFixed(2)} ${y2.toFixed(2)} L ${CX} ${CY} Z`;
}

function DialLabel({ src, label, x, y }: { src: string; label: string; x: number; y: number }) {
  const [loaded, setLoaded] = useState(false);
  const width = 120;
  const height = (width * 64) / 260;
  return (
    <g aria-hidden="true" pointerEvents="none">
      <image
        href={src}
        x={x - width / 2}
        y={y - height / 2}
        width={width}
        height={height}
        onLoad={() => setLoaded(true)}
      />
      {!loaded && (
        <text
          x={x}
          y={y}
          textAnchor="middle"
          dominantBaseline="central"
          fontFamily="serif"
          fontSize="17"
          fontWeight="700"
          fill="white"
          stroke="#141c2c"
          strokeWidth="2"
          paintOrder="stroke"
        >
          {label}
        </text>
      )}
    </g>
  );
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
      {/* 全圆插画在扇区色层下方连续显示 */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute rounded-full"
        style={{
          inset: "10%",
          background: '#283e57 url("/home/dial/island-world.webp") center / cover no-repeat',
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
          const [motifX, motifY] = polar(item.angle, R_OUT * 0.42);
          const [textX, textY] = polar(item.angle, R_OUT * 0.75);
          const [dotX, dotY] = polar(item.angle, R_RAIL);
          const labelSrc = `/home/labels/${item.section.title}-${filterOn ? "on" : "off"}.svg`;
          const particles = SECTOR_PARTICLES[item.section.title] || [];

          const emphasisClass = hoveredIdx === null ? "" : hoveredIdx === i ? styles.lit : styles.dim;
          const sectorStyle = {
            "--sector-offset": (item.angle % 360) / 360 - 1,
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
                <path d={path} fill={`url(#dial-grad-${i})`} fillOpacity={filterOn ? 0.36 : 0.23} />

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
                <g transform={`translate(${motifX.toFixed(1)}, ${motifY.toFixed(1)}) scale(0.62)`}>
                  <SectorMotifGraphic motif={item.motif} tone={item.tone} x={0} y={0} />
                </g>
                <DialLabel key={labelSrc} src={labelSrc} label={label} x={textX} y={textY} />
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
