"""
Dessine les trois figures du climat de Kribi (rose des vents, rose de houle, diagramme ombrothermique)
à partir de tools/climat_kribi.json. Une figure par langue, en SVG, dans web/climat/.

Usage : python tools/build_climat.py
La terre est une image satellite Esri World Imagery (web/climat/terre.webp, emprise 7,720 à 10,5°E et 1,186 à 3,966°N),
découpée au trait de côte. Les rayons des roses sont proportionnels aux fréquences ; une goutte vaut 50 mm de pluie.
"""
import json
import math
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
D = json.loads((ROOT / "tools/climat_kribi.json").read_text(encoding="utf-8"))
T = {
    "fr": {"dirs": ("N", "E", "S", "O"), "dec": ",", "months": "J F M A M J J A S O N D".split(), "sea": "Océan Atlantique", "land": "Cameroun", "bioko": "Bioko",
           "wt": "Le vent", "st": "La houle", "ot": "La pluie et la température", "from_w": "d'où il souffle, et à quelle vitesse", "from_s": "d'où elle vient, et sa hauteur", "wind": "Vitesse du vent (km/h)", "wave": "Hauteur des vagues (m)", "dry": "mois secs (P &lt; 2T)", "drop": "une goutte = 50 mm", "rain": "Pluie (mm)", "temp": "Température (°C)",
           "wa": "Rose des vents au large de Kribi : le vent vient du sud-ouest 42 % du temps, de l'ouest-sud-ouest 24 %, du sud-sud-ouest 16 %.",
           "sa": "Rose de houle au large de Kribi : les vagues viennent du sud-ouest, entre 205 et 235 degrés, 99 % du temps.",
           "oa": "Diagramme ombrothermique de Kribi : pluies maximales en septembre (393 mm) et en mai (264 mm), mois secs en décembre et janvier, température entre 25 et 27 °C."},
    "en": {"dirs": ("N", "E", "S", "W"), "dec": ".", "months": "J F M A M J J A S O N D".split(), "sea": "Atlantic Ocean", "land": "Cameroon", "bioko": "Bioko",
           "wt": "The wind", "st": "The swell", "ot": "Rain and temperature", "from_w": "where it blows from, and how fast", "from_s": "where it comes from, and its height", "wind": "Wind speed (km/h)", "wave": "Wave height (m)", "dry": "dry months (P &lt; 2T)", "drop": "one drop = 50 mm", "rain": "Rain (mm)", "temp": "Temperature (°C)",
           "wa": "Wind rose off Kribi: the wind comes from the south-west 42% of the time, from the west-south-west 24%, from the south-south-west 16%.",
           "sa": "Swell rose off Kribi: waves come from the south-west, between 205 and 235 degrees, 99% of the time.",
           "oa": "Ombrothermic diagram for Kribi: most rain in September (393 mm) and May (264 mm), dry months in December and January, temperature between 25 and 27 °C."},
}
WIND = ("#FFF3C4", "#FFD34A", "#FF9B33", "#F0592A")
WAVE = ("#2A8DB3", "#55B3D1", "#8FD5E6", "#C9EEF5", "#FFFFFF")
HX, HY, R = 180, 184, 164          # hublot
CX, CY = 226, 134                  # point des données, au nord-est du hublot : les pétales vont vers le sud-ouest
LON, LAT, DEG = 9.5, 3.0, 118.0    # ses coordonnées ; pixels par degré
n = lambda v: f"{v:.1f}".rstrip("0").rstrip(".")


def polar(deg, r, x=None, y=None):
    a = math.radians(deg)
    return (CX if x is None else x) + r * math.sin(a), (CY if y is None else y) - r * math.cos(a)


def petal(deg, half, a, b, tip):
    """Part de pétale entre deux rayons ; le dernier morceau finit en pointe arrondie, sans dépasser sa valeur."""
    x1, y1 = polar(deg - half, a); x2, y2 = polar(deg - half, b); x3, y3 = polar(deg + half, b); x4, y4 = polar(deg + half, a)
    if tip and b - a > 5:
        k = min(.34 * (b - a), 14)
        sx, sy = polar(deg - half, b - k); ex, ey = polar(deg + half, b - k); cx, cy = polar(deg - half * .55, b); dx, dy = polar(deg + half * .55, b)
        end = f"L{n(sx)} {n(sy)}C{n(cx)} {n(cy)} {n(dx)} {n(dy)} {n(ex)} {n(ey)}"
        # la courbe passe à b au milieu
        mx, my = polar(deg, b); end = f"L{n(sx)} {n(sy)}Q{n(cx)} {n(cy)} {n(mx)} {n(my)}Q{n(dx)} {n(dy)} {n(ex)} {n(ey)}"
    else:
        end = f"L{n(x2)} {n(y2)}A{n(b)} {n(b)} 0 0 1 {n(x3)} {n(y3)}"
    inner = f"A{n(a)} {n(a)} 0 0 0 {n(x1)} {n(y1)}" if a > .5 else ""
    return f"M{n(x1)} {n(y1)}{end}L{n(x4)} {n(y4)}{inner}Z"


