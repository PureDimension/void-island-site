export function hexToRgbString(value) {
  const normalized = value.replace("#", "").trim();
  if (normalized.length !== 6) return "rgb(186, 222, 255)";
  const r = Number.parseInt(normalized.slice(0, 2), 16);
  const g = Number.parseInt(normalized.slice(2, 4), 16);
  const b = Number.parseInt(normalized.slice(4, 6), 16);
  return `rgb(${r}, ${g}, ${b})`;
}
export function rgbStringToHex(value) {
  const numbers = value.match(/\d+/g)?.map(Number) ?? [];
  if (numbers.length < 3) return "#badeff";
  return `#${numbers.slice(0, 3).map(item => Math.max(0, Math.min(255, item)).toString(16).padStart(2, "0")).join("")}`;
}
export function parseRgbString(value) {
  const numbers = String(value ?? "").match(/\d+/g)?.map(Number) ?? [];
  if (numbers.length < 3) return [186, 222, 255];
  return numbers.slice(0, 3).map(item => Math.max(0, Math.min(255, item)));
}
export function mixRgb(base, target, amount) {
  return base.map((channel, index) => Math.round(channel * (1 - amount) + target[index] * amount));
}
export function rgbArrayToCss(rgb, alpha = 1) {
  return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha})`;
}
export function buildPieSegmentStyle(color) {
  const base = parseRgbString(color);
  return {
    color: rgbArrayToCss(base, 0.94),
    topStart: rgbArrayToCss(mixRgb(base, [255, 255, 255], 0.46)),
    topEnd: rgbArrayToCss(mixRgb(base, [255, 255, 255], 0.16)),
    sideStart: rgbArrayToCss(mixRgb(base, [28, 36, 48], 0.28)),
    sideEnd: rgbArrayToCss(mixRgb(base, [16, 20, 30], 0.54))
  };
}
