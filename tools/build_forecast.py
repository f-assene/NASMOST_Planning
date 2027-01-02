"""
Prépare la météo et la mer à Kribi et dans 26 autres villes côtières pour la page d'accueil du site et de l'application Android :
marée (pleines et basses mers), vagues, vent, pluie, température, soleil et lune, heure par heure,
pour aujourd'hui et les jours suivants. Une seule mise à jour par jour, à 4 h (heure de Kribi) : les
autres passages de l'action reprennent les fichiers déjà en ligne. Kribi : previsions.json (lu aussi par les
versions 1.4 de l'application) ; les autres villes : mer/<ville>.json.

Usage : python tools/build_forecast.py <dossier_de_sortie> [--force]
Données : Open-Meteo (CC BY 4.0), modèles. Ne pas utiliser pour naviguer.
"""
import datetime as dt
import json
import math
import sys
import time
import urllib.request
from pathlib import Path

KRIBI = dt.timezone(dt.timedelta(hours=1))          # pas d'heure d'été au Cameroun
ONLINE = "https://nasmost-planning.pages.dev/feeds/"
HOUR, DAYS = 4, 7                                   # 7 jours : cinq prévisions restent après minuit
ZONES = {0: "Africa/Abidjan", 1: "Africa/Lagos", 2: "Africa/Johannesburg"}   # aucune de ces villes n'a d'heure d'été
# ville : nom, latitude et longitude (météo), puis celles du point de mer, décalage horaire
CITIES = {
    "kribi": ("Kribi", 2.94, 9.91, 2.94, 9.85, 1),
    "douala": ("Douala", 4.05, 9.7, 3.75, 9.45, 1),
    "limbe": ("Limbé", 4.01, 9.21, 3.92, 9.18, 1),
    "idenau": ("Idenau", 4.22, 8.98, 4.15, 8.9, 1),
    "campo": ("Campo", 2.37, 9.82, 2.35, 9.75, 1),
    "le-cap": ("Le Cap", -33.92, 18.42, -33.88, 18.33, 2),
    "luanda": ("Luanda", -8.81, 13.23, -8.75, 13.12, 1),
    "soyo": ("Soyo", -6.13, 12.37, -6.05, 12.2, 1),
    "benguela": ("Benguela", -12.58, 13.4, -12.55, 13.32, 1),
    "pointe-noire": ("Pointe-Noire", -4.79, 11.85, -4.8, 11.72, 1),
    "abidjan": ("Abidjan", 5.32, -4.02, 5.18, -4.02, 0),
    "san-pedro": ("San Pedro", 4.75, -6.64, 4.67, -6.62, 0),
    "libreville": ("Libreville", 0.39, 9.45, 0.4, 9.3, 1),
    "accra": ("Accra", 5.55, -0.2, 5.45, -0.2, 0),
    "takoradi": ("Takoradi", 4.89, -1.75, 4.82, -1.7, 0),
    "conakry": ("Conakry", 9.51, -13.71, 9.45, -13.85, 0),
    "bissau": ("Bissau", 11.86, -15.6, 11.65, -16.05, 0),
    "bata": ("Bata", 1.86, 9.77, 1.86, 9.68, 1),
    "malabo": ("Malabo", 3.75, 8.78, 3.83, 8.78, 1),
    "monrovia": ("Monrovia", 6.3, -10.8, 6.28, -10.9, 0),
    "luderitz": ("Lüderitz", -26.65, 15.16, -26.62, 15.05, 2),
    "lagos": ("Lagos", 6.43, 3.42, 6.33, 3.4, 1),
    "port-harcourt": ("Port Harcourt", 4.82, 7.05, 4.25, 7.1, 1),
    "sao-tome": ("São Tomé", 0.34, 6.73, 0.38, 6.8, 0),
    "dakar": ("Dakar", 14.69, -17.44, 14.62, -17.45, 0),
    "freetown": ("Freetown", 8.48, -13.23, 8.5, -13.38, 0),
    "lome": ("Lomé", 6.13, 1.22, 6.05, 1.25, 0),
}


