"""Hilfswerkzeug: sucht Kandidaten für kuratiert/literatur.csv (wird NICHT automatisch übernommen).

Für ausgewählte Zutaten werden in Europe PMC Abstracts zu Schlüsselaromastoffen gesucht (AEDA, OAV, GC-O).
Sätze, die einen Stoff als geruchsaktiv nennen, werden mit den FlavorDB-Stoffnamen abgeglichen; gemeldet wird nur,
was der Zutat in public/data fehlt. Jede Zeile muss danach von Hand geprüft werden (Zitat, Zutat, Stoff).

Aufruf: python3 pipeline/literatur_kandidaten.py [slug ...]   Ausgabe: pipeline/raw/literatur_kandidaten.json
"""
from __future__ import annotations

import json
import re
import sys
import urllib.parse

from common import CACHE, OUT, RAW, cached_json, load_mapping

ABFRAGE = 'TITLE:"{name}" AND (ABSTRACT:"odorant" OR ABSTRACT:"odor-active" OR ABSTRACT:"odour-active" OR ABSTRACT:"aroma extract dilution" OR ABSTRACT:"odor activity value" OR ABSTRACT:"key aroma")'
URL = "https://www.ebi.ac.uk/europepmc/webservices/rest/search?{}"
SIGNAL = re.compile(r"odou?r[- ]active|odou?rants?|key (aroma|odou?r)|aroma[- ]active|highest (fd|flavor dilution|oav)|odou?r activity value|potent", re.I)
GRIECH = {"α": "alpha", "β": "beta", "γ": "gamma", "δ": "delta"}


def norm(s: str) -> str:
    s = s.lower()
    for g, w in GRIECH.items():
        s = s.replace(g, w)
    s = re.sub(r"\((e|z|r|s|\+|-|±|rs)\)-?|\b(trans|cis)-", "", s)
    return re.sub(r"[^a-z0-9]", "", s)


def main() -> None:
    zutaten = {i["slug"]: i for i in json.loads((OUT / "ingredients.json").read_text(encoding="utf-8"))}
    compounds = json.loads((OUT / "compounds.json").read_text(encoding="utf-8"))
    titel = json.loads((CACHE / "pubchem_titel.json").read_text(encoding="utf-8")) if (CACHE / "pubchem_titel.json").exists() else {}
    # Wörterbuch: normalisierter Name → kanonischer CID (nur Stoffe, die in public/data vorkommen)
    namen: dict[str, int] = {}
    for c in compounds:
        for n in [c["name"], titel.get(str(c["id"]), "")] + [titel.get(str(i), "") for i in c.get("isomere", [])]:
            k = norm(n)
            if len(k) >= 6:
                namen.setdefault(k, c["id"])
    mapping = {r["slug"]: r for r in load_mapping()}
    slugs = sys.argv[1:]
    ergebnis = []
    for slug in slugs:
        if slug not in zutaten:
            print(f"{slug}: unbekannte Zutat – übersprungen", flush=True)
            continue
        z = zutaten[slug]
        en = (z["flavordb"] or {}).get("name") or mapping[slug]["ahn"][0].replace("_", " ")
        q = urllib.parse.urlencode({"query": ABFRAGE.format(name=en), "resultType": "core", "format": "json", "pageSize": 15})
        try:
            data = cached_json(f"europepmc/{slug}.json", URL.format(q), min_interval=1.0)
        except Exception as exc:  # noqa: BLE001 – Dienst zeitweise langsam: Zutat überspringen, später erneut
            print(f"{slug}: übersprungen ({exc})", flush=True)
            continue
        vorhanden = set(z["aromastoffe"])
        for r in data.get("resultList", {}).get("result", []):
            abstract = re.sub(r"<[^>]+>", "", r.get("abstractText") or "")
            for satz in re.split(r"(?<=[.;])\s+(?=[A-Z(])", abstract):
                if not SIGNAL.search(satz):
                    continue
                ns = norm(satz)
                for k, cid in namen.items():
                    if k in ns and cid not in vorhanden:
                        ergebnis.append({"slug": slug, "zutat_en": en, "cid": cid, "stoff": next(c["name"] for c in compounds if c["id"] == cid),
                                         "titel": r.get("title"), "autoren": r.get("authorString"), "jahr": r.get("pubYear"),
                                         "journal": (r.get("journalInfo") or {}).get("journal", {}).get("title"), "doi": r.get("doi"), "satz": satz})
        print(f"{slug} ({en}): {data.get('hitCount', 0)} Treffer", flush=True)
    (RAW / "literatur_kandidaten.json").write_text(json.dumps(ergebnis, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"{len(ergebnis)} Kandidaten → pipeline/raw/literatur_kandidaten.json")


if __name__ == "__main__":
    main()
