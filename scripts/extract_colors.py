#!/usr/bin/env python3
"""
COCO 色卡自动取色脚本
使用方法：python extract_colors.py <图片路径>
"""

from PIL import Image
import sys

def rgb_to_hex(r, g, b):
    """将 RGB 转换为 HEX"""
    return f'#{r:02X}{g:02X}{b:02X}'

def extract_color_from_position(image, x, y, sample_size=5):
    """从指定位置提取颜色（取周围像素的平均值以减少噪点）"""
    pixels = []
    for dx in range(-sample_size//2, sample_size//2 + 1):
        for dy in range(-sample_size//2, sample_size//2 + 1):
            try:
                pixel = image.getpixel((x + dx, y + dy))
                if len(pixel) >= 3:  # RGB or RGBA
                    pixels.append(pixel[:3])
            except:
                pass
    
    if not pixels:
        return '#000000'
    
    # 计算平均值
    avg_r = sum(p[0] for p in pixels) // len(pixels)
    avg_g = sum(p[1] for p in pixels) // len(pixels)
    avg_b = sum(p[2] for p in pixels) // len(pixels)
    
    return rgb_to_hex(avg_r, avg_g, avg_b)

def main():
    if len(sys.argv) < 2:
        print("使用方法: python extract_colors.py <图片路径>")
        sys.exit(1)
    
    image_path = sys.argv[1]
    image = Image.open(image_path)
    
    print("图片尺寸:", image.size)
    print("\n请按照以下步骤操作：")
    print("1. 在图片查看器中打开图片")
    print("2. 将鼠标移动到色块中心")
    print("3. 记录坐标（x, y）")
    print("4. 输入到下面的坐标列表中\n")
    
    # 示例：手动定义色块的坐标位置
    # 格式：(色号, x坐标, y坐标)
    color_positions = [
        # 第一列 - A系列
        ('A01', 75, 82),
        ('A02', 75, 102),
        ('A03', 75, 122),
        # ... 继续添加其他色块的坐标
    ]
    
    print("// COCO 品牌官方色表")
    print("export const COCO_BEAD_LIBRARY: BeadColor[] = [")
    
    for bead_id, x, y in color_positions:
        hex_color = extract_color_from_position(image, x, y)
        series = ''.join(filter(str.isalpha, bead_id))
        print(f"  {{ id: '{bead_id}', name: '{bead_id}', hex: '{hex_color}', series: '{series}', category: '色系', brand: 'COCO', isBasic: true, isCommon: true, isFull: true, isLarge: true }},")
    
    print("];")

if __name__ == '__main__':
    main()
