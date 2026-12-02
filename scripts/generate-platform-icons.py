#!/usr/bin/env python3
"""Generate consistent AXIVESTRA Windows and Android launcher icons.

Android 8+ receives adaptive foreground/background resources. Older Android
launchers receive density-specific square PNG fallbacks. No external artwork,
network calls, or paid tooling is required.
"""
from pathlib import Path
import argparse
import re
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
DENSITIES = {
    "mipmap-mdpi": 48,
    "mipmap-hdpi": 72,
    "mipmap-xhdpi": 96,
    "mipmap-xxhdpi": 144,
    "mipmap-xxxhdpi": 192,
}
BG = (7, 23, 43, 255)

GOLD_A = (255, 232, 168, 255)
GOLD_B = (166, 93, 36, 255)
BLUE_A = (37, 229, 255, 255)
BLUE_B = (21, 80, 200, 255)

GOLD_SHAPE = [(98, 402), (151, 402), (414, 110), (361, 110)]
BLUE_SHAPE = [(98, 110), (151, 110), (414, 402), (361, 402)]


def vertical_gradient(size, start, end):
    width, height = size
    gradient = Image.new("RGBA", size)
    draw = ImageDraw.Draw(gradient)
    for y in range(height):
        t = y / max(1, height - 1)
        color = tuple(round(start[i] * (1 - t) + end[i] * t) for i in range(4))
        draw.line((0, y, width, y), fill=color)
    return gradient


def gradient_polygon(image, points, start, end):
    mask = Image.new("L", image.size, 0)
    ImageDraw.Draw(mask).polygon(points, fill=255)
    layer = vertical_gradient(image.size, start, end)
    image.alpha_composite(Image.composite(layer, Image.new("RGBA", image.size), mask))


def create_icon(size=1024):
    scale = size / 512
    image = Image.new("RGBA", (size, size), BG)
    draw = ImageDraw.Draw(image)
    rect = (round(20 * scale), round(20 * scale), round(492 * scale), round(492 * scale))
    draw.rounded_rectangle(
        rect,
        radius=round(112 * scale),
        fill=(8, 28, 50, 255),
        outline=(218, 168, 91, 255),
        width=max(2, round(12 * scale)),
    )
    draw.rounded_rectangle(
        (round(38*scale), round(38*scale), round(474*scale), round(474*scale)),
        radius=round(94*scale),
        outline=(57, 191, 255, 150),
        width=max(1, round(2*scale)),
    )

    bloom = Image.new("RGBA", image.size, (0, 0, 0, 0))
    ImageDraw.Draw(bloom).ellipse(
        (round(105*scale), round(105*scale), round(410*scale), round(410*scale)),
        fill=(0, 145, 255, 34),
    )
    image = Image.alpha_composite(
        image,
        bloom.filter(ImageFilter.GaussianBlur(max(1, round(34*scale)))),
    )

    gold_points = [(round(x*scale), round(y*scale)) for x, y in GOLD_SHAPE]
    blue_points = [(round(x*scale), round(y*scale)) for x, y in BLUE_SHAPE]
    gradient_polygon(image, gold_points, GOLD_A, GOLD_B)
    gradient_polygon(image, blue_points, BLUE_A, BLUE_B)

    draw = ImageDraw.Draw(image)
    draw.line(
        [(round(x*scale), round(y*scale)) for x, y in [(90, 131), (145, 131), (425, 413)]],
        fill=(184, 250, 255, 145),
        width=max(1, round(3*scale)),
    )
    draw.line(
        [(round(x*scale), round(y*scale)) for x, y in [(88, 379), (371, 95)]],
        fill=(255, 240, 199, 170),
        width=max(1, round(3*scale)),
    )
    return image


