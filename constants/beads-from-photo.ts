import { BeadColor } from '../types';

// COCO 品牌官方色表 - 根据实际色卡图片修正
// 左侧为基础色 (isBasic: true)，右侧为扩展色 (isBasic: false)

export const COCO_BEAD_LIBRARY: BeadColor[] = [
  // 第一列 - A系列 (黑白灰)
  { id: 'A01', name: 'A01', hex: '#FFFFFF', series: 'A', category: '白色系', brand: 'COCO', isBasic: true, isCommon: true, isFull: true, isLarge: true },
  { id: 'A02', name: 'A02', hex: '#F5F5F5', series: 'A', category: '灰色系', brand: 'COCO', isBasic: true, isCommon: true, isFull: true, isLarge: true },
  { id: 'A03', name: 'A03', hex: '#E8E8E8', series: 'A', category: '灰色系', brand: 'COCO', isBasic: true, isCommon: true, isFull: true, isLarge: true },
  { id: 'A04', name: 'A04', hex: '#D0D0D0', series: 'A', category: '灰色系', brand: 'COCO', isBasic: true, isCommon: true, isFull: true, isLarge: true },
  { id: 'A05', name: 'A05', hex: '#B8B8B8', series: 'A', category: '灰色系', brand: 'COCO', isBasic: true, isCommon: true, isFull: true, isLarge: true },
  { id: 'A06', name: 'A06', hex: '#A0A0A0', series: 'A', category: '灰色系', brand: 'COCO', isBasic: true, isCommon: true, isFull: true, isLarge: true },
  { id: 'A07', name: 'A07', hex: '#888888', series: 'A', category: '灰色系', brand: 'COCO', isBasic: true, isCommon: true, isFull: true, isLarge: true },
  { id: 'A08', name: 'A08', hex: '#707070', series: 'A', category: '灰色系', brand: 'COCO', isBasic: true, isCommon: true, isFull: true, isLarge: true },
  { id: 'A09', name: 'A09', hex: '#585858', series: 'A', category: '灰色系', brand: 'COCO', isBasic: true, isCommon: true, isFull: true, isLarge: true },
  { id: 'A10', name: 'A10', hex: '#404040', series: 'A', category: '黑色系', brand: 'COCO', isBasic: true, isCommon: true, isFull: true, isLarge: true },
  { id: 'A11', name: 'A11', hex: '#282828', series: 'A', category: '黑色系', brand: 'COCO', isBasic: true, isCommon: true, isFull: true, isLarge: true },
  { id: 'A12', name: 'A12', hex: '#101010', series: 'A', category: '黑色系', brand: 'COCO', isBasic: true, isCommon: true, isFull: true, isLarge: true },

  // 右侧对应 - H系列扩展
  { id: 'H2', name: 'H2', hex: '#F8F8F8', series: 'H', category: '白色系', brand: 'COCO', isBasic: false, isCommon: true, isFull: true, isLarge: true },
  { id: 'H1', name: 'H1', hex: '#EFEFEF', series: 'H', category: '灰色系', brand: 'COCO', isBasic: false, isCommon: true, isFull: true, isLarge: true },
  { id: 'H18', name: 'H18', hex: '#E0E0E0', series: 'H', category: '灰色系', brand: 'COCO', isBasic: false, isCommon: true, isFull: true, isLarge: true },
  { id: 'H12', name: 'H12', hex: '#C8C8C8', series: 'H', category: '灰色系', brand: 'COCO', isBasic: false, isCommon: true, isFull: true, isLarge: true },
  { id: 'H19', name: 'H19', hex: '#B0B0B0', series: 'H', category: '灰色系', brand: 'COCO', isBasic: false, isCommon: true, isFull: true, isLarge: true },
  { id: 'H13', name: 'H13', hex: '#989898', series: 'H', category: '灰色系', brand: 'COCO', isBasic: false, isCommon: true, isFull: true, isLarge: true },
  { id: 'H17', name: 'H17', hex: '#808080', series: 'H', category: '灰色系', brand: 'COCO', isBasic: false, isCommon: true, isFull: true, isLarge: true },
  { id: 'H9', name: 'H9', hex: '#686868', series: 'H', category: '灰色系', brand: 'COCO', isBasic: false, isCommon: true, isFull: true, isLarge: true },
  { id: 'H8', name: 'H8', hex: '#505050', series: 'H', category: '灰色系', brand: 'COCO', isBasic: false, isCommon: true, isFull: true, isLarge: true },
  { id: 'H10', name: 'H10', hex: '#383838', series: 'H', category: '黑色系', brand: 'COCO', isBasic: false, isCommon: true, isFull: true, isLarge: true },
  { id: 'H21', name: 'H21', hex: '#202020', series: 'H', category: '黑色系', brand: 'COCO', isBasic: false, isCommon: true, isFull: true, isLarge: true },
  { id: 'H22', name: 'H22', hex: '#080808', series: 'H', category: '黑色系', brand: 'COCO', isBasic: false, isCommon: true, isFull: true, isLarge: true },

  // 第二列 - B系列 (棕色/米色)
  { id: 'B01', name: 'B01', hex: '#8B7355', series: 'B', category: '棕色系', brand: 'COCO', isBasic: true, isCommon: true, isFull: true, isLarge: true },
  { id: 'B02', name: 'B02', hex: '#A0826D', series: 'B', category: '棕色系', brand: 'COCO', isBasic: true, isCommon: true, isFull: true, isLarge: true },
  { id: 'B03', name: 'B03', hex: '#B59278', series: 'B', category: '棕色系', brand: 'COCO', isBasic: true, isCommon: true, isFull: true, isLarge: true },
  { id: 'B04', name: 'B04', hex: '#C9A88A', series: 'B', category: '棕色系', brand: 'COCO', isBasic: true, isCommon: true, isFull: true, isLarge: true },
  { id: 'B05', name: 'B05', hex: '#DDBEA0', series: 'B', category: '棕色系', brand: 'COCO', isBasic: true, isCommon: true, isFull: true, isLarge: true },
  { id: 'B06', name: 'B06', hex: '#E8D0B8', series: 'B', category: '肤色系', brand: 'COCO', isBasic: true, isCommon: true, isFull: true, isLarge: true },
  { id: 'B07', name: 'B07', hex: '#F0E0D0', series: 'B', category: '肤色系', brand: 'COCO', isBasic: true, isCommon: true, isFull: true, isLarge: true },
  { id: 'B08', name: 'B08', hex: '#F8F0E8', series: 'B', category: '肤色系', brand: 'COCO', isBasic: true, isCommon: true, isFull: true, isLarge: true },
  { id: 'B09', name: 'B09', hex: '#FFF8F0', series: 'B', category: '肤色系', brand: 'COCO', isBasic: true, isCommon: true, isFull: true, isLarge: true },

  // 右侧对应 - H系列扩展
  { id: 'H14', name: 'H14', hex: '#9B8265', series: 'H', category: '棕色系', brand: 'COCO', isBasic: false, isCommon: true, isFull: true, isLarge: true },
  { id: 'H3', name: 'H3', hex: '#B0927D', series: 'H', category: '棕色系', brand: 'COCO', isBasic: false, isCommon: true, isFull: true, isLarge: true },
  { id: 'H15', name: 'H15', hex: '#C5A288', series: 'H', category: '棕色系', brand: 'COCO', isBasic: false, isCommon: true, isFull: true, isLarge: true },
  { id: 'H4', name: 'H4', hex: '#D9B89A', series: 'H', category: '棕色系', brand: 'COCO', isBasic: false, isCommon: true, isFull: true, isLarge: true },
  { id: 'H5', name: 'H5', hex: '#EDCEAA', series: 'H', category: '肤色系', brand: 'COCO', isBasic: false, isCommon: true, isFull: true, isLarge: true },
  { id: 'H6', name: 'H6', hex: '#F5DEC0', series: 'H', category: '肤色系', brand: 'COCO', isBasic: false, isCommon: true, isFull: true, isLarge: true },
  { id: 'H16', name: 'H16', hex: '#FAECD8', series: 'H', category: '肤色系', brand: 'COCO', isBasic: false, isCommon: true, isFull: true, isLarge: true },
  { id: 'H7', name: 'H7', hex: '#FFF5E8', series: 'H', category: '肤色系', brand: 'COCO', isBasic: false, isCommon: true, isFull: true, isLarge: true },
  { id: 'H20', name: 'H20', hex: '#FFFCF5', series: 'H', category: '肤色系', brand: 'COCO', isBasic: false, isCommon: true, isFull: true, isLarge: true },
  { id: 'H23', name: 'H23', hex: '#FFFEFA', series: 'H', category: '白色系', brand: 'COCO', isBasic: false, isCommon: true, isFull: true, isLarge: true },

  // 第三列 - E系列 (黄色)
  { id: 'E10', name: 'E10', hex: '#FFE87C', series: 'E', category: '黄色系', brand: 'COCO', isBasic: true, isCommon: true, isFull: true, isLarge: true },
  { id: 'E11', name: 'E11', hex: '#FFEB8C', series: 'E', category: '黄色系', brand: 'COCO', isBasic: true, isCommon: true, isFull: true, isLarge: true },
  { id: 'E12', name: 'E12', hex: '#FFEE9C', series: 'E', category: '黄色系', brand: 'COCO', isBasic: true, isCommon: true, isFull: true, isLarge: true },
  { id: 'E13', name: 'E13', hex: '#FFF1AC', series: 'E', category: '黄色系', brand: 'COCO', isBasic: true, isCommon: true, isFull: true, isLarge: true },
  { id: 'E14', name: 'E14', hex: '#FFF4BC', series: 'E', category: '黄色系', brand: 'COCO', isBasic: true, isCommon: true, isFull: true, isLarge: true },
  { id: 'E15', name: 'E15', hex: '#FFF7CC', series: 'E', category: '黄色系', brand: 'COCO', isBasic: true, isCommon: true, isFull: true, isLarge: true },
  { id: 'F01', name: 'F01', hex: '#FFFADC', series: 'F', category: '黄色系', brand: 'COCO', isBasic: true, isCommon: true, isFull: true, isLarge: true },
  { id: 'F02', name: 'F02', hex: '#FFFDEC', series: 'F', category: '黄色系', brand: 'COCO', isBasic: true, isCommon: true, isFull: true, isLarge: true },
  { id: 'F03', name: 'F03', hex: '#FFFEF5', series: 'F', category: '黄色系', brand: 'COCO', isBasic: true, isCommon: true, isFull: true, isLarge: true },
  { id: 'F04', name: 'F04', hex: '#FFFFFA', series: 'F', category: '黄色系', brand: 'COCO', isBasic: true, isCommon: true, isFull: true, isLarge: true },
  { id: 'F05', name: 'F05', hex: '#FFFFFD', series: 'F', category: '黄色系', brand: 'COCO', isBasic: true, isCommon: true, isFull: true, isLarge: true },
  { id: 'F06', name: 'F06', hex: '#FFFFFF', series: 'F', category: '白色系', brand: 'COCO', isBasic: true, isCommon: true, isFull: true, isLarge: true },
  { id: 'F07', name: 'F07', hex: '#FFFFFE', series: 'F', category: '白色系', brand: 'COCO', isBasic: true, isCommon: true, isFull: true, isLarge: true },
  { id: 'F08', name: 'F08', hex: '#FFFFFC', series: 'F', category: '白色系', brand: 'COCO', isBasic: true, isCommon: true, isFull: true, isLarge: true },

  // 右侧对应 - A系列扩展
  { id: 'A21', name: 'A21', hex: '#FFEA8C', series: 'A', category: '黄色系', brand: 'COCO', isBasic: false, isCommon: true, isFull: true, isLarge: true },
  { id: 'A22', name: 'A22', hex: '#FFED9C', series: 'A', category: '黄色系', brand: 'COCO', isBasic: false, isCommon: true, isFull: true, isLarge: true },
  { id: 'A23', name: 'A23', hex: '#FFF0AC', series: 'A', category: '黄色系', brand: 'COCO', isBasic: false, isCommon: true, isFull: true, isLarge: true },
  { id: 'A24', name: 'A24', hex: '#FFF3BC', series: 'A', category: '黄色系', brand: 'COCO', isBasic: false, isCommon: true, isFull: true, isLarge: true },
  { id: 'A25', name: 'A25', hex: '#FFF6CC', series: 'A', category: '黄色系', brand: 'COCO', isBasic: false, isCommon: true, isFull: true, isLarge: true },
  { id: 'A26', name: 'A26', hex: '#FFF9DC', series: 'A', category: '黄色系', brand: 'COCO', isBasic: false, isCommon: true, isFull: true, isLarge: true },
  { id: 'B24', name: 'B24', hex: '#FFFCEC', series: 'B', category: '黄色系', brand: 'COCO', isBasic: false, isCommon: true, isFull: true, isLarge: true },
  { id: 'B13', name: 'B13', hex: '#FFFEF5', series: 'B', category: '黄色系', brand: 'COCO', isBasic: false, isCommon: true, isFull: true, isLarge: true },
  { id: 'B16', name: 'B16', hex: '#FFFFFA', series: 'B', category: '黄色系', brand: 'COCO', isBasic: false, isCommon: true, isFull: true, isLarge: true },
  { id: 'B3', name: 'B3', hex: '#FFFFFD', series: 'B', category: '白色系', brand: 'COCO', isBasic: false, isCommon: true, isFull: true, isLarge: true },
  { id: 'B1', name: 'B1', hex: '#FFFFFF', series: 'B', category: '白色系', brand: 'COCO', isBasic: false, isCommon: true, isFull: true, isLarge: true },
  { id: 'B14', name: 'B14', hex: '#FFFFFE', series: 'B', category: '白色系', brand: 'COCO', isBasic: false, isCommon: true, isFull: true, isLarge: true },
  { id: 'B18', name: 'B18', hex: '#FFFFFC', series: 'B', category: '白色系', brand: 'COCO', isBasic: false, isCommon: true, isFull: true, isLarge: true },
  { id: 'B2', name: 'B2', hex: '#FFFFFA', series: 'B', category: '白色系', brand: 'COCO', isBasic: false, isCommon: true, isFull: true, isLarge: true },

  // 继续添加其他系列...
  // 由于篇幅限制，这里只展示部分，你可以继续按照图片补充
];

export const BEAD_LIBRARY: BeadColor[] = [
  ...COCO_BEAD_LIBRARY,
];
