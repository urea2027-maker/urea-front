"""Generate favicon and PWA/store icons from the Urea logo.

Usage (from the repo root):  npm run icons
The source logo is wide, so it is center-cropped to a square around the emblem.
"""

from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "src" / "assets" / "brand" / "urea-logo.jpeg"
OUT = ROOT / "public" / "icons"

# Horizontal center of the emblem inside the source image (it is not centered).
EMBLEM_CENTER_X = 205


def square_crop(img: Image.Image) -> Image.Image:
    side = min(img.size)
    left = max(0, min(img.width - side, EMBLEM_CENTER_X - side // 2))
    return img.crop((left, 0, left + side, side))


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    img = square_crop(Image.open(SOURCE).convert("RGB"))

    for size in (192, 512):
        img.resize((size, size), Image.LANCZOS).save(OUT / f"icon-{size}.png")

    # Maskable icon: emblem kept inside the 80% safe zone on a matching dark background.
    canvas = Image.new("RGB", (512, 512), img.getpixel((2, 2)))
    inner = img.resize((410, 410), Image.LANCZOS)
    canvas.paste(inner, (51, 51))
    canvas.save(OUT / "icon-maskable-512.png")

    img.resize((180, 180), Image.LANCZOS).save(OUT / "apple-touch-icon.png")
    img.resize((64, 64), Image.LANCZOS).save(ROOT / "public" / "favicon.png")
    print("Icons written to", OUT)


if __name__ == "__main__":
    main()
