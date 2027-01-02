"""
Compose la photo de la page d'accueil : port de Kribi, teintes d'eau profonde, lumière du couchant,
carte du monde et routes maritimes au départ de Kribi.

Usage : python tools/build_home_photo.py <photo du port> web/vendor/world-atlas-2.0.2-countries-110m.json <dossier>
puis tools/build_photos.py sur ce dossier (ACCUEIL : téléphone ; ACCUEILG : grand écran).   (demande Pillow et numpy)
"""
import json
import math
import sys
import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter

W, SKY = 1900, 255                      # largeur finale, ciel ajouté en haut
TALL = (130, 120, 1700, 800)            # carte : x, y, largeur, hauteur
WIDE = (420, 24, 1420, 690)             # même chose sur la version grand écran
NORTH, SOUTH = 76, -56
KRIBI = (9.9, 2.9)
PORTS = [(4.1, 51.9), (-74, 40.6), (-46.3, -24), (31, -29.9), (55, 25), (103.8, 1.3), (121.8, 31.2), (-79.9, 9.3)]


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def grade(photo):
    photo = photo.resize((W, round(photo.height * W / photo.width)), Image.LANCZOS)
    px = np.asarray(photo.filter(ImageFilter.UnsharpMask(2, 60, 2)), np.float32) / 255
    top = np.median(px[:20], axis=(0, 1))
    px = np.concatenate([np.broadcast_to(top, (SKY, W, 3)), px])
    h = px.shape[0]
    y = np.linspace(0, 1, h)[:, None]
    x = np.linspace(0, 1, W)[None]
    lum = px @ np.array([.3, .59, .11], np.float32)
    blue = smooth(.03, .22, px[..., 2] - px[..., 0])       # eau, ciel, lointains
    px = (px - .5) * 1.06 + .44                            # un peu plus dense
    # bleus et blancs -> bleu-vert profond, de l'ombre à la lumière
    ramp = np.array([[.005, .10, .14], [.01, .27, .33], [.07, .47, .52], [.55, .78, .78]], np.float32)
    pos = np.clip(lum, 0, 1) * 3
    i = np.minimum(pos.astype(int), 2)
    f = (pos - i)[..., None]
    teal = ramp[i] * (1 - f) + ramp[i + 1] * f
    px = px * (1 - .80 * blue[..., None]) + teal * (.80 * blue[..., None])
    # ciel : dégradé sombre en haut, clair à l'horizon
    horizon = (SKY + 192 * W / 1181) / h
    sky = (1 - smooth(horizon - .02, horizon + .012, y)) * smooth(.45, .75, lum)
    tint = np.array([.01, .20, .27]) * (1 - (y / horizon)[..., None]) + np.array([.12, .47, .52]) * (y / horizon)[..., None]
    px = px * (1 - sky[..., None]) + np.broadcast_to(tint, px.shape) * sky[..., None]
    # lumière du couchant, en haut à droite
    d = np.sqrt(((x - .93) * 1.0) ** 2 + ((y - horizon * .93) * 1.25) ** 2)
    glow = np.exp(-(d / .22) ** 2)[..., None]
    px = 1 - (1 - np.clip(px, 0, 1)) * (1 - glow * np.array([1.0, .52, .12]) * .92)
    px *= (1 - .30 * smooth(.62, 1, y))[..., None]
    return Image.fromarray((np.clip(px, 0, 1) * 255).astype(np.uint8)), horizon


def rings(path):
    topo = json.load(open(path, encoding="utf-8"))
    s, t = topo["transform"]["scale"], topo["transform"]["translate"]
    arcs = []
    for arc in topo["arcs"]:
        a = b = 0
        line = []
        for dx, dy in arc:
            a, b = a + dx, b + dy
            line.append((a * s[0] + t[0], b * s[1] + t[1]))
        arcs.append(line)
    land = topo["objects"]["land"]
    for g in land.get("geometries", [land]):
        for poly in (g["arcs"] if g["type"] == "MultiPolygon" else [g["arcs"]]):
            for k, ring in enumerate(poly):
                pts = []
                for n in ring:
                    line = arcs[n] if n >= 0 else arcs[~n][::-1]
                    pts += line[1:] if pts else line
                flat = [pts[0]]                        # pas de saut de 360° à l'antiméridien
                for a, b in pts[1:]:
                    a += 360 * round((flat[-1][0] - a) / 360)
                    flat.append((a, b))
                if min(p[0] for p in flat) < -180:
                    flat = [(a + 360, b) for a, b in flat]
                yield k == 0, flat


