"""
Vent et température d'ERA5 (2016-2025) pour les villes côtières, depuis la copie publique ARCO d'Earthmover (AWS, sans
clé ni quota, CC BY 4.0) : https://registry.opendata.aws/earthmover-era5/

Usage : python tools/climat_era5.py <dossier des données brutes>   (lit villes.json, écrit temp_<ville>.json et vent_<ville>.json)
Paquets : icechunk, xarray, zarr, pcodec, numpy, pandas.

Température : moyenne par jour (heure de Lagos) de la maille terrestre la plus proche (au moins 50 % de terre, à 26 km au
plus) ; sinon (Malabo, São Tomé) la maille la plus terrestre à moins de 15 km. Elle est ramenée à 10 m d'altitude, à
6,5 °C par km, car les mailles de Limbé et d'Idenau sont à près de 270 m, sur le mont Cameroun.
Vent : chaque heure (UTC), à 10 m, maille marine (10 % de terre au plus) la plus proche du point de mer.
"""
import json
import sys
import urllib.request
from math import asin, cos, radians, sin, sqrt
from pathlib import Path

import icechunk
import numcodecs
import numpy as np
import pandas as pd
import xarray as xr

RAW = Path(sys.argv[1])
FIXE = "https://storage.googleapis.com/gcp-public-data-arco-era5/ar/full_37-1h-0p25deg-chunk-1.zarr-v3/"   # masque et relief d'ERA5


def fixe(nom):
    meta = json.loads(urllib.request.urlopen(f"{FIXE}{nom}/.zarray").read())
    bloc = urllib.request.urlopen(f"{FIXE}{nom}/1000000.0.0").read()
    return np.frombuffer(numcodecs.get_codec(meta["compressor"]).decode(bloc), dtype=meta["dtype"]).reshape(721, 1440)


def km(a, b, c, d):
    a, b, c, d = map(radians, (a, b, c, d))
    return 12742 * asin(sqrt(sin((c - a) / 2) ** 2 + cos(a) * cos(c) * sin((d - b) / 2) ** 2))


terre, relief = fixe("land_sea_mask"), fixe("geopotential_at_surface") / 9.80665


def mailles(la, lo):
    """(distance en km, latitude, longitude, part de terre, altitude) des mailles voisines, de la plus proche à la plus loin."""
    i0, j0 = round((90 - la) * 4), round((lo % 360) * 4)
    return sorted((km(la, lo, 90 - i / 4, j / 4), 90 - i / 4, (j / 4 + 180) % 360 - 180, float(terre[i, j % 1440]), float(relief[i, j % 1440]))
                  for i in range(i0 - 3, i0 + 4) for j in range(j0 - 3, j0 + 4))


depot = icechunk.Repository.open(icechunk.s3_storage(bucket="earthmover-icechunk-era5", prefix="icechunkV2", region="us-east-1", anonymous=True))
session = depot.readonly_session("main")
era5 = xr.open_zarr(session.store, group="single/temporal", consolidated=False, chunks=None)
SOURCE = f"ERA5 (Copernicus C3S), copie publique ARCO Icechunk d'Earthmover, version {session.snapshot_id}"


def serie(nom, la, lo, debut, fin):
    x = era5[nom].sel(valid_time=slice(debut, fin)).sel(latitude=la, longitude=lo % 360).values.astype(float)
    assert len(x) == 87672 and np.isfinite(x).all(), (nom, la, lo)
    return x


jours = [str(x)[:10] for x in pd.date_range("2016-01-01", "2025-12-31")]
heures = [x.strftime("%Y-%m-%dT%H:%M") for x in pd.date_range("2016-01-01", "2025-12-31T23:00", freq="h")]
for ville, (a, b, sa, so) in json.loads((RAW / "villes.json").read_text()).items():
    pres = mailles(a, b)
    _, la, lo, part, z = next((m for m in pres if m[3] >= .5 and m[0] <= 26), None) or max((m for m in pres if m[0] <= 15), key=lambda m: m[3])
    t = serie("t2m", la, lo, "2015-12-31T23:00", "2025-12-31T22:00").reshape(-1, 24).mean(1) - 273.15 + .0065 * (z - 10)
    (RAW / f"temp_{ville}.json").write_text(json.dumps({"source": SOURCE, "latitude": la, "longitude": lo, "terre": round(part, 2), "altitude_maille": round(z), "altitude_ramenee": 10,
                                                       "daily": {"time": jours, "temperature_2m_mean": [round(x, 2) for x in t.tolist()]}}))
    _, la, lo, part, _ = next(m for m in mailles(sa, so) if m[3] <= .1)
    u, v = (serie(n, la, lo, "2016-01-01T00:00", "2025-12-31T23:00") for n in ("u10", "v10"))
    (RAW / f"vent_{ville}.json").write_text(json.dumps({"source": SOURCE, "latitude": la, "longitude": lo, "terre": round(part, 2),
                                                       "hourly": {"time": heures, "wind_speed_10m": [round(x, 2) for x in np.hypot(u, v).tolist()],
                                                                  "wind_direction_10m": [round(x, 1) % 360 for x in ((270 - np.degrees(np.arctan2(v, u))) % 360).tolist()]}}))
    print(ville, round(t.mean(), 2), round(np.hypot(u, v).mean() * 3.6, 1))