def rose(kind, lang, small=False):
    """small : deux roses côte à côte sur un téléphone ; textes deux fois plus gros, moins d'étiquettes."""
    t = T[lang]; wind = kind == "vent"; colors = WIND if wind else WAVE
    rows = [(i * 22.5, r) for i, r in enumerate(D["vent"]["table"])] if wind else [(int(k), r) for k, r in D["vagues"]["table"].items()]
    top, rings, half = (45, (10, 20, 30, 40), 9) if wind else (62, (20, 40, 60), 4.7)
    scale = 196 / top; deep, mid = ("#063F4A", "#0E6B78") if wind else ("#04233B", "#0B4E74"); uid = f"{kind}-{lang}-{int(small)}"
    land = "".join("M" + "L".join(f"{n(CX + (x - LON) * DEG)} {n(CY - (y - LAT) * DEG)}" for x, y in r) + "Z" for r in D["cote"])
    out = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 {-64 if not small else -58} 360 {500 if not small else 516}" role="img" aria-label="{t["wa" if wind else "sa"]}">',
           f'<defs><clipPath id="h-{uid}"><circle cx="{HX}" cy="{HY}" r="{R}"/></clipPath><radialGradient id="d-{uid}" cx=".34" cy=".7" r=".85"><stop offset="0" stop-color="{mid}"/><stop offset="1" stop-color="{deep}"/></radialGradient></defs>',
           f'<g clip-path="url(#h-{uid})"><rect width="360" height="360" fill="url(#d-{uid})"/>']
    icon = ("M0 9h20a5 5 0 1 0-5-5M0 16h29a5.5 5.5 0 1 1-5.5 5.500M0 23h13a4 4 0 1 1-4 4" if wind else "M0 14q5-8 10 0t10 0 10 0M0 23q5-8 10 0t10 0 10 0")
    head = (f'<path transform="translate(14 -58)" d="{icon}" fill="none" stroke="{"#E8641F" if wind else "#0E7FA8"}" stroke-width="3.400" stroke-linecap="round"/>'
            f'<text x="56" y="-37" font-size="25" font-weight="800" fill="#07607F">{t["wt" if wind else "st"]}</text><text x="56" y="-18" font-size="13.500" fill="#3A5A66">{t["from_w" if wind else "from_s"]}</text>')
    if small:
        head = f'<path transform="translate(14 -50) scale(1.25)" d="{icon}" fill="none" stroke="{"#E8641F" if wind else "#0E7FA8"}" stroke-width="3.600" stroke-linecap="round"/><text x="68" y="-15" font-size="44" font-weight="800" fill="#07607F">{t["wt" if wind else "st"]}</text>'
    if wind:   # filets d'air, du sud-ouest vers la terre
        out.append('<g class="air" fill="none" stroke="#BFEDE6" stroke-width="1.6" stroke-linecap="round">')
        for i in range(21):
            s = (i - 12) * 23; a0 = -250 + (i * 67) % 120; ln = 90 + (i * 41) % 90
            p = lambda u, v: (CX + u * .719 - v * .695, CY - u * .695 - v * .719)     # u : dans le sens du vent (vers 46°)
            b = [p(a0, s), p(a0 + ln * .35, s - 7), p(a0 + ln * .65, s + 7), p(a0 + ln, s)]
            out.append(f'<path opacity="{.22 + (i % 3) * .1:.2f}" d="M{n(b[0][0])} {n(b[0][1])}C{" ".join(f"{n(x)} {n(y)}" for x, y in b[1:])}"/>')
        out.append("</g>")
    else:      # crêtes de houle venues du large
        ox, oy = polar(217, 560)
        out.append('<g class="crest" fill="none" stroke="#CFF1F7">')
        out += [f'<circle cx="{n(ox)}" cy="{n(oy)}" r="{r}" stroke-width="{1.2 + (i % 3) * .7:.1f}" opacity="{.16 + (i % 3) * .07:.2f}"/>' for i, r in enumerate(range(396, 740, 17))]
        out.append("</g>")
    out.append(f'<path d="{land}" fill="none" stroke="#FFFFFF" stroke-opacity=".22" stroke-width="9" stroke-linejoin="round"/><clipPath id="l-{uid}"><path d="{land}"/></clipPath><path d="{land}" fill="#2E5A3C"/><image href="climat/terre.webp" x="{HX - R}" y="{HY - R}" width="{2 * R}" height="{2 * R}" preserveAspectRatio="none" clip-path="url(#l-{uid})"/><path d="{land}" fill="none" stroke="#F3E2AE" stroke-width="2.4" stroke-linejoin="round"/>')
    if not small:
        out.append(f'<text x="262" y="222" fill="#fff" stroke="#14301F" stroke-width="3" paint-order="stroke" font-size="13" font-weight="650">{t["land"]}</text><text x="{n(CX + (8.69 - LON) * DEG)}" y="{n(CY - (3.5 - LAT) * DEG + 4)}" text-anchor="middle" fill="#fff" stroke="#14301F" stroke-width="3" paint-order="stroke" font-size="12" font-weight="650">{t["bioko"]}</text>')
    for p in rings:
        out.append(f'<circle cx="{CX}" cy="{CY}" r="{n(p * scale)}" fill="none" stroke="#fff" stroke-opacity=".34" stroke-width="1" stroke-dasharray="2 4"/>')
    for deg, row in sorted(rows, key=lambda x: sum(x[1])):
        a = 0; total = sum(row); last = max((i for i, v in enumerate(row) if v * scale > .4), default=0)
        for i, v in enumerate(row):
            if v * scale <= .15:
                a += v; continue
            lo, hi = a * scale, (a + v) * scale
            out.append(f'<path d="{petal(deg, half, lo, hi, i == last)}" fill="{colors[i]}" stroke="{deep}" stroke-width=".9"><title>{n(total)} %</title></path>'); a += v
    for p in (rings if not small else (20, 40)):
        x, y = polar(172 if small else 184, p * scale)
        out.append(f'<text x="{n(x)}" y="{n(y + (9 if small else 4))}" text-anchor="middle" font-size="{25 if small else 11}" font-weight="650" fill="#fff" stroke="{deep}" stroke-width="{6 if small else 3}" paint-order="stroke">{p} %</text>')
    kx, ky = CX + (9.91 - LON) * DEG, CY - (2.94 - LAT) * DEG
    out.append(f'<circle cx="{n(kx)}" cy="{n(ky)}" r="{9 if small else 5}" fill="#E0321F" stroke="#fff" stroke-width="{4 if small else 2.2}"/><text x="{n(kx if small else kx + 11)}" y="{n(ky + (-20 if small else 5))}" text-anchor="{"middle" if small else "start"}" stroke="#14301F" stroke-width="{6 if small else 3.5}" paint-order="stroke" font-size="{30 if small else 15}" font-weight="760" fill="#fff">Kribi</text></g>')
    # cadre de hublot et rose du compas
    out.append(f'<circle cx="{HX}" cy="{HY}" r="{R}" fill="none" stroke="#11303C" stroke-width="5"/><circle cx="{HX}" cy="{HY}" r="{R + 7}" fill="none" stroke="#C69A3B" stroke-width="5"/>')
    for a in range(0, 360, 10):
        (x1, y1), (x2, y2) = polar(a, R + 5, HX, HY), polar(a, R + 9.5, HX, HY); out.append(f'<path d="M{n(x1)} {n(y1)}L{n(x2)} {n(y2)}" stroke="#4E3A0E" stroke-width="{2 if a % 90 == 0 else 1}"/>')
    for a, name in zip((0, 90, 180, 270), t["dirs"]):
        x, y = polar(a, R - (22 if small else 14), HX, HY); out.append(f'<text x="{n(x)}" y="{n(y + (10 if small else 5.5))}" text-anchor="middle" font-size="{30 if small else 16}" font-weight="800" fill="#FFD65A" stroke="{deep}" stroke-width="3.5" paint-order="stroke">{name}</text>')
    edges = [round(v * 3.6) for v in D["vent"]["classes_m_s"]] if wind else D["vagues"]["classes_m"]
    say = lambda v: str(v).replace(".", t["dec"])
    labels = [f'&lt; {say(edges[1])}'] + [f"{say(a)} – {say(b)}" for a, b in zip(edges[1:], edges[2:])] + [f'&gt; {say(edges[-1])}']
    if small:                                        # une échelle : les limites des classes, entre les couleurs
        step = 332 / len(colors)
        out.append(f'<text x="14" y="396" font-size="25" font-weight="700" fill="#11303C">{t["wind" if wind else "wave"].replace("Vitesse du vent", "Vitesse").replace("Hauteur des vagues", "Hauteur").replace("Wind speed", "Speed").replace("Wave height", "Height")}</text>')
        out += [f'<rect x="{n(14 + i * step)}" y="408" width="{n(step - 2)}" height="18" fill="{c}" stroke="#11303C" stroke-width="1.2"/>' for i, c in enumerate(colors)]
        out += [f'<text x="{n(13 + (i + 1) * step)}" y="452" text-anchor="middle" font-size="25" font-weight="600" fill="#11303C">{say(v)}</text>' for i, v in enumerate(edges[1:])]
        return "".join(out) + head + "</svg>"
    step = 332 / len(labels)
    for i, (c, l) in enumerate(zip(colors, labels)):
        x = 14 + i * step
        out.append(f'<rect x="{n(x)}" y="397" width="{n(step - 2)}" height="12" fill="{c}" stroke="#11303C" stroke-width=".8"/><text x="{n(x + step / 2 - 1)}" y="427" text-anchor="middle" font-size="12.5" font-weight="600" fill="#11303C">{l}</text>')
    out.append(f'<text x="14" y="389" font-size="13.5" font-weight="700" fill="#11303C">{t["wind" if wind else "wave"]}</text>')
    return "".join(out) + head + "</svg>"


