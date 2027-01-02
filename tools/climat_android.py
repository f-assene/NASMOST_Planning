"""
Tire de web/climat.js les images du climat de l'application Android : un fond par ville (sans mot traduit) et, par langue,
un calque de texte commun à toutes les villes. Écrit aussi les textes de chaque ville.

Usage : python tools/climat_android.py <dossier assets/climat de l'application>     (Playwright et ImageMagick nécessaires)
"""
import json
import subprocess
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
OUT = Path(sys.argv[1]); OUT.mkdir(parents=True, exist_ok=True)
PAGE = ROOT / "web/_climat.html"
PAGE.write_text('<meta charset="utf-8"><link rel="stylesheet" href="style.css"><script src="climat.js"></script><style>html,body{margin:0;background:none!important;font-family:Archivo}svg{display:block}</style><div id="x"></div>', encoding="utf-8")


def main():
    data = [json.loads(p.read_text(encoding="utf-8")) for p in sorted((ROOT / "web/climat").glob("*.json"))]
    with sync_playwright() as pw:
        browser = pw.chromium.launch()

        def shot(js, arg, width, scale, name, quality):
            page = browser.new_page(viewport={"width": width, "height": 640}, device_scale_factor=scale)
            page.goto(PAGE.as_uri())
            page.evaluate(f"(a) => {{ document.getElementById('x').innerHTML = ({js})(...a); document.querySelector('svg').style.width = '{width}px'; return document.fonts.load('700 20px Archivo').then(() => Promise.all([...document.querySelectorAll('image')].map((i) => {{ const m = new Image(); m.src = i.getAttribute('href'); return m.decode(); }}))); }}", arg)
            page.wait_for_timeout(120)
            png = OUT / "_.png"
            page.locator("svg").screenshot(path=png, omit_background=True); page.close()
            subprocess.run(["convert", png, "-quality", str(quality), "-define", "webp:alpha-quality=80", "-define", "webp:method=6", OUT / name], check=True); png.unlink()

        units = set()
        for d in data:
            city = d["ville"]
            for kind in ("vent", "houle"):
                shot("(k, d) => NasmostClimat.rose(k, d, 'fr', true, 'fond')", [kind, d], 200, 2.5, f"{city}-{kind}.webp", 78)
            shot("(d) => NasmostClimat.rain(d, 'fr', 360, 'fond')", [d], 360, 2.5, f"{city}-pluie.webp", 80)
            page = browser.new_page(); page.goto(PAGE.as_uri()); unit = page.evaluate("(r) => NasmostClimat.dropOf(r)", d["pluie"]); page.close()
            units.add(unit)
            (OUT / f"{city}.json").write_text(json.dumps({"goutte": unit, "fr": d["fr"], "en": d["en"]}, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        for lang in ("fr", "en"):
            for kind in ("vent", "houle"):
                shot("(k, d, l) => NasmostClimat.rose(k, d, l, true, 'texte')", [kind, data[0], lang], 200, 2.5, f"texte-{kind}-{lang}.webp", 90)
            for unit in sorted(units):
                shot("(d, l) => NasmostClimat.rain(d, l, 360, 'texte')", [{**data[0], "pluie": [8 * unit] * 12}, lang], 360, 2.5, f"texte-pluie-{unit}-{lang}.webp", 90)
        browser.close()
    PAGE.unlink()
    print(len(data), "villes,", sum(p.stat().st_size for p in OUT.iterdir()) // 1024, "Ko")


main()