def get(url):
    request = urllib.request.Request(url, headers={"User-Agent": "NASMOSTPlanning-web/1.0"})
    for wait in (15, 30, 60, 0):                    # la source limite parfois les appels : on réessaie
        try:
            with urllib.request.urlopen(request, timeout=40) as response:
                return json.loads(response.read())
        except Exception:
            if not wait or "open-meteo" not in url:
                raise
            time.sleep(wait)


def last_update(now):
    """Dernier passage de 4 h, heure de Kribi."""
    four = now.replace(hour=HOUR, minute=0, second=0, microsecond=0)
    return four if now >= four else four - dt.timedelta(days=1)


def tides(times, levels):
    """Pleines et basses mers : une parabole sur les trois heures autour de chaque renversement."""
    out = []
    for i in range(1, len(levels) - 1):
        a, b, c = levels[i - 1], levels[i], levels[i + 1]
        if None in (a, b, c) or not ((b > a and b >= c) or (b < a and b <= c)):
            continue
        x = (a - c) / (2 * (a - 2 * b + c))
        when = times[i] + dt.timedelta(minutes=round(60 * x))
        out.append({"t": when, "h": round(b - (a - c) * x / 4, 2), "pm": b > a})
    return out


def moon(when):
    """Fraction du cycle (0 : nouvelle lune, 0,5 : pleine lune) et partie éclairée, à midi (Meeus, termes principaux)."""
    d = (when - dt.datetime(2000, 1, 1, 12, tzinfo=dt.timezone.utc)).total_seconds() / 86400
    r = math.radians
    el, ms, mm, f = (r(297.8502 + 12.19074912 * d), r(357.5291 + .98560028 * d), r(134.9634 + 13.06499295 * d), r(93.2721 + 13.22935024 * d))
    gap = (math.degrees(el) + 6.289 * math.sin(mm) + 1.274 * math.sin(2 * el - mm) + .658 * math.sin(2 * el) + .214 * math.sin(2 * mm)
           - .186 * math.sin(ms) - .114 * math.sin(2 * f) - 1.915 * math.sin(ms) - .02 * math.sin(2 * ms)) % 360
    return gap / 360, (1 - math.cos(r(gap))) / 2


def moon_name(day):
    """0 nouvelle lune, 1 premier croissant, 2 premier quartier, 3 gibbeuse croissante, 4 pleine lune… : la phase
    exacte est donnée le jour où elle a lieu."""
    start = dt.datetime.combine(day, dt.time(), KRIBI)
    a, b = moon(start)[0] * 4, moon(start + dt.timedelta(days=1))[0] * 4
    if b < a:
        return 0
    return 2 * int(b) if int(b) > int(a) else 2 * int(a) + 1


def distance(a, b, c, d):
    """Kilomètres entre deux points proches."""
    return math.hypot((a - c) * 111.2, (b - d) * 111.2 * math.cos(math.radians(a)))


def fetch_all(slugs):
    """Mer et météo de plusieurs villes en deux appels."""
    spots = [CITIES[s] for s in slugs]
    join = lambda k: ",".join(str(v[k]) for v in spots)
    zone = ",".join(ZONES[v[5]] for v in spots).replace("/", "%2F")
    seas = get(f"https://marine-api.open-meteo.com/v1/marine?latitude={join(3)}&longitude={join(4)}&hourly=sea_level_height_msl,wave_height,wave_period,"
               f"wave_direction,sea_surface_temperature&timezone={zone}&past_days=1&forecast_days={DAYS + 1}&cell_selection=sea")
    skies = get(f"https://api.open-meteo.com/v1/forecast?latitude={join(1)}&longitude={join(2)}&hourly=temperature_2m,precipitation,precipitation_probability,"
                f"weather_code,wind_speed_10m,wind_gusts_10m,wind_direction_10m&daily=sunrise,sunset,temperature_2m_max,temperature_2m_min,precipitation_sum"
                f"&timezone={zone}&past_days=1&forecast_days={DAYS + 1}")
    as_list = lambda x: x if isinstance(x, list) else [x]
    return zip(slugs, as_list(seas), as_list(skies))


