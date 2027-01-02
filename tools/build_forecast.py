"""
Prépare la météo et la mer à Kribi pour la page d'accueil du site et de l'application Android :
marée (pleines et basses mers), vagues, vent, pluie, température, soleil et lune, heure par heure,
pour aujourd'hui et les jours suivants. Une seule mise à jour par jour, à 4 h (heure de Kribi) : les
autres passages de l'action reprennent le fichier déjà en ligne.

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
ONLINE = "https://nasmost-planning.pages.dev/feeds/previsions.json"
HOUR, DAYS = 4, 7                                   # 7 jours : cinq prévisions restent après minuit
SEA = "latitude=2.94&longitude=9.85"                # au large de Kribi
LAND = "latitude=2.94&longitude=9.91"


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


def build(now):
    first = now.date()
    sea = get(f"https://marine-api.open-meteo.com/v1/marine?{SEA}&hourly=sea_level_height_msl,wave_height,wave_period,wave_direction,"
              f"sea_surface_temperature&timezone=Africa%2FDouala&past_days=1&forecast_days={DAYS + 1}&cell_selection=sea")["hourly"]
    sky = get(f"https://api.open-meteo.com/v1/forecast?{LAND}&hourly=temperature_2m,precipitation,precipitation_probability,weather_code,"
              f"wind_speed_10m,wind_gusts_10m,wind_direction_10m&daily=sunrise,sunset,temperature_2m_max,temperature_2m_min,precipitation_sum"
              f"&timezone=Africa%2FDouala&past_days=1&forecast_days={DAYS + 1}")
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
    return {"generated": now.isoformat(timespec="minutes"), "lieu": "Kribi", "source": "Open-Meteo", "jours": days}


def main(out, force=False):
    out.mkdir(parents=True, exist_ok=True)
    now = dt.datetime.now(KRIBI)
    online = None
    try:
        online = get(ONLINE)
        if not isinstance(online.get("jours"), list):
            online = None
    except Exception as error:
        print(f"prévisions en ligne illisibles : {error}")
    fresh = online and dt.datetime.fromisoformat(online["generated"]) >= last_update(now)
    if fresh and not force:
        data = online
        print("prévisions du jour déjà prêtes :", online["generated"])
    else:
        try:
            data = build(now)
            print("prévisions préparées :", data["generated"], len(data["jours"]), "jours")
        except Exception as error:
            print(f"::warning::météo et mer à Kribi : {error}")
            data = online                           # à défaut, celles de la veille
    if data:
        (out / "previsions.json").write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    return 0


if __name__ == "__main__":
    sys.exit(main(Path(sys.argv[1]), "--force" in sys.argv))
