"""Turn the photos chosen in picks.json into small, upload-safe files in photos/.

Without picks.json, every photo in photos-original/<number>/ is used.

Fixes rotation, resizes, and removes GPS location and all other metadata.
Run again whenever you add or remove photos:  python prepare_photos.py
"""
import io
import json
import re
import sys
from pathlib import Path

try:
    from PIL import Image, ImageCms, ImageOps
except ImportError:
    sys.exit("Pillow is missing. Run: python -m pip install pillow pillow-heif")

try:
    from pillow_heif import register_heif_opener
    register_heif_opener()
    HEIF = True
except ImportError:
    HEIF = False

ROOT = Path(__file__).resolve().parent
SOURCE = ROOT / "photos-original"
OUT = ROOT / "photos"
TYPES = {".jpg", ".jpeg", ".png", ".webp", ".heic", ".heif"}
MAX_SIDE = 1600


def natural(path):
    return [int(p) if p.isdigit() else p for p in re.split(r"(\d+)", path.name.lower())]


def convert(src, dest, turn=0):
    with Image.open(src) as opened:
        img = ImageOps.exif_transpose(opened)
        if turn:
            img = img.rotate(turn, expand=True)
        icc = opened.info.get("icc_profile")
        if icc and img.mode == "RGB":
            try:
                img = ImageCms.profileToProfile(
                    img, ImageCms.ImageCmsProfile(io.BytesIO(icc)), ImageCms.createProfile("sRGB")
                )
            except ImageCms.PyCMSError:
                pass
        if img.mode in ("RGBA", "LA", "P"):
            img = img.convert("RGBA")
            paper = Image.new("RGBA", img.size, "white")
            img = Image.alpha_composite(paper, img)
        img = img.convert("RGB")
        img.thumbnail((MAX_SIDE, MAX_SIDE), Image.Resampling.LANCZOS)
        clean = Image.new("RGB", img.size)  # a new image carries no metadata
        clean.paste(img)
        clean.save(dest, "JPEG", quality=82, optimize=True, progressive=True)


def main():
    OUT.mkdir(exist_ok=True)
    for old in OUT.glob("*.jpg"):
        if re.fullmatch(r"\d+-\d+\.jpg", old.name):
            old.unlink()

    manifest, failed = {}, []
    picks = ROOT / "picks.json"
    if picks.exists():
        chosen = json.loads(picks.read_text(encoding="utf-8"))
        groups = [(n, [(SOURCE / p["file"], p.get("turn", 0)) for p in chosen[n]]) for n in sorted(chosen, key=int)]
    else:
        folders = [d for d in SOURCE.iterdir() if d.is_dir() and d.name.isdigit()] if SOURCE.exists() else []
        groups = [
            (d.name, [(f, 0) for f in sorted((f for f in d.iterdir() if f.is_file()), key=natural)])
            for d in sorted(folders, key=lambda d: int(d.name))
        ]
    for number, sources in groups:
        names = []
        for src, turn in sources:
            if src.suffix.lower() not in TYPES:
                failed.append(f"{number}/{src.name}: not a supported photo type")
                continue
            name = f"{int(number)}-{len(names) + 1:02d}.jpg"
            try:
                convert(src, OUT / name, turn)
            except Exception as err:
                (OUT / name).unlink(missing_ok=True)
                note = " (run: python -m pip install pillow-heif)" if not HEIF and src.suffix.lower() in {".heic", ".heif"} else ""
                failed.append(f"{number}/{src.name}: {err}{note}")
                continue
            names.append(name)
            print(ascii(f"  meeting {number}, photo {len(names)}: {src.name}"))
        manifest[str(int(number))] = names

    (OUT / "manifest.js").write_text(
        "// Written by prepare_photos.py\nwindow.PHOTO_FILES = " + json.dumps(manifest, indent=2) + ";\n",
        encoding="utf-8",
    )
    print(f"Done: {sum(map(len, manifest.values()))} photos ready.")
    if failed:
        print("SKIPPED:")
        for line in failed:
            print(ascii("  " + line))


if __name__ == "__main__":
    main()
