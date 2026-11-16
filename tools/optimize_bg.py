"""生成轻量摄影背景图。

摄影原图既用于前景展示，又被 CSS 用作区块背景。背景被 80–90% 深色渐变压暗，
只透出色调与纹理，用全尺寸原图做背景会拖慢首屏与滚动。本脚本把背景专用图
缩到 1400px、轻模糊、JPEG q52，输出到 assets/photo/bg/，展示图仍用原图。

用法（项目根目录）：
  python tools/optimize_bg.py
生成后在 HTML/CSS 里把背景引用从 assets/photo/XXX.jpg 改为 assets/photo/bg/XXX.jpg，
并去掉 background-attachment: fixed（fixed 视差会强制每帧重绘全屏背景）。
"""
from PIL import Image, ImageFilter, ImageOps
from pathlib import Path

SRC = Path('assets/photo')
OUT = Path('assets/photo/bg')
OUT.mkdir(parents=True, exist_ok=True)

# 首屏 hero 图要清晰（LCP），其余被深色压暗，可更激进压缩
FILES = [
    ('DJI_0026-编辑.jpg', 1600, 68, 0),
    ('DSC04912.jpg', 1400, 52, 1.2),
    ('微信图片_20260805194602_31_5.jpg', 1400, 52, 1.2),
    ('微信图片_20260805194602_22_5.jpg', 1400, 52, 1.2),
    ('DSC07551.jpg', 1400, 52, 1.2),
    ('DSC04718.jpg', 1400, 52, 1.2),
    ('DSC04238.jpg', 1400, 52, 1.2),
    ('photo_doc_2.jpg', 1400, 52, 1.2),
    ('photo_doc_1.jpg', 1400, 52, 1.2),
]

total_before = total_after = 0
for name, max_w, quality, blur in FILES:
    src = SRC / name
    if not src.exists():
        print(f'MISS {name}')
        continue
    im = Image.open(src)
    im = ImageOps.exif_transpose(im).convert('RGB')
    if im.width > max_w:
        h = round(im.height * max_w / im.width)
        im = im.resize((max_w, h), Image.LANCZOS)
    if blur:
        im = im.filter(ImageFilter.GaussianBlur(blur))
    dst = OUT / name
    im.save(dst, 'JPEG', quality=quality, optimize=True, progressive=True, subsampling=2)
    before, after = src.stat().st_size, dst.stat().st_size
    total_before += before
    total_after += after
    print(f'{name}: {before//1024}KB -> {after//1024}KB ({round((1-after/before)*100)}% off)')

print(f'TOTAL: {total_before//1024}KB -> {total_after//1024}KB ({round((1-total_after/total_before)*100)}% off)')
