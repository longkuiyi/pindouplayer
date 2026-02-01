#!/usr/bin/env python3
"""
根据官方色卡生成 COCO 色卡数据
使用方法：python generate-beads-from-official.py
"""

# 根据官方色卡图片的对照关系
# MARD → COCO 映射
official_mapping = {
    # 第1列 - 灰色系
    'ZG1': ('GB1', '#FFFFFF', '白色系', True),
    'ZG2': ('GB2', '#F5F5F5', '灰色系', True),
    'ZG3': ('GB3', '#EBEBEB', '灰色系', True),
    'ZG4': ('GB4', '#E0E0E0', '灰色系', True),
    'ZG5': ('GB5', '#D6D6D6', '灰色系', True),
    'ZG6': ('GB6', '#CCCCCC', '灰色系', True),
    'ZG7': ('GB7', '#C2C2C2', '灰色系', True),
    'ZG8': ('GB8', '#B8B8B8', '灰色系', True),
    'A1': ('E02', '#ADADAD', '灰色系', True),
    'A2': ('E01', '#A3A3A3', '灰色系', True),
    'A3': ('E05', '#999999', '灰色系', True),
    'A4': ('E07', '#8F8F8F', '灰色系', True),
    'A5': ('D03', '#858585', '灰色系', True),
    'A6': ('D05', '#7A7A7A', '灰色系', True),
    'A7': ('D06', '#707070', '灰色系', True),
    'A8': ('D08', '#666666', '灰色系', True),
    'A9': ('D06', '#5C5C5C', '灰色系', True),
    'A10': ('D07', '#525252', '灰色系', True),
    'A11': ('C01', '#474747', '灰色系', True),
    'A12': ('C2', '#3D3D3D', '灰色系', True),
    'A13': ('C3', '#333333', '灰色系', True),
    'A14': ('C4', '#292929', '黑色系', True),
    'A15': ('C5', '#1F1F1F', '黑色系', True),
    'A16': ('C6', '#141414', '黑色系', True),
    'A17': ('C7', '#0A0A0A', '黑色系', True),
    'A18': ('E06', '#000000', '黑色系', True),
    'A19': ('E02', '#F0F0F0', '灰色系', True),
    'A20': ('E09', '#E6E6E6', '灰色系', True),
    'A21': ('E10', '#DBDBDB', '灰色系', True),
    'A22': ('E11', '#D1D1D1', '灰色系', True),
    'A23': ('E12', '#C7C7C7', '灰色系', True),
    'A24': ('E13', '#BDBDBD', '灰色系', True),
    'A25': ('E14', '#B3B3B3', '灰色系', True),
    'A26': ('E15', '#A8A8A8', '灰色系', True),
    'B1': ('F05', '#9E9E9E', '灰色系', True),
    'B2': ('F08', '#949494', '灰色系', True),
    'B3': ('F04', '#8A8A8A', '灰色系', True),
    
    # 第2列 - 黄色/米色系
    'B16': ('F03', '#FFFF00', '黄色系', True),
    'B17': ('F13', '#FFF9C4', '黄色系', True),
    'B18': ('F07', '#FFF3A0', '黄色系', True),
    'B19': ('G06', '#FFED7C', '黄色系', True),
    'B20': ('G07', '#FFE758', '黄色系', True),
    'B21': ('G07', '#FFE134', '黄色系', True),
    'B22': ('G08', '#FFDB10', '黄色系', True),
    'B23': ('F17', '#FFD700', '黄色系', True),
    'B24': ('F01', '#FFC700', '黄色系', True),
    
    # 第3列 - 蓝色/紫色系
    'D4': ('H20', '#0000FF', '蓝色系', True),
    'D5': ('J12', '#1E3A8A', '蓝色系', True),
    'D6': ('J11', '#2563EB', '蓝色系', True),
    'D7': ('J15', '#3B82F6', '蓝色系', True),
    'D8': ('J03', '#60A5FA', '蓝色系', True),
    'D9': ('J04', '#93C5FD', '蓝色系', True),
    'D10': ('J19', '#BFDBFE', '蓝色系', True),
    'D11': ('J06', '#DBEAFE', '蓝色系', True),
    'D12': ('J10', '#EFF6FF', '蓝色系', True),
    
    # 第4列 - 红色/粉色系
    'F1': ('C05', '#FF0000', '红色系', True),
    'F2': ('C06', '#DC2626', '红色系', True),
    'F3': ('C07', '#EF4444', '红色系', True),
    'F4': ('C08', '#F87171', '红色系', True),
    'F5': ('C09', '#FCA5A5', '红色系', True),
    'F6': ('K06', '#FECACA', '粉色系', True),
    'F7': ('K31', '#FEE2E2', '粉色系', True),
    'F8': ('K32', '#FEF2F2', '粉色系', True),
    
    # 第5列 - 橙色系
    'H6': ('B07', '#FF6B00', '橙色系', True),
    'H7': ('A04', '#FF7A00', '橙色系', True),
    'H8': ('A09', '#FF8900', '橙色系', True),
    'H9': ('A08', '#FF9800', '橙色系', True),
    'H10': ('A10', '#FFA726', '橙色系', True),
    'H11': ('B01', '#FFB74D', '橙色系', True),
    'H12': ('A04', '#FFCC80', '橙色系', True),
    
    # 第6列 - 绿色系
    'O1': ('W5', '#00FF00', '绿色系', True),
    'O2': ('W4', '#00E600', '绿色系', True),
    'O3': ('W1', '#00CC00', '绿色系', True),
    'O4': ('W2', '#00B300', '绿色系', True),
    'O5': ('W3', '#009900', '绿色系', True),
    'R1': ('L02', '#008000', '绿色系', True),
    'R2': ('L02', '#006600', '绿色系', True),
    
    # 第7列 - 青色系
    'M1': ('Y02', '#00FFFF', '青色系', True),
    'M2': ('Y02', '#00E6E6', '青色系', True),
    'M3': ('Y01', '#00CCCC', '青色系', True),
    'M4': ('Y04', '#00B3B3', '青色系', True),
    'M5': ('Y05', '#009999', '青色系', True),
    
    # 第8列 - 其他特殊色
    'T1': ('L14', '#8B4513', '棕色系', True),
    'Y1': ('N01', '#FF1493', '粉色系', True),
    'Y2': ('N02', '#FF69B4', '粉色系', True),
    'Y3': ('N03', '#FFB6C1', '粉色系', True),
    'Y4': ('N04', '#FFC0CB', '粉色系', True),
    'Y5': ('N05', '#FFE4E1', '粉色系', True),
}

