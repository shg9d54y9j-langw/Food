"""Lädt die PubChem-Titel (gebräuchliche Namen) aller Aromastoffe – ersetzt in der App unleserliche
FlavorDB-Namen wie CAS-Nummern oder „CHEBI:…“. PubChem-Inhalte: gemeinfrei/NCBI-Richtlinien.

PUG REST, gebündelt (150 CIDs je Anfrage, ≥ 1 s Abstand), Ergebnis: pipeline/raw/cache/pubchem_titel.json
"""
import json

from common import CACHE, http_get
from fetch_pubchem import odorant_cids

URL = "https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/{}/property/Title/JSON"


def main() -> None:
    path = CACHE / "pubchem_titel.json"
    titel: dict[str, str] = json.loads(path.read_text(encoding="utf-8")) if path.exists() else {}
    offen = [c for c in odorant_cids() if str(c) not in titel]
    for i in range(0, len(offen), 150):
        teil = offen[i : i + 150]
        data = json.loads(http_get(URL.format(",".join(map(str, teil))), min_interval=1.0))
        for p in data.get("PropertyTable", {}).get("Properties", []):
            if p.get("Title"):
                titel[str(p["CID"])] = p["Title"]
        path.write_text(json.dumps(titel, ensure_ascii=False), encoding="utf-8")
        print(f"{min(i + 150, len(offen))}/{len(offen)}")
    print(f"{len(titel)} Titel im Cache")


if __name__ == "__main__":
    main()
