"""
Calcule le climat des villes côtières (moyennes 2016-2025 ; pluie de Limbé : pluviomètre, 1985-2015 ; pluie d'Idenau : pluviomètre, 1982-2002) et écrit web/climat/<ville>.json : tables des roses, pluie et
température mensuelles, textes français et anglais. Les figures sont dessinées par web/climat.js.

Usage : python tools/climat_villes.py <dossier des données brutes>
Données brutes, une par ville : chirps3_<ville>.json (CHIRPS 3.0 final, cumuls mensuels, carré de 0,15° contenant
la ville ; Limbé et Idenau : pluviomètres, voir PLUVIO ; pour Conakry, presqu'île trop étroite, carré de 0,2° juste à l'est : 13,70 à 13,50°O, 9,53 à 9,73°N),
vent_<ville>.json et temp_<ville>.json (tools/climat_era5.py : ERA5, copie publique ARCO), vagues_<ville>.json (Open-Meteo, ERA5-Ocean, vagues totales).
Cartes : tools/climat_cartes.json (Natural Earth 1:10 m, en pixels autour du point de mer) et web/climat/<ville>.webp
(Esri World Imagery, même emprise). Rien n'est inventé : une ville dont une donnée manque est laissée de côté.
"""
import json
import math
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RAW = Path(sys.argv[1])
CARTES = json.loads((ROOT / "tools/climat_cartes.json").read_text(encoding="utf-8"))
NOMS = {"kribi": "Kribi", "douala": "Douala", "limbe": ("Limbé", "Limbe"), "idenau": "Idenau", "campo": "Campo", "le-cap": ("Le Cap", "Cape Town"), "luanda": "Luanda", "soyo": "Soyo",
        "benguela": "Benguela", "pointe-noire": "Pointe-Noire", "abidjan": "Abidjan", "san-pedro": "San Pedro", "libreville": "Libreville", "accra": "Accra", "takoradi": "Takoradi", "conakry": "Conakry",
        "bissau": "Bissau", "bata": "Bata", "malabo": "Malabo", "monrovia": "Monrovia", "luderitz": "Lüderitz", "lagos": "Lagos", "port-harcourt": "Port Harcourt", "sao-tome": "São Tomé", "dakar": "Dakar",
        "freetown": "Freetown", "lome": "Lomé"}
MOIS = "janvier février mars avril mai juin juillet août septembre octobre novembre décembre".split()
MONTH = "January February March April May June July August September October November December".split()
DIR = ["du nord", "du nord-est", "de l'est", "du sud-est", "du sud", "du sud-ouest", "de l'ouest", "du nord-ouest"]
WAY = ["north", "north-east", "east", "south-east", "south", "south-west", "west", "north-west"]
VENT = [(7, (0, 2, 4, 6)), (10, (0, 3, 5, 8)), (99, (0, 4, 7, 10))]                                  # m/s, choisies d'après la valeur dépassée 10 % du temps
VAGUES = [(.8, (0, .25, .5, .75, 1)), (1.5, (0, .75, 1, 1.25, 1.5)), (2.3, (0, 1, 1.5, 2, 2.5)), (99, (0, 1.5, 2, 3, 4))]


# Au pied du mont Cameroun, le satellite voit beaucoup trop peu de pluie : relevés de pluviomètres de la Cameroon Development
# Corporation à la place de CHIRPS. Valeurs mensuelles publiées (mm), de janvier à décembre, puis période et source.
PLUVIO = {
    "limbe": ((44.05, 92.77, 191.85, 216.46, 304.54, 822.38, 1143.97, 1030.90, 664.80, 331.82, 145.18, 45.33), 1985, 2015,
              "pluviomètre de Bota à Limbé, Cameroon Development Corporation, publié dans Advances in Environmental and Engineering Research (2022, vol. 3, n° 1)",
              "Bota rain gauge in Limbe, Cameroon Development Corporation, published in Advances in Environmental and Engineering Research (2022, vol. 3, no. 1)"),
    "idenau": ((83.1, 94.2, 150.1, 234.2, 366.9, 844.5, 1052.9, 832.3, 891.5, 747.9, 365.6, 63.5), 1982, 2002,
               "pluviomètre de Bibunde, près d'Idenau, Cameroon Development Corporation, publié par Fonge et al. (2011)",
               "Bibunde rain gauge, near Idenau, Cameroon Development Corporation, published by Fonge et al. (2011)"),
}
# Précisions sur la pluie, dites sous la figure (Idenau : Fraser et al. 1998, cité par Kew, Tropical Important Plant Areas).
PLUIE = {"idenau": ("D'une année à l'autre, la pluie varie beaucoup ici : une série plus ancienne donne 8 392 mm par an.", "Rain varies a lot from year to year here: an older series gives 8,392 mm a year."),
         "conakry": ("La pluie est mesurée juste à l'est de la ville, car la presqu'île est trop étroite pour le satellite.", "Rain is taken just east of the city, as the peninsula is too narrow for the satellite grid."),
         "luderitz": ("Dans ce désert où il ne pleut presque pas, cette estimation par satellite est peu sûre.", "In this desert where it hardly rains, this satellite estimate is uncertain.")}


