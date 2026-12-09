"""Gemeinsame Hilfsfunktionen der Pipeline: Pfade, gedrosselter HTTP-Abruf mit Cache."""
from __future__ import annotations

import csv
import json
import time
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PIPE = ROOT / "pipeline"
RAW = PIPE / "raw"
CACHE = RAW / "cache"
OUT = ROOT / "public" / "data"
MAPPING = PIPE / "mapping" / "zutaten.csv"
KURATIERT = PIPE / "kuratiert"

USER_AGENT = "food-pairing-research-pipeline/1.0 (non-commercial, cached, rate-limited)"
_last_request: dict[str, float] = {}


def http_get(url: str, min_interval: float = 1.0, retries: int = 4) -> bytes:
    """GET mit Mindestabstand je Host und exponentiellem Backoff."""
    host = url.split("/")[2]
    for attempt in range(retries):
        wait = _last_request.get(host, 0) + min_interval - time.time()
        if wait > 0:
            time.sleep(wait)
        _last_request[host] = time.time()
        try:
            req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
            with urllib.request.urlopen(req, timeout=60) as r:
                return r.read()
        except Exception as exc:  # noqa: BLE001 – wir loggen und versuchen erneut
            if attempt == retries - 1:
                raise
            delay = 2 ** (attempt + 1)
            print(f"  ! {exc} – neuer Versuch in {delay}s")
            time.sleep(delay)
    raise RuntimeError("unreachable")


def cached_json(name: str, url: str, min_interval: float = 1.0, decode_twice: bool = False):
    """Lädt JSON aus dem Cache oder per HTTP und speichert es im Cache."""
    path = CACHE / name
    if path.exists():
        return json.loads(path.read_text(encoding="utf-8"))
    path.parent.mkdir(parents=True, exist_ok=True)
    data = json.loads(http_get(url, min_interval))
    if decode_twice and isinstance(data, str):
        data = json.loads(data)
    path.write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")
    return data


def load_mapping() -> list[dict]:
    with MAPPING.open(encoding="utf-8") as f:
        rows = list(csv.DictReader(f))
    for r in rows:
        r["synonyme"] = [s.strip() for s in r["synonyme"].split("|") if s.strip()]
        r["ahn"] = [s.strip() for s in r["ahn"].split("|") if s.strip()]
        r["flavordb_id"] = int(r["flavordb_id"]) if r["flavordb_id"].strip() else None  # leer: kein FlavorDB-Eintrag
    return rows
