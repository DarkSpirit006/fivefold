from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "icons"
OUT.mkdir(parents=True, exist_ok=True)

CREAM = (245, 241, 232)
GREEN = (49, 93, 71)


def blend(color, alpha, background):
    return tuple(round(background[i] * (1 - alpha) + color[i] * alpha) for i in range(3))


def make_icon(size, maskable=False):
    scale = 4
    canvas = Image.new("RGB", (size * scale, size * scale), GREEN)
    draw = ImageDraw.Draw(canvas)
    if maskable:
        # Keep the mark inside the central 80% safe zone.
        unit = size * scale / 100
        left, top, width, height = 19 * unit, 19 * unit, 62 * unit, 62 * unit
    else:
        unit = size * scale / 64
        left, top, width, height = 0, 0, 64 * unit, 64 * unit
        radius = 14 * unit

    if not maskable:
        draw.rounded_rectangle((0, 0, size * scale - 1, size * scale - 1), radius=radius, fill=GREEN)

    mark = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    md = ImageDraw.Draw(mark)
    bar_width = width / 10
    gap = width / 20
    heights = [0.48, 0.72, 1.0, 0.72, 0.48]
    opacities = [0.60, 0.78, 1.0, 0.78, 0.60]
    total = bar_width * 5 + gap * 4
    x = left + (width - total) / 2
    for height_ratio, opacity in zip(heights, opacities):
        bar_height = height * height_ratio
        y = top + (height - bar_height) / 2
        md.rounded_rectangle(
            (x, y, x + bar_width, y + bar_height),
            radius=bar_width * 0.27,
            fill=(*CREAM, round(255 * opacity)),
        )
        x += bar_width + gap
    canvas = Image.alpha_composite(canvas.convert("RGBA"), mark).convert("RGB")
    return canvas.resize((size, size), Image.Resampling.LANCZOS)


for size in (192, 512):
    make_icon(size).save(OUT / f"icon-{size}.png", optimize=True)
make_icon(512, maskable=True).save(OUT / "maskable-512.png", optimize=True)
make_icon(180).save(OUT / "apple-touch-icon.png", optimize=True)
print("Fivefold icons generated in public/icons.")
