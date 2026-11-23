function polarToEllipse(cx, cy, rx, ry, angle) {
  return {
    x: cx + Math.cos(angle) * rx,
    y: cy + Math.sin(angle) * ry
  };
}
export function buildDonutSegmentPath(cx, cy, outerRx, outerRy, innerRx, innerRy, startAngle, endAngle) {
  const middle = (startAngle + endAngle) / 2;
  const point = (rx, ry, angle) => {
    const { x, y } = polarToEllipse(cx, cy, rx, ry, angle);
    return `${x} ${y}`;
  };
  // Two half-arcs also represent a full circle, whose start and end coincide.
  return [
    `M ${point(outerRx, outerRy, startAngle)}`,
    `A ${outerRx} ${outerRy} 0 0 1 ${point(outerRx, outerRy, middle)}`,
    `A ${outerRx} ${outerRy} 0 0 1 ${point(outerRx, outerRy, endAngle)}`,
    `L ${point(innerRx, innerRy, endAngle)}`,
    `A ${innerRx} ${innerRy} 0 0 0 ${point(innerRx, innerRy, middle)}`,
    `A ${innerRx} ${innerRy} 0 0 0 ${point(innerRx, innerRy, startAngle)}`,
    "Z",
  ].join(" ");
}
function intersectAngleRange(startAngle, endAngle, visibleStart, visibleEnd) {
  const totalSpan = endAngle - startAngle;
  if (totalSpan === 0) return [];
  let segmentStart = startAngle;
  let segmentEnd = endAngle;
  if (segmentEnd < segmentStart) {
    segmentEnd += Math.PI * 2;
  }
  const windows = [[visibleStart, visibleEnd], [visibleStart + Math.PI * 2, visibleEnd + Math.PI * 2]];
  return windows.map(([windowStart, windowEnd]) => [Math.max(segmentStart, windowStart), Math.min(segmentEnd, windowEnd)]).filter(([hitStart, hitEnd]) => hitEnd > hitStart);
}
export function buildSideWallPath(cx, cy, rx, ry, depth, startAngle, endAngle) {
  const topStart = polarToEllipse(cx, cy, rx, ry, startAngle);
  const topEnd = polarToEllipse(cx, cy, rx, ry, endAngle);
  const bottomEnd = polarToEllipse(cx, cy + depth, rx, ry, endAngle);
  const bottomStart = polarToEllipse(cx, cy + depth, rx, ry, startAngle);
  const delta = endAngle - startAngle;
  const largeArcFlag = delta > Math.PI ? 1 : 0;
  return [`M ${topStart.x} ${topStart.y}`, `A ${rx} ${ry} 0 ${largeArcFlag} 1 ${topEnd.x} ${topEnd.y}`, `L ${bottomEnd.x} ${bottomEnd.y}`, `A ${rx} ${ry} 0 ${largeArcFlag} 0 ${bottomStart.x} ${bottomStart.y}`, "Z"].join(" ");
}
export function buildPieGeometry(segments) {
  const total = segments.reduce((sum, segment) => sum + segment.value, 0);
  let cursor = -Math.PI / 2;
  return segments.filter(segment => segment.value > 0).map((segment, index) => {
    const angle = segment.value / total * Math.PI * 2;
    const startAngle = cursor;
    const endAngle = cursor + angle;
    cursor = endAngle;
    return {
      ...segment,
      index,
      startAngle,
      endAngle,
      visibleOuterRanges: intersectAngleRange(startAngle, endAngle, 0, Math.PI),
      visibleInnerRanges: intersectAngleRange(startAngle, endAngle, 0, Math.PI)
    };
  });
}
