"""生成高清摄影背景图（WebP）。

背景图被 80-90% 深色渐变压暗、只透出色调与纹理，用户仍要求保持高清观感。
本脚本保留原图分辨率、不做高斯模糊，输出 WebP q82：WebP 为 4:4:4，无 JPEG
色度抽样造成的细节发糊，同画质下体积远小于 JPEG。非首屏背景走
IntersectionObserver 懒加载（滚动到才注入），不参与首屏加载；首屏 hero 单独
用 WebP q82（比旧版模糊 JPEG 更小更清晰），守住 LCP。

用法（项目根目录）：
  python tools/optimize_bg.py
生成后 HTML 中背景引用为 assets/photo/bg/XXX.webp（展示图仍用原图）。
"""
from PIL import Image, ImageOps
from pathlib import Path

SRC = Path('assets/photo')
OUT = Path('assets/photo/bg')
OUT.mkdir(parents=True, exist_ok=True)

# (文件名, 长边上限, WebP质量)。首屏 hero 与非首屏背景统一 q82，兼顾清晰与体积。
FILES = [
    ('DJI_0026-编辑.jpg', 1600, 82),   # 首屏 hero（preload / LCP）
    ('DSC04912.jpg', 1600, 82),
    ('微信图片_20260805194602_31_5.jpg', 1600, 82),
    ('微信图片_20260805194602_22_5.jpg', 1600, 82),
    ('DSC07551.jpg', 1600, 82),
    ('DSC04718.jpg', 1600, 82),
    ('DSC04238.jpg', 1600, 82),
    ('photo_doc_2.jpg', 1600, 82),
    ('photo_doc_1.jpg', 1600, 82),
]

total_before = total_after = 0
for name, max_w, quality in FILES:
    src = SRC / name
    if not src.exists():
        print(f'MISS {name}')
        continue
    im = ImageOps.exif_transpose(Image.open(src)).convert('RGB')
    if im.width > max_w:
        h = round(im.height * max_w / im.width)
        im = im.resize((max_w, h), Image.LANCZOS)
    dst = OUT / (Path(name).stem + '.webp')
    im.save(dst, 'WEBP', quality=quality, method=6)
    before, after = src.stat().st_size, dst.stat().st_size
    total_before += before
    total_after += after
    print(f'{name}: 原图{before//1024}KB -> 背景{after//1024}KB (webp q{quality})')

print(f'TOTAL: 原图{total_before//1024}KB -> 背景{total_after//1024}KB')
