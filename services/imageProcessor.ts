
import { BEAD_LIBRARY } from "../constants/beads";
import { GridData, BeadColor, ProcessedImageData } from "../types";

/**
 * 将 Hex 颜色转换为 RGB
 */
const hexToRgb = (hex: string) => {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result ? {
    r: parseInt(result[1], 16),
    g: parseInt(result[2], 16),
    b: parseInt(result[3], 16)
  } : { r: 0, g: 0, b: 0 };
};

/**
 * 将 RGB 转换为 Hex
 */
const rgbToHex = (r: number, g: number, b: number) => {
  return "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
};

/**
 * 计算两个颜色之间的距离平方（避免开方运算以提升性能）
 */
const colorDistanceSq = (rgb1: { r: number, g: number, b: number }, rgb2: { r: number, g: number, b: number }) => {
  return Math.pow(rgb1.r - rgb2.r, 2) +
    Math.pow(rgb1.g - rgb2.g, 2) +
    Math.pow(rgb1.b - rgb2.b, 2);
};

const MAX_DISTANCE_SQ = 255 * 255 * 3;

/**
 * 在拼豆库中寻找最接近的颜色（增加缓存以提升性能）
 */
const findClosestBead = (
  r: number, 
  g: number, 
  b: number, 
  paletteWithRgb: { bead: BeadColor, rgb: { r: number, g: number, b: number } }[],
  cache: Map<string, string | null>,
  thresholdSq?: number
): string | null => {
  const cacheKey = `${r},${g},${b},${thresholdSq ?? -1}`;
  if (cache.has(cacheKey)) {
    return cache.get(cacheKey)!;
  }

  let minDistance = Infinity;
  let closestId: string | null = null;
  const targetRgb = { r, g, b };

  for (const item of paletteWithRgb) {
    const distance = colorDistanceSq(targetRgb, item.rgb);
    if (distance < minDistance) {
      minDistance = distance;
      closestId = item.bead.id;
    }
    if (distance < 10) break;
  }
  
  const result = (thresholdSq !== undefined && minDistance > thresholdSq) ? null : closestId;
  cache.set(cacheKey, result);
  return result;
};

/**
 * 根据背景颜色计算文本颜色（黑或白）
 */
const getContrastColor = (r: number, g: number, b: number, cache: Map<string, string>) => {
  const cacheKey = `${r},${g},${b}`;
  if (cache.has(cacheKey)) return cache.get(cacheKey)!;
  
  // 使用 YIQ 亮度公式
  const yiq = ((r * 299) + (g * 587) + (b * 114)) / 1000;
  const result = (yiq >= 128) ? '#000000' : '#ffffff';
  cache.set(cacheKey, result);
  return result;
};

export const processImage = async (
  file: File, 
  maxSize: number = 48, 
  palette: BeadColor[] = BEAD_LIBRARY.filter(b => b.isBasic),
  threshold: number = 30
): Promise<ProcessedImageData> => {
  // 预计算调色板 RGB 和 ID 映射提升性能
  const paletteWithRgb = palette.map(bead => ({
    bead,
    rgb: hexToRgb(bead.hex)
  }));
  const paletteMap = new Map(palette.map(b => [b.id, b]));
  const paletteRgbMap = new Map(paletteWithRgb.map(item => [item.bead.id, item.rgb]));

  const closestBeadCache = new Map<string, string | null>();
  const contrastColorCache = new Map<string, string>();
  const thresholdSq = Math.max(0, Math.min(100, threshold)) / 100 * MAX_DISTANCE_SQ;

  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('无法创建 Canvas 上下文'));
        return;
      }

      // 计算缩放后的尺寸，保持长宽比
      let targetWidth = img.width;
      let targetHeight = img.height;

      if (targetWidth > maxSize || targetHeight > maxSize) {
        if (targetWidth > targetHeight) {
          targetHeight = Math.round((targetHeight * maxSize) / targetWidth);
          targetWidth = maxSize;
        } else {
          targetWidth = Math.round((targetWidth * maxSize) / targetHeight);
          targetHeight = maxSize;
        }
      }

      canvas.width = targetWidth;
      canvas.height = targetHeight;

      // 绘制图片到 canvas
      ctx.imageSmoothingEnabled = false; 
      ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

      const imageData = ctx.getImageData(0, 0, targetWidth, targetHeight);
      const data = imageData.data;
      const grid: GridData = [];

      // 分批处理像素，避免阻塞主线程
      const processRow = (y: number) => {
        const row = [];
        for (let x = 0; x < targetWidth; x++) {
          const i = (y * targetWidth + x) * 4;
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const a = data[i + 3];

          let beadId: string | null = null;
          let color: string | undefined = undefined;
          let textColor: string | undefined = undefined;

          if (a > 128) {
            beadId = findClosestBead(r, g, b, paletteWithRgb, closestBeadCache, thresholdSq);
            if (beadId) {
              const closestBead = paletteMap.get(beadId);
              color = closestBead ? closestBead.hex : rgbToHex(r, g, b);
              const beadRgb = paletteRgbMap.get(beadId) || { r, g, b };
              textColor = getContrastColor(beadRgb.r, beadRgb.g, beadRgb.b, contrastColorCache);
            } else {
              color = rgbToHex(r, g, b);
              textColor = getContrastColor(r, g, b, contrastColorCache);
            }
          }

          row.push({ beadId, color, textColor });
        }
        grid.push(row);

        if (y < targetHeight - 1) {
          // 每 5 行交出一次控制权，更流畅
          if (y % 5 === 0) {
            setTimeout(() => processRow(y + 1), 0);
          } else {
            processRow(y + 1);
          }
        } else {
          resolve({
            grid,
            width: targetWidth,
            height: targetHeight
          });
        }
      };

      processRow(0);
    };

    img.onerror = () => reject(new Error('图片加载失败'));
    img.src = URL.createObjectURL(file);
  });
};
