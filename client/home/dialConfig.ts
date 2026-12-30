export type SectorMotif = "island" | "lantern" | "cradle" | "cube" | "ark" | "canopy";

export interface DialSectorPreset {
  /** 栏目 ID，对应 config/site.json 的 mainSections[].title */
  sectionId: string;
  /** 与 Loading.module.css 一致的中心方位角（度，正上 0° 顺时针递增） */
  angle: number;
  /** 与 Loading.module.css 同步的主题光点色 */
  tone: string;
  /** 无图片时的渐暗/亮底色 */
  bgDark: string;
  bgLit: string;
  /** 矢量意象标识 */
  motif: SectorMotif;
  /** 扇内文字优先使用浅底深字还是深底白字（有高明度浅色图时可设 dark） */
  textContrast?: "light" | "dark";
  /** 可选插画路径与在 440x440 表盘坐标系中的定位（中心 (220,220), rOut=190） */
  image?: {
    src: string;
    x: number;
    y: number;
    width: number;
    height: number;
  };
}

/**
 * 六色空间方位严格对齐 client/shared/components/Loading.module.css：
 * 0° 橙 (#ffa500) -> 60° 浅蓝 (#add8e6) -> 120° 浅绿 (#90ee90)
 * -> 180° 纯白 (#ffffff) -> 240° 灰 (#808080) -> 300° 紫罗兰 (#ee82ee)
 *
 * 后续生成好其余 5 张扇形插画后，将图片放入 public/home/dial/ 并在对应条目填入 image 字段即可。
 */
export const DIAL_SECTOR_PRESETS: Record<string, DialSectorPreset> = {
  "island-world": {
    sectionId: "island-world",
    angle: 0,
    tone: "#ffa500",
    bgDark: "#5e3604",
    bgLit: "#f59e0b",
    motif: "island",
    textContrast: "dark",
    image: {
      src: "/home/dial/island-world.jpg",
      x: 102,
      y: -8,
      width: 236,
      height: 222,
    },
  },
  "fog-radio": {
    sectionId: "fog-radio",
    angle: 60,
    tone: "#add8e6",
    bgDark: "#1c3b4c",
    bgLit: "#5cb8d9",
    motif: "lantern",
    textContrast: "light",
  },
  "cloud-leaf": {
    sectionId: "cloud-leaf",
    angle: 120,
    tone: "#90ee90",
    bgDark: "#1a4129",
    bgLit: "#4cc968",
    motif: "cradle",
    textContrast: "light",
  },
  "white-hall": {
    sectionId: "white-hall",
    angle: 180,
    tone: "#ffffff",
    bgDark: "#384152",
    bgLit: "#e5e9f0",
    motif: "cube",
    textContrast: "light",
  },
  ark: {
    sectionId: "ark",
    angle: 240,
    tone: "#808080",
    bgDark: "#24262b",
    bgLit: "#6e737d",
    motif: "ark",
    textContrast: "light",
  },
  "star-dream": {
    sectionId: "star-dream",
    angle: 300,
    tone: "#ee82ee",
    bgDark: "#3f1c54",
    bgLit: "#c062d6",
    motif: "canopy",
    textContrast: "light",
  },
};
