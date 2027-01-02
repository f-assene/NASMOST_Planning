"""
Images de la page d'accueil (site et application) : une vignette par rubrique, et les matières de la zone
« Mer et météo » : plage de Kribi, ciel nuageux (gris, teinté selon l'heure) et surface de l'eau.

Usage : python tools/build_home_tiles.py <dossier de sortie> <mesures sur la plage> <rochers> <pirogues> <houle>   (demande Pillow)
Les autres vignettes viennent des bannières web/photos/page-….webp.
"""
import sys
from pathlib import Path
from PIL import Image, ImageEnhance, ImageOps

PHOTOS = Path(__file__).resolve().parent.parent / "web" / "photos"
SIZE = (560, 420)
# rubrique : point à garder au centre
CENTER = {"annonces": (.5, .35), "opportunites": (.52, .62), "actualites": (.5, .4), "parcours": (.45, .35), "accueil": (.42, .2),
          "assistance": (.55, .5), "campus": (.35, .6), "recherche": (.72, .5), "infos": (.62, .3)}


def photo(path):
    return ImageOps.exif_transpose(Image.open(path)).convert("RGB")


def lively(image, color=1.18, contrast=1.05, light=1.04):
    return ImageEnhance.Brightness(ImageEnhance.Contrast(ImageEnhance.Color(image).enhance(color)).enhance(contrast)).enhance(light)


def main(out, work, rocks, beach, swell):
    out = Path(out)
    for name, center in CENTER.items():
        lively(ImageOps.fit(photo(PHOTOS / f"page-{name}.webp"), SIZE, Image.LANCZOS, centering=center)).save(out / f"tuile-{name}.webp", quality=74, method=6)
    image = photo(work)
    w, h = image.size
    lively(image.crop((0, int(.05 * h), w, int(.95 * h)))).resize((1100, round(1100 * .90 * h / w)), Image.LANCZOS).save(out / "tuile-planning.webp", quality=74, method=6)
    image = photo(beach)
    w, h = image.size
    lively(image.crop((0, int(.16 * h), w, int(.90 * h))), 1.45, 1.08, 1.12).resize((1400, round(1400 * .74 * h / w)), Image.LANCZOS).save(out / "mer-plage.webp", quality=72, method=6)
    image = photo(rocks)
    w, h = image.size
    sky = ImageOps.autocontrast(image.crop((0, 0, w, int(.30 * h))).convert("L"), cutoff=1)
    sky.point(lambda v: 120 + v * 135 // 255).resize((1100, round(1100 * .30 * h / w)), Image.LANCZOS).save(out / "mer-ciel.webp", quality=70, method=6)
    image = photo(swell)
    w, h = image.size
    water = ImageOps.autocontrast(image.crop((0, int(.44 * h), w, h)).convert("L"), cutoff=(1, .5))
    water = ImageOps.colorize(water, "#04506E", "#D9FBF6", mid="#12A0B8", midpoint=105)
    water.resize((1100, round(1100 * .56 * h / w)), Image.LANCZOS).save(out / "mer-eau.webp", quality=74, method=6)


if __name__ == "__main__":
    main(*sys.argv[1:6])
