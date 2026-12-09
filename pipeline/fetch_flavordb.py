"""Lädt die FlavorDB-Einträge (CC BY-NC-SA 3.0) der gemappten Zutaten.

Quelle: Garg et al. (2018) FlavorDB: a database of flavor molecules. Nucleic Acids Res. 46:D1210.
Abruf über den öffentlichen JSON-Endpunkt, den auch die FlavorDB-Weboberfläche nutzt,
höchstens 1 Anfrage pro Sekunde, Ergebnisse werden in pipeline/raw/cache/ zwischengespeichert.
"""
from common import cached_json, load_mapping

BASE = "https://cosylab.iiitd.edu.in/flavordb/entities_json?id={}"


def main() -> None:
    rows = load_mapping()
    for i, r in enumerate(rows, 1):
        fid = r["flavordb_id"]
        if fid is None:
            print(f"[{i}/{len(rows)}] {r['name_de']}: kein FlavorDB-Eintrag (übersprungen)")
            continue
        data = cached_json(f"flavordb/{fid}.json", BASE.format(fid), min_interval=1.0)
        print(f"[{i}/{len(rows)}] {r['name_de']}: {len(data.get('molecules', []))} Moleküle")


if __name__ == "__main__":
    main()