def build(slug, sea_point, sky, now):
    name, lat, lon, _, _, shift = CITIES[slug]
    sea = sea_point["hourly"]
    first = now.astimezone(dt.timezone(dt.timedelta(hours=shift))).date()
    hours, daily = sky["hourly"], sky["daily"]
    when = [dt.datetime.fromisoformat(t).replace(tzinfo=KRIBI) for t in sea["time"]]
    extremes = tides(when, sea["sea_level_height_msl"])
    land = {t: i for i, t in enumerate(hours["time"])}
    days = []
    for n in range(DAYS):
        day = first + dt.timedelta(days=n)
        key = day.isoformat()
        rows = [i for i, t in enumerate(sea["time"]) if t.startswith(key)]
        rows.append(rows[-1] + 1)                   # minuit du lendemain : les courbes vont au bord
        at = [land[sea["time"][i]] for i in rows]
        pick = lambda name, digits=1: [None if hours[name][i] is None else round(hours[name][i], digits) for i in at]
        wave = lambda name, digits=1: [None if sea[name][i] is None else round(sea[name][i], digits) for i in rows]
        k = daily["time"].index(key)
        _, lit = moon(dt.datetime.combine(day, dt.time(12), KRIBI))
        days.append({
            "jour": key,
            "maree": wave("sea_level_height_msl", 2), "vague": wave("wave_height", 2), "periode": wave("wave_period"), "houle": wave("wave_direction", 0),
            "eau": wave("sea_surface_temperature"),
            "vent": pick("wind_speed_10m", 0), "rafale": pick("wind_gusts_10m", 0), "dir": pick("wind_direction_10m", 0),
            "pluie": pick("precipitation"), "risque": pick("precipitation_probability", 0), "temp": pick("temperature_2m", 0), "ciel": pick("weather_code", 0),
            "pmbm": [{"t": e["t"].strftime("%H:%M"), "h": e["h"], "pm": e["pm"]} for e in extremes if e["t"].date() == day],
            "lever": daily["sunrise"][k][-5:], "coucher": daily["sunset"][k][-5:],
            "max": round(daily["temperature_2m_max"][k]), "min": round(daily["temperature_2m_min"][k]), "total": round(daily["precipitation_sum"][k] or 0, 1),
            "lune": moon_name(day), "eclairee": round(lit * 100),
        })
    return {"generated": now.isoformat(timespec="minutes"), "ville": slug, "lieu": name, "decalage": shift,
            "distance": round(distance(lat, lon, sea_point["latitude"], sea_point["longitude"])), "source": "Open-Meteo", "jours": days}


def main(out, force=False):
    (out / "mer").mkdir(parents=True, exist_ok=True)
    now = dt.datetime.now(KRIBI)
    path = lambda slug: "previsions.json" if slug == "kribi" else f"mer/{slug}.json"
    data = {}
    for slug in CITIES:
        try:
            online = get(ONLINE + path(slug))
            if isinstance(online.get("jours"), list):
                data[slug] = online
        except Exception:
            pass                                    # pas encore en ligne
    wanted = [s for s in CITIES if force or s not in data or dt.datetime.fromisoformat(data[s]["generated"]) < last_update(now)]
    print(f"{len(CITIES) - len(wanted)} ville(s) déjà à jour, {len(wanted)} à préparer")
    for i in range(0, len(wanted), 9):              # par groupes : un échec ne touche pas les autres villes
        try:
            for slug, sea, sky in fetch_all(wanted[i:i + 9]):
                try:
                    data[slug] = build(slug, sea, sky, now)
                except Exception as error:
                    print(f"::warning::mer à {slug} : {error}")     # à défaut, les prévisions de la veille
        except Exception as error:
            print(f"::warning::météo et mer, {', '.join(wanted[i:i + 9])} : {error}")
    for slug, forecast in data.items():
        (out / path(slug)).write_text(json.dumps(forecast, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    return 0


if __name__ == "__main__":
    sys.exit(main(Path(sys.argv[1]), "--force" in sys.argv))