def rose(rows, edges, n):
    table = [[0] * len(edges) for _ in range(n)]
    for s, d in rows:
        table[int(((d + 180 / n) % 360) // (360 / n))][max(k for k, b in enumerate(edges) if s >= b)] += 1
    return [[round(100 * x / len(rows), 2) for x in r] for r in table]


def monthly(times, values):
    return [sum(v for t, v in zip(times, values) if int(t[5:7]) == m) / sum(1 for t in times if int(t[5:7]) == m) for m in range(1, 13)]


def sector(rows):
    """Secteur de 90° (centré sur une des huit directions) le plus fréquent, et sa part du temps."""
    share = [100 * sum(1 for _, d in rows if abs((d - k * 45 + 180) % 360 - 180) <= 45) / len(rows) for k in range(8)]
    k = max(range(8), key=share.__getitem__)
    return k, share[k]


def fr(v, digits=0):
    return f"{v:,.{digits}f}".replace(",", "\u00a0").replace(".", ",") if digits else f"{round(v):,}".replace(",", "\u00a0")


def en(v, digits=0):
    return f"{v:,.{digits}f}" if digits else f"{round(v):,}"


def spans(months, names, join, to):
    """Mois consécutifs regroupés (« novembre à mars »), l'année étant un cycle."""
    if len(months) == 12:
        return None
    runs = []
    for m in months:
        if (m - 1) % 12 not in months:
            k = m
            while (k + 1) % 12 in months:
                k = (k + 1) % 12
            runs.append((m, k))
    words = []
    for a, b in runs:                                                          # deux mois voisins sont cités un par un
        words += [names[a]] if a == b else [names[a], names[b]] if (b - a) % 12 == 1 else [f"{names[a]}{to}{names[b]}"]
    return words[0] if len(words) == 1 else ", ".join(words[:-1]) + join + words[-1]


def rare(p):
    return ("moins de 1", "less than 1") if p < 1 else (fr(p), en(p))


def city(slug):
    load = lambda k: json.loads((RAW / f"{k}_{slug}.json").read_text())
    name = NOMS[slug] if isinstance(NOMS[slug], tuple) else (NOMS[slug],) * 2
    chirps = load("chirps3")["pluie"]
    assert len(chirps) == 120, (slug, "pluie", len(chirps))
    gauge = PLUVIO.get(slug)
    rain = [round(v, 1) for v in gauge[0]] if gauge else [round(sum(chirps[m::12]) / 10, 1) for m in range(12)]
    t, w, a = load("temp"), load("vent"), load("vagues")
    temp = [round(v, 2) for v in monthly(t["daily"]["time"], t["daily"]["temperature_2m_mean"])]
    wh, ah = w["hourly"], a["hourly"]
    assert len(wh["time"]) == len(ah["time"]) == 87672 and len(t["daily"]["time"]) == 3653
    wind = list(zip(wh["wind_speed_10m"], wh["wind_direction_10m"])); wave = list(zip(ah["wave_height"], ah["wave_direction"]))
    assert all(None not in r for r in wind + wave), (slug, "valeurs manquantes")
    p90 = lambda rows: sorted(r[0] for r in rows)[int(.9 * len(rows))]
    we = next(e for top, e in VENT if p90(wind) < top); ae = next(e for top, e in VAGUES if p90(wave) < top)
    wm = monthly(wh["time"], [r[0] for r in wind]); am = monthly(ah["time"], [r[0] for r in wave])
    mw, ma = sum(r[0] for r in wind) / len(wind) * 3.6, sum(r[0] for r in wave) / len(wave)
    (wk, ws), (ak, as_) = sector(wind), sector(wave); iw, ia = wm.index(max(wm)), am.index(max(am))
    over = 100 * sum(1 for s, _ in wave if s >= ae[-1]) / len(wave); ofr, oen = rare(over)
    dry = [m for m in range(12) if rain[m] < 2 * temp[m]]; total = sum(rain); ir, hot, cold = rain.index(max(rain)), temp.index(max(temp)), temp.index(min(temp))
    dfr = ("Aucun mois n'est sec" if not dry else "Tous les mois sont secs" if len(dry) == 12 else f"Le seul mois sec est {MOIS[dry[0]]}" if len(dry) == 1 else f"Mois secs : {spans(dry, MOIS, ' et ', ' à ')}")
    den = ("No month is dry" if not dry else "Every month is dry" if len(dry) == 12 else f"The only dry month is {MONTH[dry[0]]}" if len(dry) == 1 else f"Dry months: {spans(dry, MONTH, ' and ', ' to ')}")
    often = lambda p: ("presque toujours ", "almost always ") if p >= 90 else ("surtout ", "mostly ") if p >= 60 else ("le plus souvent ", "most often ")
    u = "\u00a0"
    pfr = lambda p: "plus de 99" if p >= 99.5 else fr(p)                       # jamais « 100 % » quand ce n'est pas tout à fait vrai
    pen = lambda p: "over 99" if p >= 99.5 else en(p)
    plat = fr(mw) == fr(max(wm) * 3.6)                                         # vent presque égal toute l'année
    de = "du Cap" if slug == "le-cap" else ("d'" if name[0][0] in "AI" else "de ") + name[0]
    km = lambda la, lo: round(math.hypot((la - CARTES[slug]["lat"]) * 111.2, (lo - CARTES[slug]["lon"]) * 111.2 * math.cos(math.radians(la))))
    dw, da = km(w["latitude"], w["longitude"]), km(a["latitude"], a["longitude"])
    of, oe = often(ws), often(as_)
    out = {"ville": slug, "noms": name, "periode": "2016-2025",
           "vent": {"classes": [round(v * 3.6) for v in we], "table": rose(wind, we, 16), "mois": [round(v * 3.6, 1) for v in wm]},
           "vagues": {"classes": list(ae), "table": rose(wave, ae, 36), "mois": [round(v, 2) for v in am]}, "pluie": rain, "temperature": temp,
           "carte": {k: CARTES[slug][k] for k in ("demi", "ville", "cote")},
           "fr": {"titre": f"Le climat {de}", "annees": "Moyennes de dix ans, de 2016 à 2025",
                  "vent": f"<b>Le vent</b> vient {of[0]}{DIR[wk]} : {pfr(ws)}{u}% du temps. Il fait {fr(mw)}{u}km/h en moyenne" + (", presque autant chaque mois." if plat else f" et {fr(max(wm) * 3.6)}{u}km/h en {MOIS[iw]}, son mois le plus fort."),
                  "houle": f"<b>La houle</b> arrive {oe[0]}{DIR[ak]} : {pfr(as_)}{u}% du temps. Les vagues font {fr(ma, 1)}{u}m en moyenne et {fr(max(am), 1)}{u}m en {MOIS[ia]}, le mois le plus agité. Elles dépassent {fr(ae[-1], 1) if ae[-1] % 1 else fr(ae[-1])}{u}m {ofr}{u}% du temps.",
                  "pluie": f"<b>La pluie</b> apporte {fr(total)}{u}mm par an, avec un maximum en {MOIS[ir]} ({fr(rain[ir])}{u}mm). {dfr}. L'air va de {fr(temp[cold])}{u}°C en {MOIS[cold]} à {fr(temp[hot])}{u}°C en {MOIS[hot]}.",
                  "source": f"Vent, vagues et température : réanalyse ERA5 (Copernicus ; vagues via Open-Meteo, vent et température via Earthmover). La température est celle {'de la terre, près de la ville' if t['terre'] >= .5 else 'de la maille de la ville, en partie marine'}, ramenée au niveau de la côte. Le vent est pris en mer à {dw}{u}km de la ville, les vagues à {da}{u}km ; elles comptent la mer du vent et la houle. Pluie : CHIRPS 3.0. Terre : Esri World Imagery (Esri, Vantor, Earthstar Geographics et la communauté SIG). Trait de côte : Natural Earth.",
                  "altVent": f"Rose des vents au large {de} : le vent vient {of[0]}{DIR[wk]}, {pfr(ws)} % du temps.", "altHoule": f"Rose de la houle au large {de} : les vagues viennent {oe[0]}{DIR[ak]}, {pfr(as_)} % du temps.",
                  "altPluie": f"Pluie et température à {name[0]} : {fr(total)} mm par an, maximum en {MOIS[ir]}. {dfr}. Température de {fr(temp[cold])} à {fr(temp[hot])} °C."},
           "en": {"titre": f"The climate of {name[1]}", "annees": "Ten-year averages, 2016 to 2025",
                  "vent": f"<b>The wind</b> comes {of[1]}from the {WAY[wk]}: {pen(ws)}% of the time. It averages {en(mw)}{u}km/h" + (", nearly the same every month." if plat else f", and {en(max(wm) * 3.6)}{u}km/h in {MONTH[iw]}, its strongest month."),
                  "houle": f"<b>The swell</b> arrives {oe[1]}from the {WAY[ak]}: {pen(as_)}% of the time. Waves average {en(ma, 1)}{u}m, and {en(max(am), 1)}{u}m in {MONTH[ia]}, the roughest month. They exceed {ae[-1]:g}{u}m {oen}% of the time.",
                  "pluie": f"<b>Rain</b> brings {en(total)}{u}mm a year, with a peak in {MONTH[ir]} ({en(rain[ir])}{u}mm). {den}. The air goes from {en(temp[cold])}{u}°C in {MONTH[cold]} to {en(temp[hot])}{u}°C in {MONTH[hot]}.",
                  "source": f"Wind, waves and temperature: ERA5 reanalysis (Copernicus; waves via Open-Meteo, wind and temperature via Earthmover). Temperature is that of {'the land near the city' if t['terre'] >= .5 else 'the grid cell of the city, partly sea'}, brought to coast level. Wind is taken at sea {dw}{u}km from the city, waves {da}{u}km; they include wind sea and swell. Rain: CHIRPS 3.0. Land: Esri World Imagery (Esri, Vantor, Earthstar Geographics and the GIS User Community). Coastline: Natural Earth.",
                  "altVent": f"Wind rose off {name[1]}: the wind comes {of[1]}from the {WAY[wk]}, {pen(ws)}% of the time.", "altHoule": f"Swell rose off {name[1]}: waves come {oe[1]}from the {WAY[ak]}, {pen(as_)}% of the time.",
                  "altPluie": f"Rain and temperature in {name[1]}: {en(total)} mm a year, peak in {MONTH[ir]}. {den}. Temperature from {en(temp[cold])} to {en(temp[hot])} °C."}}
    if gauge:
        _, a0, a1, sfr, sen = gauge
        out["periodePluie"] = f"{a0}-{a1}"
        out["fr"]["annees"] += f" ; pluie : pluviomètre, de {a0} à {a1}"
        out["en"]["annees"] += f"; rain: rain gauge, {a0} to {a1}"
        out["fr"]["source"] = out["fr"]["source"].replace("Pluie : CHIRPS 3.0.", f"Pluie : {sfr}.")
        out["en"]["source"] = out["en"]["source"].replace("Rain: CHIRPS 3.0.", f"Rain: {sen}.")
        assert "CHIRPS" not in out["fr"]["source"] + out["en"]["source"]
    if slug == "limbe":
        out["fr"]["vent"] += " Entre le mont Cameroun et l'île de Bioko, ce résultat est approximatif : le modèle a des mailles de 25\u00a0km."
        out["en"]["vent"] += " Between Mount Cameroon and Bioko island, this is approximate: the model has 25\u00a0km cells."
    for lang, note in zip(("fr", "en"), PLUIE.get(slug, ())):
        out[lang]["pluie"] += " " + note
    for r in (out["vent"], out["vagues"]):
        assert abs(sum(map(sum, r["table"])) - 100) < 1, (slug, "somme de la rose")
    (ROOT / f"web/climat/{slug}.json").write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"{slug:14} pluie {total:5.0f} mm, {min(temp):.1f}-{max(temp):.1f} °C, vent {mw:.0f} km/h {WAY[wk]} {ws:.0f} %, vagues {ma:.2f} m {WAY[ak]} {as_:.0f} %, mer à {dw} et {da} km")


if __name__ == "__main__":
    missing = []
    for slug in NOMS:
        lacks = [k for k in ("chirps3", "temp", "vent", "vagues") if not (RAW / f"{k}_{slug}.json").exists()]
        if lacks:
            missing.append(f"{slug} ({', '.join(lacks)})")
        else:
            city(slug)
    print("villes incomplètes :", "; ".join(missing) or "aucune")
