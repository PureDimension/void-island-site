export type SectorMotif = "island" | "lantern" | "cradle" | "cube" | "ark" | "canopy";

export interface DialSectorPreset {
  /** 与 Loading.module.css 一致的中心方位角（度，正上 0° 顺时针递增） */
  angle: number;
  /** 与 Loading.module.css 同步的主题光点色 */
  tone: string;
  /** 扇区渐变色 */
  bgDark: string;
  bgLit: string;
  /** 矢量意象标识 */
  motif: SectorMotif;
}

/**
 * 六色空间方位严格对齐 client/shared/components/Loading.module.css：
 * 0° 橙 (#ffa500) -> 60° 浅蓝 (#add8e6) -> 120° 浅绿 (#90ee90)
 * -> 180° 纯白 (#ffffff) -> 240° 灰 (#808080) -> 300° 紫罗兰 (#ee82ee)
 */
export const DIAL_SECTOR_PRESETS: Record<string, DialSectorPreset> = {
  "island-world": {
    angle: 0,
    tone: "#ffa500",
    bgDark: "#5e3604",
    bgLit: "#f59e0b",
    motif: "island",
  },
  "fog-radio": {
    angle: 60,
    tone: "#add8e6",
    bgDark: "#1c3b4c",
    bgLit: "#5cb8d9",
    motif: "lantern",
  },
  "cloud-leaf": {
    angle: 120,
    tone: "#90ee90",
    bgDark: "#1a4129",
    bgLit: "#4cc968",
    motif: "cradle",
  },
  "white-hall": {
    angle: 180,
    tone: "#ffffff",
    bgDark: "#384152",
    bgLit: "#e5e9f0",
    motif: "cube",
  },
  ark: {
    angle: 240,
    tone: "#808080",
    bgDark: "#24262b",
    bgLit: "#6e737d",
    motif: "ark",
  },
  "star-dream": {
    angle: 300,
    tone: "#ee82ee",
    bgDark: "#3f1c54",
    bgLit: "#c062d6",
    motif: "canopy",
  },
};
