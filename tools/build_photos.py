"""
Prépare les photos d'en-tête (web/photos) : deux tailles WebP et un masque de l'eau par photo.
Le masque (blanc = eau) dit à web/photo.js quelle partie de l'image suit la houle.

Usage : python tools/build_photos.py <dossier des originaux CODE.jpg> web/photos   (demande Pillow)
"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter

# Contours en fractions de l'image : zones d'eau, puis ce qui en sort (coques, roches, bouée…).
WATER = {
    "ACCUEIL": ([[(.45, .345), (1, .33), (1, .41), (.80, .41), (.62, .385)], [(1, .50), (1, 1), (0, 1), (0, .82), (.16, .905), (.19, .93), (.29, .895), (.31, .92), (.45, .87), (.72, .65), (.86, .60), (.93, .52)]], []),
    "ACCUEILG": ([[(0.45, 0.289), (1, 0.258), (1, 0.422), (0.8, 0.422), (0.62, 0.371)], [(1, 0.606), (1, 1.627), (0, 1.627), (0, 1.259), (0.16, 1.433), (0.19, 1.484), (0.29, 1.412), (0.31, 1.463), (0.45, 1.361), (0.72, 0.912), (0.86, 0.81), (0.93, 0.646)]], []),
    "GMP": ([[(0, .37), (.16, .37), (.26, .42), (.28, .60), (.34, .76), (.50, 1), (0, 1)]], []),
    "SGMP": ([[(0, .62), (.08, .625), (.45, .61), (.97, .565), (1, .52), (1, 1), (0, 1)]], [[(.50, .82), (.62, .60), (.72, .62), (.81, .80), (.76, .92), (.52, .95)]]),
    "STMO": ([[(0, .55), (1, .52), (1, 1), (0, 1)]], [[(.45, .60), (.58, .54), (.88, .58), (.88, .78), (.72, .86), (.45, .91)]]),
    "GCO": ([[(0, .10), (.05, .11), (.40, .45), (.60, .645), (.70, .64), (.69, .56), (.50, .43), (.56, .38), (.72, .345), (1, .345), (1, 1), (0, 1)]], []),
    "PEM": ([[(0, .13), (1, .11), (1, 1), (0, 1)]], [[(.04, .40), (.35, .35), (.86, .42), (1, .60), (1, .80), (.86, .96), (.62, .95), (.40, .85), (.19, .57), (.04, .50)], [(.40, .15), (.62, .15), (.62, .21), (.40, .21)]]),
    "GEM": ([[(0, .785), (1, .785), (1, 1), (0, 1)]], [[(.395, .7), (.43, .7), (.43, .8), (.395, .8)]]),
    "GOHM": ([[(0, 0), (1, 0), (1, 1), (0, 1)]], [[(.41, .08), (.57, .08), (.65, .36), (.65, .62), (.70, .74), (.64, .83), (.36, .83), (.31, .74), (.39, .4)]]),
    "SSIP": ([[(0, 0), (1, 0), (1, 1), (0, 1)]], [[(.17, .30), (.32, .24), (.49, .30), (.49, .15), (.90, .20), (.87, .37), (.77, .56), (.84, .62), (.83, .80), (.66, .78), (.50, .97), (.35, .96), (.35, .78), (.27, .60), (.18, .46)]]),
}

def main(src, out):
    out.mkdir(parents=True, exist_ok=True)
    for path in sorted(src.glob("*.jpg")):
        code, image = path.stem, Image.open(path).convert("RGB")
        for width, quality in ((1000, 72), (1900, 70)):
            image.resize((width, round(width * image.height / image.width)), Image.LANCZOS).save(out / f"{code}-{width}.webp", quality=quality, method=6)
        if code in WATER:
            w, h = 480, round(480 * image.height / image.width)
            mask = Image.new("L", (w, h)); draw = ImageDraw.Draw(mask)
            for shapes, value in zip(WATER[code], (255, 0)):
                for shape in shapes:
                    draw.polygon([(x * w, y * h) for x, y in shape], fill=value)
            mask.filter(ImageFilter.GaussianBlur(5)).convert("RGB").save(out / f"{code}-eau.webp", quality=80)

if __name__ == "__main__":
    main(Path(sys.argv[1]), Path(sys.argv[2]))