def create_adaptive_foreground(size=432):
    """Transparent X artwork kept inside Android's central 72dp safe zone."""
    image = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    scale = (size * (2 / 3)) / 512
    offset = size / 2 - 256 * scale

    def transform(points):
        return [(round(offset + x * scale), round(offset + y * scale)) for x, y in points]

    gradient_polygon(image, transform(GOLD_SHAPE), GOLD_A, GOLD_B)
    gradient_polygon(image, transform(BLUE_SHAPE), BLUE_A, BLUE_B)
    draw = ImageDraw.Draw(image)
    draw.line(
        transform([(90, 131), (145, 131), (425, 413)]),
        fill=(184, 250, 255, 175),
        width=max(1, round(3*scale)),
    )
    draw.line(
        transform([(88, 379), (371, 95)]),
        fill=(255, 240, 199, 190),
        width=max(1, round(3*scale)),
    )
    return image


def write_adaptive_resources(res):
    foreground = res / "drawable-nodpi"
    foreground.mkdir(parents=True, exist_ok=True)
    create_adaptive_foreground().save(
        foreground / "ic_launcher_foreground.png",
        optimize=True,
    )

    colors = res / "values"
    colors.mkdir(parents=True, exist_ok=True)
    (colors / "ic_launcher_background.xml").write_text(
        '<?xml version="1.0" encoding="utf-8"?>\n'
        '<resources>\n'
        '    <color name="ic_launcher_background">#07172B</color>\n'
        '</resources>\n',
        encoding="utf-8",
    )

    adaptive = res / "mipmap-anydpi-v26"
    adaptive.mkdir(parents=True, exist_ok=True)
    xml = (
        '<?xml version="1.0" encoding="utf-8"?>\n'
        '<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n'
        '    <background android:drawable="@color/ic_launcher_background" />\n'
        '    <foreground android:drawable="@drawable/ic_launcher_foreground" />\n'
        '</adaptive-icon>\n'
    )
    for name in ("ic_launcher.xml", "ic_launcher_round.xml"):
        (adaptive / name).write_text(xml, encoding="utf-8")



def ensure_manifest_launcher_icons():
    manifest = ROOT / "android" / "app" / "src" / "main" / "AndroidManifest.xml"
    if not manifest.is_file():
        raise RuntimeError(f"Android manifest not found: {manifest}")
    source = manifest.read_text(encoding="utf-8")
    match = re.search(r"<application\b[^>]*>", source, flags=re.S)
    if not match:
        raise RuntimeError("AndroidManifest.xml does not contain an application element")
    tag = match.group(0)
    for name, value in (
        ("android:icon", "@mipmap/ic_launcher"),
        ("android:roundIcon", "@mipmap/ic_launcher_round"),
    ):
        pattern = rf'{re.escape(name)}\s*=\s*["\'][^"\']*["\']'
        replacement = f'{name}="{value}"'
        if re.search(pattern, tag):
            tag = re.sub(pattern, replacement, tag)
        else:
            tag = tag[:-1] + f' {replacement}>'
    updated = source[:match.start()] + tag + source[match.end():]
    if updated != source:
        manifest.write_text(updated, encoding="utf-8")

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--desktop", action="store_true", help="write Windows ICO")
    parser.add_argument("--android", action="store_true", help="write Android launcher resources")
    args = parser.parse_args()
    if not args.desktop and not args.android:
        args.desktop = args.android = True

    icon = create_icon(1024)
    if args.desktop:
        target = ROOT / "build" / "axivestra.ico"
        target.parent.mkdir(parents=True, exist_ok=True)
        icon.save(
            target,
            format="ICO",
            sizes=[(16, 16), (24, 24), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)],
        )
        print(f"Generated {target}")

    if args.android:
        res = ROOT / "android" / "app" / "src" / "main" / "res"
        for folder, edge in DENSITIES.items():
            target = res / folder
            target.mkdir(parents=True, exist_ok=True)
            rendered = icon.resize((edge, edge), Image.Resampling.LANCZOS)
            rendered.save(target / "ic_launcher.png", optimize=True)
            rendered.save(target / "ic_launcher_round.png", optimize=True)
        write_adaptive_resources(res)
        ensure_manifest_launcher_icons()
        print("Generated AXIVESTRA legacy/adaptive icons and wired manifest launcher references")


if __name__ == "__main__":
    main()
