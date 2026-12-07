"""Optional: Geruchsschwellen aus PubChem (PUG View, Abschnitt „Odor Threshold“).

Liest die CIDs aus den FlavorDB-Caches, fragt je CID höchstens 4×/s an (PubChem-Limit: 5/s)
und speichert die Rohtexte in pipeline/raw/cache/pubchem/<cid>.json.
Antwortet PubChem dauerhaft mit „ServerBusy“ (Drosselung/Sperre der gemeinsam genutzten IP),
bricht das Skript nach einigen Versuchen ab; build.py arbeitet dann ohne Schwellenwerte.

Aufruf: python3 pipeline/fetch_pubchem.py [--limit N]
"""
from __future__ import annotations

import json
import sys
import time
import urllib.error
import urllib.request

from common import CACHE, USER_AGENT, load_mapping

URL = "https://pubchem.ncbi.nlm.nih.gov/rest/pug_view/data/compound/{}/JSON?heading=Odor+Threshold"


def odorant_cids() -> list[int]:
    cids: set[int] = set()
    for r in load_mapping():
        p = CACHE / "flavordb" / f"{r['flavordb_id']}.json"
        if p.exists():
            for m in json.loads(p.read_text(encoding="utf-8")).get("molecules", []):
                cids.add(int(m["pubchem_id"]))
    return sorted(cids)


def fetch(cid: int) -> dict | None:
    req = urllib.request.Request(URL.format(cid), headers={"User-Agent": USER_AGENT})
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            return json.loads(r.read())
    except urllib.error.HTTPError as e:
        body = e.read()
        try:
            data = json.loads(body)
        except ValueError:
            data = {}
        code = data.get("Fault", {}).get("Code", "")
        if e.code == 404 or code.endswith("NotFound"):
            return {"not_found": True}
        if code.endswith("ServerBusy") or e.code == 503:
            return None
        raise


def main() -> int:
    limit = int(sys.argv[sys.argv.index("--limit") + 1]) if "--limit" in sys.argv else None
    out = CACHE / "pubchem"
    out.mkdir(parents=True, exist_ok=True)
    cids = odorant_cids()[:limit]
    busy_streak = 0
    for i, cid in enumerate(cids, 1):
        path = out / f"{cid}.json"
        if path.exists():
            continue
        data = fetch(cid)
        if data is None:
            busy_streak += 1
            if busy_streak >= 5:
                print(f"PubChem drosselt/sperrt dauerhaft (ServerBusy). Abbruch nach {i - 1}/{len(cids)}.")
                return 2
            time.sleep(30 * busy_streak)
            continue
        busy_streak = 0
        path.write_text(json.dumps(data), encoding="utf-8")
        if i % 50 == 0:
            print(f"[{i}/{len(cids)}]")
        time.sleep(0.25)
    print("PubChem-Abruf abgeschlossen.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
