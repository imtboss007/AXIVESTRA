#!/usr/bin/env python3
"""Generate consistent AXIVESTRA Windows and Android launcher icons.

Android 8+ receives adaptive foreground/background resources. Older Android
launchers receive density-specific square PNG fallbacks. No external artwork,
network calls, or paid tooling is required.
"""
from pathlib import Path
import argparse
import re
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
DENSITIES = {
    "mipmap-mdpi": 48,
    "mipmap-hdpi": 72,
    "mipmap-xhdpi": 96,
    "mipmap-xxhdpi": 144,
    "mipmap-xxxhdpi": 192,
}
BG = (20, 43, 64, 255)

GOLD_A = (255, 232, 168, 255)
GOLD_B = (166, 93, 36, 255)
BLUE_A = (37, 229, 255, 255)
BLUE_B = (21, 80, 200, 255)

GOLD_SHAPE = [(357, 106), (416, 106), (149, 372), (88, 372)]
BLUE_SHAPE = [(88, 136), (150, 136), (419, 410), (359, 410)]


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
    """Render the full master mark, including the multi-layer metallic frame."""
    scale = size / 512
    image = Image.new("RGBA", (size, size), BG)
    draw = ImageDraw.Draw(image)

    def box(values):
        return tuple(round(v * scale) for v in values)

    def rounded(values, radius, fill, outline=None, width=1):
        draw.rounded_rectangle(box(values), radius=round(radius * scale),
                               fill=fill, outline=outline,
                               width=max(1, round(width * scale)))

    rounded((53, 35, 479, 477), 111, (10, 12, 13, 255), (73, 53, 30, 255), 17)
    rounded((59, 40, 473, 472), 106, (31, 25, 17, 255), (225, 184, 105, 255), 10)
    rounded((68, 49, 464, 463), 96, (16, 27, 39, 255), (244, 218, 162, 255), 5)
    rounded((76, 57, 456, 455), 88, (7, 29, 53, 255), (107, 89, 59, 255), 5)
    rounded((82, 63, 450, 449), 82, (7, 29, 53, 255), (205, 168, 102, 145), 2)

    gold_points = [(round(x * scale), round(y * scale)) for x, y in GOLD_SHAPE]
    blue_points = [(round(x * scale), round(y * scale)) for x, y in BLUE_SHAPE]
    gradient_polygon(image, gold_points, GOLD_A, GOLD_B)
    gradient_polygon(image, blue_points, BLUE_A, BLUE_B)
    return image


def create_adaptive_foreground(size=432):
    """Transparent Android foreground with the complete gold-framed master mark."""
    image = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    scale = (size * 0.76) / 512
    offset = size / 2 - 256 * scale

    def xy(value):
        return round(offset + value * scale)

    draw = ImageDraw.Draw(image)

    def rounded(values, radius, fill, outline=None, width=1):
        draw.rounded_rectangle(tuple(xy(v) for v in values),
                               radius=round(radius * scale),
                               fill=fill, outline=outline,
                               width=max(1, round(width * scale)))

    rounded((53, 35, 479, 477), 111, (10, 12, 13, 255), (73, 53, 30, 255), 17)
    rounded((59, 40, 473, 472), 106, (31, 25, 17, 255), (225, 184, 105, 255), 10)
    rounded((68, 49, 464, 463), 96, (16, 27, 39, 255), (244, 218, 162, 255), 5)
    rounded((76, 57, 456, 455), 88, (7, 29, 53, 255), (107, 89, 59, 255), 5)
    rounded((82, 63, 450, 449), 82, (7, 29, 53, 255), (205, 168, 102, 145), 2)

    def transform(points):
        return [(xy(x), xy(y)) for x, y in points]

    gradient_polygon(image, transform(GOLD_SHAPE), GOLD_A, GOLD_B)
    gradient_polygon(image, transform(BLUE_SHAPE), BLUE_A, BLUE_B)
    return image


