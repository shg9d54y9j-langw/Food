"""Lädt PubChem-Titel (gebräuchliche Namen) und InChIKeys aller Aromastoffe.

- Titel ersetzen in der App unleserliche FlavorDB-Namen wie CAS-Nummern oder „CHEBI:…“.
- InChIKeys erlauben, Stereoisomere desselben Stoffs zu erkennen (gleicher erster Block = gleiche Konnektivität).
PubChem-Inhalte: gemeinfrei/NCBI-Richtlinien. PUG REST, gebündelt (150 CIDs je Anfrage, ≥ 1 s Abstand).
Ergebnis: pipeline/raw/cache/pubchem_titel.json und pubchem_inchikey.json
"""
import json

from common import CACHE, http_get
from fetch_pubchem import odorant_cids

URL = "https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/{}/property/Title,InChIKey/JSON"


def main() -> None:
    path = CACHE / "pubchem_titel.json"
    kpath = CACHE / "pubchem_inchikey.json"
    titel: dict[str, str] = json.loads(path.read_text(encoding="utf-8")) if path.exists() else {}
    keys: dict[str, str] = json.loads(kpath.read_text(encoding="utf-8")) if kpath.exists() else {}
    offen = [c for c in odorant_cids() if str(c) not in keys]
    for i in range(0, len(offen), 50):
        teil = offen[i : i + 50]
        data = json.loads(http_get(URL.format(",".join(map(str, teil))), min_interval=2.0))
        for p in data.get("PropertyTable", {}).get("Properties", []):
            if p.get("Title"):
                titel[str(p["CID"])] = p["Title"]
            if p.get("InChIKey"):
                keys[str(p["CID"])] = p["InChIKey"]
        path.write_text(json.dumps(titel, ensure_ascii=False), encoding="utf-8")
        kpath.write_text(json.dumps(keys), encoding="utf-8")
        print(f"{min(i + 50, len(offen))}/{len(offen)}")
    print(f"{len(titel)} Titel, {len(keys)} InChIKeys im Cache")


if __name__ == "__main__":
    main()
