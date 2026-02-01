
export enum PaletteSize {
  BASIC = '8-12色 (基础)',
  COMMON = '24-36色 (常用)',
  FULL = '48-64色 (全色)',
  LARGE = '100多色 (分类别)',
  COMPLETE = '全套 (200多色)'
}

export interface BeadColor {
  id: string;      // 编号如 H5, S01 (COCO)
  name: string;    // 名称
  mardId?: string; // MARD 对照编号
  hex: string;     // 颜色值
  series: string;  // 系列如 H, S, C
  category: string; // 类别：红色系、蓝色系等
  brand?: string;   // 品牌：COCO, Artkal 等
  isBasic: boolean;
  isCommon: boolean;
  isFull: boolean;
  isLarge: boolean;
}

export interface GridCell {
  beadId: string | null;
  color?: string; // 用于显示的原图颜色或拼豆颜色
  textColor?: string; // 预计算的文本颜色
}

export type GridData = GridCell[][];

export interface ProcessedImageData {
  grid: GridData;
  width: number;
  height: number;
}

export interface PatternAIResponse {
  grid: (string | null)[][];
  suggestedColors: string[];
}