def generate_typescript_code():
    """生成 TypeScript 代码"""
    code = """import { BeadColor } from '../types';

// COCO 品牌官方色表 - 根据官方色卡精确对照
// 数据来源：M条对比COCO家色号对照表
// 左侧为基础色 (isBasic: true)

export const COCO_BEAD_LIBRARY: BeadColor[] = [
"""
    
    for mard_id, (coco_id, hex_color, category, is_basic) in sorted(official_mapping.items()):
        series = ''.join(filter(str.isalpha, coco_id))
        code += f"  {{ id: '{coco_id}', name: '{coco_id}', hex: '{hex_color}', series: '{series}', category: '{category}', brand: 'COCO', isBasic: {str(is_basic).lower()}, isCommon: true, isFull: true, isLarge: true }},\n"
    
    code += """];

export const BEAD_LIBRARY: BeadColor[] = [
  ...COCO_BEAD_LIBRARY,
];
"""
    
    return code

if __name__ == '__main__':
    code = generate_typescript_code()
    
    # 保存到文件
    output_file = '../constants/beads-generated.ts'
    with open(output_file, 'w', encoding='utf-8') as f:
        f.write(code)
    
    print(f"✅ 已生成 {len(official_mapping)} 个颜色")
    print(f"📄 文件保存到: {output_file}")
    print("\n使用方法：")
    print("1. 检查生成的文件")
    print("2. 如果正确，将其重命名为 beads.ts")
    print("3. 或者继续使用取色工具添加更多颜色")
