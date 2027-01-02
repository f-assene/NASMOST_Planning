"""
Statistiques de fréquentation de la version web, pour sa page d'administration (#/admin).

Les visites sont comptées par GoatCounter (sans cookies ni données personnelles). Cette commande lit
ses chiffres agrégés avec la clé d'API (secret GitHub GOATCOUNTER_TOKEN, jamais publiée) et écrit
un résumé public : visites par jour, par pays, pages, navigateurs, systèmes, tailles d'écran.

GoatCounter répond parfois par une erreur passagère (404, connexion coupée) : chaque lecture est essayée
plusieurs fois, puis les derniers chiffres déjà en ligne sont gardés (la page affiche leur date).

Usage : GOATCOUNTER_CODE=... GOATCOUNTER_TOKEN=... python tools/build_web_stats.py <dossier_de_sortie>
"""

import datetime as dt
import json
import os
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

LAUNCH = dt.date(2026, 10, 20)
SITES = ("https://nasmost-planning.pages.dev", "https://f-assene.github.io/NASMOST_Planning")
WAITS = (5, 15, 30)  # secondes entre les essais


class Unavailable(Exception):
    """GoatCounter ne répond pas, même après plusieurs essais."""


def api(code, token, path, **params):
    url = f"https://{code}.goatcounter.com/api/v0/{path}?" + urllib.parse.urlencode(params)
    request = urllib.request.Request(url, headers={"Authorization": f"Bearer {token}", "Content-Type": "application/json",
                                                   "User-Agent": "NASMOSTPlanning-web/1.0"})
    for wait in (*WAITS, None):
        try:
            with urllib.request.urlopen(request, timeout=30) as response:
                return json.loads(response.read())
        except urllib.error.HTTPError as error:
            # Message de GoatCounter (jamais la clé) : aide à corriger le code du site ou les droits de la clé.
            detail = error.read().decode("utf-8", "replace")[:300].replace("\n", " ")
            problem = f"GoatCounter {path} : HTTP {error.code} — {detail}"
            if error.code in (401, 403):  # clé refusée : inutile d'insister
                raise Unavailable(problem)
        except (OSError, ValueError) as error:  # connexion coupée, délai dépassé, réponse illisible
            problem = f"GoatCounter {path} : {error}"
        if wait is None:
            raise Unavailable(problem)
        print(problem, f"(nouvel essai dans {wait} s)")
        time.sleep(wait)


def online():
    """Dernières statistiques publiées, les plus récentes des deux adresses ; None s'il n'y en a pas."""
    found = []
    for site in SITES:
        try:
            request = urllib.request.Request(f"{site}/feeds/stats.json?v={int(time.time())}", headers={"User-Agent": "NASMOSTPlanning-web/1.0"})
            with urllib.request.urlopen(request, timeout=30) as response:
                data = json.loads(response.read())
            if data.get("generated") and data.get("last30") and data.get("all"):
                found.append(data)
        except (OSError, ValueError, AttributeError):
            continue
    return max(found, key=lambda d: d["generated"], default=None)


def rows(data):
    """Liste {name, count} quel que soit l'emballage renvoyé par GoatCounter."""
    items = data.get("stats") or data.get("hits") or []
    return [{"id": i.get("id") or i.get("path") or i.get("name"), "name": i.get("name") or i.get("title") or i.get("path") or i.get("id"),
             "count": i.get("count") or i.get("count_unique") or 0} for i in items]


def period(code, token, start, end):
    p = {"start": start.isoformat() + "T00:00:00Z", "end": end.isoformat() + "T23:59:59Z"}
    total = api(code, token, "stats/total", **p)
    days = [{"day": d.get("day"), "count": d.get("daily", 0)} for d in total.get("stats", [])]
    out = {"start": start.isoformat(), "end": end.isoformat(), "total": total.get("total", sum(d["count"] for d in days)), "days": days}
    for name in ("locations", "browsers", "systems", "sizes"):
        out[name] = rows(api(code, token, f"stats/{name}", limit=100, **p))
    # Toutes les pages, pour distinguer les ouvertures de l'application (chemins /app*) du site.
    hits = api(code, token, "stats/hits", limit=100, **p).get("hits") or []
    def path_of(h):
        return str(h.get("path") or h.get("id") or "")
    app = sum((h.get("count") or 0) for h in hits if path_of(h).startswith("/app"))
    site = [h for h in hits if not path_of(h).startswith("/app")]
    out["app"] = app                       # ouvertures de l'application (comptage anonyme)
    out["total"] = max(0, out["total"] - app)  # visites du site web seulement
    out["pages"] = rows({"hits": site})[:20]
    return out


def main(out_dir):
    code, token = os.environ.get("GOATCOUNTER_CODE", ""), os.environ.get("GOATCOUNTER_TOKEN", "")
    if not code or not token:
        print("GOATCOUNTER_CODE / GOATCOUNTER_TOKEN absents : pas de statistiques.")
        return 0
    today = dt.datetime.now(dt.timezone.utc).date()
    try:
        stats = collect(code, token, today)
    except Unavailable as problem:
        print(f"::warning::{problem}")
        stats = online()
        if stats is None:
            raise SystemExit("Aucune statistique déjà en ligne à garder.")
        print(f"Statistiques du {stats['generated']} gardées.")
    out_dir.mkdir(parents=True, exist_ok=True)
    (out_dir / "stats.json").write_text(json.dumps(stats, ensure_ascii=False), encoding="utf-8")
    print(f"statistiques : {stats['all']['total']} visite(s) depuis le lancement, {len(stats['all']['locations'])} pays")
    return 0


def collect(code, token, today):
    return {
        "generated": dt.datetime.now(dt.timezone.utc).isoformat(),
        "last30": period(code, token, today - dt.timedelta(days=29), today),
        "all": period(code, token, min(LAUNCH, today), today),
    }


if __name__ == "__main__":
    sys.exit(main(Path(sys.argv[1]).resolve()))