def place(box, lon, lat):
    x, y, w, h = box
    return x + (lon + 170) / 360 * w, y + (NORTH - lat) / (NORTH - SOUTH) * h


def overlay(size, atlas, box):
    k = 2
    land = Image.new("L", (size[0] * k, size[1] * k))
    draw = ImageDraw.Draw(land)
    for outer, pts in rings(atlas):
        if max(p[1] for p in pts) > -60:
            draw.polygon([(a * k, b * k) for a, b in (place(box, *p) for p in pts)], fill=255 if outer else 0)
    routes = Image.new("L", land.size)
    draw = ImageDraw.Draw(routes)
    a = place(box, *KRIBI)
    for port in PORTS:
        b = place(box, *port)
        n = math.dist(a, b)
        c = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - .28 * n)
        line = [tuple(k * ((1 - t) ** 2 * p + 2 * t * (1 - t) * q + t * t * r) for p, q, r in zip(a, c, b)) for t in (i / 60 for i in range(61))]
        draw.line(line, fill=190, width=5, joint="curve")
        draw.ellipse([b[0] * k - 12, b[1] * k - 12, b[0] * k + 12, b[1] * k + 12], fill=255)
    draw.ellipse([a[0] * k - 15, a[1] * k - 15, a[0] * k + 15, a[1] * k + 15], fill=255)
    draw.ellipse([a[0] * k - 32, a[1] * k - 32, a[0] * k + 32, a[1] * k + 32], outline=255, width=6)
    return land.resize(size, Image.LANCZOS), routes.resize(size, Image.LANCZOS)


def draw_map(image, atlas, box, end, strength):
    """Pose la carte et les routes ; elles s'effacent autour de la hauteur end (début, fin)."""
    land, routes = overlay(image.size, atlas, box)
    y = np.linspace(0, 1, image.height)[:, None]
    fade = Image.fromarray(np.broadcast_to(255 * (1 - smooth(*end, y)), (image.height, W)).astype(np.uint8))
    image = Image.composite(Image.new("RGB", image.size, "#BFE3E4"), image, ImageChops.multiply(land.point(lambda v: v * strength), fade))
    halo = routes.filter(ImageFilter.GaussianBlur(8)).point(lambda v: min(255, v * 2))
    for layer, color in ((halo, "#8FF0EA"), (routes, "#FFFFFF")):
        image = Image.composite(Image.new("RGB", image.size, color), image, ImageChops.multiply(layer, fade))
    return image


def main(photo, atlas, out):
    image, horizon = grade(Image.open(photo).convert("RGB"))
    draw_map(image, atlas, TALL, (horizon + .02, horizon + .19), .58).save(f"{out}/ACCUEIL.jpg", quality=95)
    # grand écran : bande plus basse, haut assombri pour que la carte et le titre s'y lisent
    top = round(horizon * image.height) - 190
    wide = np.asarray(image.crop((0, top, W, top + 900)), np.float32) / 255
    y = np.linspace(0, 1, 900)[:, None, None]
    veil = .62 * (1 - smooth(.12, .62, y))
    wide = wide * (1 - veil) + np.array([.01, .17, .22]) * veil
    wide = Image.fromarray((np.clip(wide, 0, 1) * 255).astype(np.uint8))
    draw_map(wide, atlas, WIDE, (.48, .74), .36).save(f"{out}/ACCUEILG.jpg", quality=95)
    print(image.size, "horizon", round(horizon, 3), "haut de la bande", top)


if __name__ == "__main__":
    main(*sys.argv[1:4])
