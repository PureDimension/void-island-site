"use client";
import type { buildPieSegmentStyle } from "../model/colors";


import { useMemo } from "react";
import { buildDonutSegmentPath, buildSideWallPath, buildPieGeometry } from "../model/pieGeometry";
export default function PieDonutCard({ segments }: { segments: ({ label: string; value: number } & ReturnType<typeof buildPieSegmentStyle>)[] }) {
  const geometry = useMemo(() => buildPieGeometry(segments), [segments]);
  const outerRx = 108;
  const outerRy = 74;
  const innerRx = 58;
  const innerRy = 40;
  const depth = 28;
  const cx = 124;
  const cy = 94;
  function walls(inner: boolean) {
    return geometry.flatMap(segment => {
      const ranges = inner ? segment.visibleInnerRanges : segment.visibleOuterRanges;
      return ranges.map(([start, end]) => <path key={`${segment.index}-${start}`}
        d={buildSideWallPath(cx, cy, inner ? innerRx : outerRx, inner ? innerRy : outerRy, depth, start, end)}
        fill={`url(#pie-side-${segment.index})`} />);
    });
  }
  return <svg className="pie-svg" viewBox="0 0 248 220" aria-label="事务占比饼图" role="img">
        <defs>
          {geometry.map(segment => <linearGradient key={`top-${segment.index}`} id={`top-segment-${segment.index}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={segment.topStart} />
              <stop offset="55%" stopColor={segment.color} />
              <stop offset="100%" stopColor={segment.topEnd} />
            </linearGradient>)}
          {geometry.map(segment => <linearGradient key={`side-${segment.index}`} id={`pie-side-${segment.index}`} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor={segment.sideStart} />
              <stop offset="100%" stopColor={segment.sideEnd} />
            </linearGradient>)}
          <radialGradient id="pie-center" cx="50%" cy="38%" r="75%">
            <stop stopColor="light-dark(#f4f7fcfa, transparent)" />
            <stop offset="100%" stopColor="light-dark(#d5ddebfa, transparent)" />
          </radialGradient>
          <clipPath id="pie-hole">
            <ellipse id="pie-opening" cx={cx} cy={cy} rx={innerRx} ry={innerRy} />
          </clipPath>
        </defs>

        <ellipse cx={cx} cy={cy + depth + 8} rx={outerRx + 8} ry={outerRy + 10} className="pie-floor-shadow" />

        {walls(false)}
        <use href="#pie-opening" fill="url(#pie-center)" />
        <g clipPath="url(#pie-hole)">{walls(true)}</g>

        {geometry.map(segment => <path key={segment.label} d={buildDonutSegmentPath(cx, cy, outerRx, outerRy, innerRx, innerRy, segment.startAngle, segment.endAngle)} fill={`url(#top-segment-${segment.index})`} className="pie-top-segment" />)}

        <text x={cx} y={cy + 8} textAnchor="middle" className="pie-core-label">
          事务占比
        </text>
    </svg>;
}
