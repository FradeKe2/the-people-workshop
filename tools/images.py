#!/usr/bin/env python3
"""Make the light versions of the screenshots: assets/locos/<name>.jpg -> <name>-480.webp, -960.webp, -1600.webp.

    python3 tools/images.py
Needs: pip install pillow. Run it after adding a picture, before node tools/build.mjs.
"""
import pathlib
from PIL import Image, ImageOps

for src in sorted((pathlib.Path(__file__).resolve().parent.parent / "assets/locos").iterdir()):
    if src.suffix.lower() not in (".jpg", ".jpeg", ".png"): continue
    im = ImageOps.exif_transpose(Image.open(src)).convert("RGB")
    for w in (480, 960, 1600):
        out = src.with_name(f"{src.stem}-{w}.webp")
        if out.exists() and out.stat().st_mtime >= src.stat().st_mtime: continue
        r = min(1, w / im.width)
        im.resize((round(im.width * r), round(im.height * r)), Image.LANCZOS).save(out, "WEBP", quality=80, method=6)
        print(out.name, out.stat().st_size // 1024, "KB")