def write_adaptive_resources(res):
    # Capacitor's actual template robot lives in drawable-v24, not
    # drawable-anydpi-v24. Android's v24-qualified drawable outranks the
    # unqualified PNG on API 24+, so it must be removed after every cap sync.
    stale_files = (
        res / "drawable-v24" / "ic_launcher_foreground.xml",
        res / "drawable-v24" / "$ic_launcher_foreground__0.xml",
        res / "drawable" / "ic_launcher_foreground.xml",
        res / "drawable" / "ic_launcher_background.xml",
        # Defensive cleanup for any earlier generated/merged variant.
        res / "drawable-anydpi-v24" / "ic_launcher_foreground.xml",
        res / "drawable-anydpi-v24" / "$ic_launcher_foreground__0.xml",
    )
    for stale in stale_files:
        if stale.exists():
            stale.unlink()

    # Remove only now-empty qualifier directories; retain unrelated drawables.
    for folder in (res / "drawable-v24", res / "drawable-anydpi-v24"):
        try:
            folder.rmdir()
        except OSError:
            pass

    foreground = res / "drawable-nodpi"
    foreground.mkdir(parents=True, exist_ok=True)
    create_adaptive_foreground().save(
        foreground / "axivestra_launcher_foreground.png",
        optimize=True,
    )

    colors = res / "values"
    colors.mkdir(parents=True, exist_ok=True)
    (colors / "ic_launcher_background.xml").write_text(
        '<?xml version="1.0" encoding="utf-8"?>\n'
        '<resources>\n'
        '    <color name="ic_launcher_background">#142B40</color>\n'
        '</resources>\n',
        encoding="utf-8",
    )

    adaptive = res / "mipmap-anydpi-v26"
    adaptive.mkdir(parents=True, exist_ok=True)
    xml = (
        '<?xml version="1.0" encoding="utf-8"?>\n'
        '<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n'
        '    <background android:drawable="@color/ic_launcher_background" />\n'
        '    <foreground android:drawable="@drawable/axivestra_launcher_foreground" />\n'
        '</adaptive-icon>\n'
    )
    for name in ("ic_launcher.xml", "ic_launcher_round.xml"):
        (adaptive / name).write_text(xml, encoding="utf-8")




def wire_android_launcher_resources():
    """Final post-Capacitor pass: make the manifest's adaptive icon use AXIVESTRA artwork."""
    res = ROOT / "android" / "app" / "src" / "main" / "res"

    # Remove template robot vectors at every known qualifier. This runs AFTER
    # cap sync and @capacitor/assets, so neither step can restore the robot.
    for stale in (
        res / "drawable-anydpi-v24" / "ic_launcher_foreground.xml",
        res / "drawable-anydpi-v24" / "$ic_launcher_foreground__0.xml",
        res / "drawable-v24" / "ic_launcher_foreground.xml",
        res / "drawable-v24" / "$ic_launcher_foreground__0.xml",
        res / "drawable" / "ic_launcher_foreground.xml",
        res / "drawable" / "ic_launcher_background.xml",
    ):
        if stale.exists():
            stale.unlink()

    foreground = res / "drawable-nodpi"
    foreground.mkdir(parents=True, exist_ok=True)
    create_adaptive_foreground(1024).save(
        foreground / "axivestra_launcher_foreground.png",
        optimize=True,
    )

    values = res / "values"
    values.mkdir(parents=True, exist_ok=True)
    (values / "ic_launcher_background.xml").write_text(
        '<?xml version="1.0" encoding="utf-8"?>\\n'
        '<resources><color name="ic_launcher_background">#071D35</color></resources>\\n',
        encoding="utf-8",
    )

    adaptive = res / "mipmap-anydpi-v26"
    adaptive.mkdir(parents=True, exist_ok=True)
    xml = (
        '<?xml version="1.0" encoding="utf-8"?>\\n'
        '<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\\n'
        '  <background android:drawable="@color/ic_launcher_background" />\\n'
        '  <foreground android:drawable="@drawable/axivestra_launcher_foreground" />\\n'
        '</adaptive-icon>\\n'
    )
    for name in ("ic_launcher.xml", "ic_launcher_round.xml"):
        (adaptive / name).write_text(xml, encoding="utf-8")

    # Ensure legacy launchers also receive the same complete master symbol.
    for folder, edge in DENSITIES.items():
        target = res / folder
        target.mkdir(parents=True, exist_ok=True)
        rendered = create_icon(1024).resize((edge, edge), Image.Resampling.LANCZOS)
        rendered.save(target / "ic_launcher.png", optimize=True)
        rendered.save(target / "ic_launcher_round.png", optimize=True)

    ensure_manifest_launcher_icons()
    print("Wired AXIVESTRA master mark after Capacitor asset generation")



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
    parser.add_argument("--android", action="store_true", help="write official Capacitor source icon assets")
    parser.add_argument("--wire-android", action="store_true", help="wire final Android launcher resources after Capacitor generation")
    args = parser.parse_args()
    if not args.desktop and not args.android and not args.wire_android:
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
        # Generate source artwork only. Let the official ionic-team Capacitor
        # Assets project generate and wire every Android resource and XML.
        assets = ROOT / "assets"
        assets.mkdir(parents=True, exist_ok=True)
        icon.save(assets / "icon-only.png", optimize=True)
        foreground = create_adaptive_foreground(1024)
        foreground.save(assets / "icon-foreground.png", optimize=True)
        background = Image.new("RGBA", (1024, 1024), (7, 29, 53, 255))
        background.save(assets / "icon-background.png", optimize=True)
        print("Generated AXIVESTRA source assets for official @capacitor/assets generator")

    if args.wire_android:
        wire_android_launcher_resources()


if __name__ == "__main__":
    main()