def ombro(lang, W):
    t = T[lang]; H = 500; L, Rt, top, base = 38, W - 16, 176, 432; rain, temp = D["pluie"], D["temperature"]
    Y = lambda mm: base - mm * (base - top) / 420; Z = lambda c: 142 - (c - 24) * 24; cw = (Rt - L) / 12; slot = 50 * (base - top) / 420; uid = f"{lang}-{W}"
    wide = W > 500; dw = min(cw * .84, 23)
    out = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -46 {W} {H + 46}" role="img" aria-label="{t["oa"]}"><defs><linearGradient id="s-{uid}" x2="0" y2="1"><stop offset="0" stop-color="#8FCDE6"/><stop offset=".55" stop-color="#D5EEF3"/><stop offset="1" stop-color="#F4F7E6"/></linearGradient></defs>',
           f'<rect width="{W}" height="{H}" rx="6" fill="url(#s-{uid})"/>']
    for m in range(12):                              # mois secs : la pluie passe sous la courbe 2T
        if rain[m] < 2 * temp[m]:
            out.append(f'<rect x="{n(L + m * cw)}" y="36" width="{n(cw)}" height="{base - 36}" fill="#F3CF7A" opacity=".75"/>')
    for p in (100, 200, 300, 400):
        out.append(f'<path d="M{L} {n(Y(p))}H{Rt}" stroke="#11303C" stroke-opacity=".18" stroke-dasharray="2 4"/><text x="{L - 6}" y="{n(Y(p) + 4)}" text-anchor="end" font-size="11.5" fill="#11303C">{p}</text>')
    for c in (24, 25, 26, 27, 28):                   # la température a sa propre échelle, au-dessus de la pluie
        out.append(f'<path d="M{L} {n(Z(c))}H{Rt}" stroke="#A83A0C" stroke-opacity=".22"/><text x="{L - 6}" y="{n(Z(c) + 4)}" text-anchor="end" font-size="11.5" font-weight="650" fill="#A83A0C">{c}°</text>')
    drop = lambda x, y, w, h: f"M{n(x)} {n(y)}C{n(x + w * .16)} {n(y + h * .3)} {n(x + w / 2)} {n(y + h * .42)} {n(x + w / 2)} {n(y + h * .67)}A{n(w / 2)} {n(h * .33)} 0 0 1 {n(x - w / 2)} {n(y + h * .67)}C{n(x - w / 2)} {n(y + h * .42)} {n(x - w * .16)} {n(y + h * .3)} {n(x)} {n(y)}Z"
    for m in range(12):
        x = L + (m + .5) * cw; full = int(rain[m] // 50); rest = rain[m] / 50 - full
        d = "".join(drop(x, base - (k + 1) * slot + .6, dw, slot - 1.2) for k in range(full))
        out.append(f'<g><title>{n(rain[m])} mm, {n(temp[m])} °C</title><path d="{d}" fill="#1F63C9"/>')
        if rest > .04:                               # dernière goutte : remplie à hauteur de la valeur
            y = base - (full + 1) * slot; g = f"{uid}-{m}"
            out.append(f'<clipPath id="c-{g}"><rect x="{n(x - cw / 2)}" y="{n(y + slot * (1 - rest))}" width="{n(cw)}" height="{n(slot * rest)}"/></clipPath><path d="{drop(x, y + .6, dw, slot - 1.2)}" fill="#1F63C9" clip-path="url(#c-{g})"/><path d="{drop(x, y + .6, dw, slot - 1.2)}" fill="none" stroke="#1F63C9" stroke-opacity=".45"/>')
        out.append("</g>")
        if wide or m in (0, 4, 6, 8, 11):
            out.append(f'<text x="{n(x)}" y="{n(base - math.ceil(rain[m] / 50) * slot - 5)}" text-anchor="middle" font-size="12.5" font-weight="760" fill="#123F8C">{round(rain[m])}</text>')
    pts = [(L + (m + .5) * cw, Z(temp[m])) for m in range(12)]; line = "M" + "L".join(f"{n(x)} {n(y)}" for x, y in pts)
    out.append(f'<path d="{line}" fill="none" stroke="#FFF6DC" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><path d="{line}" fill="none" stroke="#E0521A" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>')
    for x, y in pts:                                 # un petit soleil par mois
        rays = "".join(f"M{n(x + 6.6 * math.cos(a))} {n(y + 6.6 * math.sin(a))}L{n(x + 9 * math.cos(a))} {n(y + 9 * math.sin(a))}" for a in (i * math.pi / 4 for i in range(8)))
        out.append(f'<circle cx="{n(x)}" cy="{n(y)}" r="9.8" fill="#FFF6DC"/><path d="{rays}" stroke="#E0521A" stroke-width="1.7" stroke-linecap="round"/><circle cx="{n(x)}" cy="{n(y)}" r="4.6" fill="#FFC52E" stroke="#E0521A" stroke-width="1.5"/>')
    for m, (x, y) in enumerate(pts):
        if wide or m in (1, 7):
            out.append(f'<text x="{n(x)}" y="{n(y + (24 if m in (6, 7, 8) else -14))}" text-anchor="middle" font-size="12.5" font-weight="760" fill="#A83A0C">{f"{temp[m]:.1f}".replace(".", t["dec"])}°</text>')
    wave = lambda y, a, l, s: f"M0 {y}" + "".join(f"Q{n(i * l + l / 2)} {n(y + (a if (i + s) % 2 else -a))} {n((i + 1) * l)} {y}" for i in range(int(W / l) + 1)) + f"V{H}H0Z"
    out.append(f'<clipPath id="b-{uid}"><rect width="{W}" height="{H}" rx="6"/></clipPath><g clip-path="url(#b-{uid})"><path d="{wave(base + 5, 5, 30, 0)}" fill="#5FB9D0"/><path d="{wave(base + 11, 5, 37, 1)}" fill="#0E7FA8"/><path d="{wave(base + 42, 4, 45, 0)}" fill="#07506B"/></g>')
    out += [f'<text x="{n(L + (m + .5) * cw)}" y="{base + 34}" text-anchor="middle" font-size="14" font-weight="760" fill="#fff">{t["months"][m]}</text>' for m in range(12)]
    out.append(f'<text x="10" y="{top - 12}" font-size="13" font-weight="700" fill="#123F8C">{t["rain"]}</text><text x="10" y="24" font-size="13" font-weight="700" fill="#A83A0C">{t["temp"]}</text>')
    out.append(f'<path d="{drop(20, H - 20, 9, 13)}" fill="#fff"/><text x="31" y="{H - 9}" font-size="12.5" font-weight="600" fill="#fff">{t["drop"]}</text><rect x="{W - 158}" y="{H - 20}" width="13" height="13" fill="#F3CF7A"/><text x="{W - 140}" y="{H - 9}" font-size="12.5" font-weight="600" fill="#fff">{t["dry"]}</text>')
    out.append(f'<path d="{drop(22, -42, 21, 32)}" fill="#1F63C9"/><text x="46" y="-17" font-size="{27 if wide else 22}" font-weight="800" fill="#07607F">{t["ot"]}</text>')
    return "".join(out) + "</svg>"


out = ROOT / "web/climat"; out.mkdir(exist_ok=True)
for lang in T:
    (out / f"vent-{lang}.svg").write_text(rose("vent", lang), encoding="utf-8")
    (out / f"houle-{lang}.svg").write_text(rose("houle", lang), encoding="utf-8")
    (out / f"vent-mini-{lang}.svg").write_text(rose("vent", lang, True), encoding="utf-8")
    (out / f"houle-mini-{lang}.svg").write_text(rose("houle", lang, True), encoding="utf-8")
    (out / f"pluie-{lang}.svg").write_text(ombro(lang, 360), encoding="utf-8")
    (out / f"pluie-large-{lang}.svg").write_text(ombro(lang, 760), encoding="utf-8")
