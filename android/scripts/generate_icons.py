#!/usr/bin/env python3
from pathlib import Path
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parents[3]
SOURCE = ROOT / "IMG_8946.png"
RES = ROOT / "android/app/src/main/res"

if not SOURCE.exists():
    raise SystemExit(f"App icon source not found: {SOURCE}")

image = Image.open(SOURCE).convert("RGBA")
# Center-crop to a square while preserving the uploaded logo artwork.
square = ImageOps.fit(image, (1024, 1024), method=Image.Resampling.LANCZOS, centering=(0.5, 0.5))

sizes = {
    "mipmap-mdpi": 48,
    "mipmap-hdpi": 72,
    "mipmap-xhdpi": 96,
    "mipmap-xxhdpi": 144,
    "mipmap-xxxhdpi": 192,
}
for folder, size in sizes.items():
    out = RES / folder
    out.mkdir(parents=True, exist_ok=True)
    icon = square.resize((size, size), Image.Resampling.LANCZOS)
    icon.save(out / "ic_launcher.png", optimize=True)
    icon.save(out / "ic_launcher_round.png", optimize=True)

# Android adaptive icon foreground: keep the artwork within the safe central zone.
adaptive = Image.new("RGBA", (432, 432), (0, 0, 0, 0))
art = square.resize((288, 288), Image.Resampling.LANCZOS)
adaptive.alpha_composite(art, (72, 72))
drawable = RES / "drawable"
drawable.mkdir(parents=True, exist_ok=True)
adaptive.save(drawable / "ic_launcher_foreground.png", optimize=True)

adaptive_dir = RES / "mipmap-anydpi-v26"
adaptive_dir.mkdir(parents=True, exist_ok=True)
(adaptive_dir / "ic_launcher.xml").write_text(
    '<?xml version="1.0" encoding="utf-8"?>\n'
    '<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n'
    '    <background android:drawable="@color/ic_launcher_background" />\n'
    '    <foreground android:drawable="@drawable/ic_launcher_foreground" />\n'
    '</adaptive-icon>\n',
    encoding="utf-8",
)
(adaptive_dir / "ic_launcher_round.xml").write_text(
    '<?xml version="1.0" encoding="utf-8"?>\n'
    '<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n'
    '    <background android:drawable="@color/ic_launcher_background" />\n'
    '    <foreground android:drawable="@drawable/ic_launcher_foreground" />\n'
    '</adaptive-icon>\n',
    encoding="utf-8",
)
values = RES / "values"
values.mkdir(parents=True, exist_ok=True)
color_file = values / "ic_launcher_background.xml"
color_file.write_text(
    '<?xml version="1.0" encoding="utf-8"?>\n'
    '<resources><color name="ic_launcher_background">#000000</color></resources>\n',
    encoding="utf-8",
)
print("Launcher icons generated from IMG_8946.png")
