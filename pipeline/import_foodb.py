"""FooDB-Import: Aromastoffe je Lebensmittel aus dem FooDB-CSV-Archiv ergänzen.

FooDB (https://foodb.ca) sperrt automatisierte Abrufe (Cloudflare, HTTP 403). Diese Sperre wird nicht umgangen:
Das Archiv wird von Hand im Browser geladen (Seite „Downloads“, „FooDB CSV“) und nach `pipeline/raw/foodb/`
gelegt – entpackt oder als `.tar.gz`. Danach:

    python3 pipeline/import_foodb.py --suche "jalapeno"   # FooDB-Lebensmittel finden (Name, ID)
    python3 pipeline/import_foodb.py --vorschlaege        # Vorschläge für Zutaten ohne ausreichende Aromadaten
    python3 pipeline/import_foodb.py                      # Auszug für pipeline/mapping/foodb.csv erzeugen
    python3 pipeline/build.py

Zuordnung der FooDB-Verbindungen zu unseren Aromastoffen (PubChem-CID) über die zwischengespeicherten
FlavorDB-Moleküle, in dieser Reihenfolge: FooDB-ID (FlavorDB-Feld `fooddb_id`), CAS-Nummer, InChI-Konnektivität.
Verbindungen ohne FlavorDB-Gegenstück haben keine Geruchsbeschreibung und werden nicht übernommen.
Vorhergesagte Gehalte (`citation_type` = PREDICTED) werden verworfen.

Lizenz: FooDB-Daten dürfen nichtkommerziell genutzt werden; FooDB ist zu zitieren (siehe docs/DATENQUELLEN.md).
"""
from __future__ import annotations

import argparse
import csv
import json
import re
import sys
import tarfile
import unicodedata
from collections import defaultdict
from pathlib import Path

from common import CACHE, MAPPING, OUT, PIPE, RAW

FOODB_DIR = RAW / "foodb"
FOODB_MAPPING = PIPE / "mapping" / "foodb.csv"
EXTRAKT = RAW / "foodb_extrakt.json"

csv.field_size_limit(min(sys.maxsize, 2**31 - 1))

# FooDB hat Spaltennamen zwischen Versionen leicht geändert: erste vorhandene Spalte gewinnt
SPALTEN = {
    "id": ["id"],
    "public_id": ["public_id"],
    "name": ["name", "orig_food_common_name"],
    "name_wiss": ["name_scientific", "scientific_name"],
    "gruppe": ["food_group", "group"],
    "cas": ["cas_number", "cas", "cas_registry_number"],
    "inchi": ["moldb_inchi", "inchi"],
    "source_id": ["source_id", "compound_id"],
    "source_type": ["source_type"],
    "food_id": ["food_id"],
    "citation_type": ["citation_type"],
    "standard_content": ["standard_content"],
}


def spalte(header: list[str], feld: str) -> str | None:
    """Name der ersten vorhandenen Spalte für ein logisches Feld (Groß-/Kleinschreibung egal)."""
    klein = {h.strip().lower(): h for h in header}
    return next((klein[k] for k in SPALTEN[feld] if k in klein), None)


def finde_tabelle(basis: Path, name: str) -> Path | None:
    """Sucht z. B. Food.csv rekursiv (das Archiv entpackt in einen datierten Unterordner)."""
    treffer = sorted(p for p in basis.rglob("*.csv") if p.name.lower() == f"{name.lower()}.csv")
    return treffer[0] if treffer else None


def lies(pfad: Path):
    with pfad.open(encoding="utf-8", errors="replace", newline="") as f:
        reader = csv.DictReader(f)
        header = reader.fieldnames or []
        yield header
        yield from reader


def entpacke_falls_noetig(basis: Path) -> None:
    if finde_tabelle(basis, "Food"):
        return
    archive = sorted(basis.glob("*.tar.gz")) + sorted(basis.glob("*.tgz"))
    if not archive:
        return
    print(f"Entpacke {archive[0].name} …", flush=True)
    with tarfile.open(archive[0]) as tar:
        tar.extractall(basis, filter="data")  # verhindert Pfade außerhalb des Zielordners


def cas_liste(text: str | None) -> list[str]:
    return [c.strip() for c in re.split(r"[@;,|\s]+", text or "") if re.fullmatch(r"\d{2,7}-\d{2}-\d", c.strip())]


def inchi_kern(inchi: str | None) -> str | None:
    """Summenformel + Konnektivität (ohne Stereo-/Isotopenschichten): fasst Stereoisomere zusammen."""
    if not inchi or not inchi.startswith("InChI="):
        return None
    teile = inchi.split("/")
    return "/".join(teile[1:3]) if len(teile) >= 3 else None


def molekuel_index(entities: list[dict]) -> tuple[dict, dict, dict, dict]:
    """Index der FlavorDB-Moleküle: FooDB-ID, CAS und InChI-Kern → CID, sowie CID → Molekül."""
    per_fdb, per_cas, per_inchi, molekuele = {}, {}, {}, {}
    for e in entities:
        for m in e.get("molecules", []):
            try:
                cid = int(m["pubchem_id"])
            except (KeyError, TypeError, ValueError):
                continue
            molekuele.setdefault(cid, m)
            for fdb in re.split(r"[@;,\s]+", m.get("fooddb_id") or ""):
                if fdb.startswith("FDB"):
                    per_fdb.setdefault(fdb, cid)
            for c in cas_liste(m.get("cas_id")):
                per_cas.setdefault(c, cid)
            if k := inchi_kern(m.get("inchi")):
                per_inchi.setdefault(k, cid)
    return per_fdb, per_cas, per_inchi, molekuele


def verbindung_zu_cid(v: dict, index) -> tuple[int | None, str | None]:
    """Ordnet eine FooDB-Verbindung (public_id, cas, inchi) einer CID zu; liefert (CID, Weg)."""
    per_fdb, per_cas, per_inchi, _ = index
    if v.get("public_id") in per_fdb:
        return per_fdb[v["public_id"]], "FooDB-ID"
    for c in cas_liste(v.get("cas")):
        if c in per_cas:
            return per_cas[c], "CAS"
    if (k := inchi_kern(v.get("inchi"))) in per_inchi:
        return per_inchi[k], "InChI"
    return None, None


def normalisiert(text: str) -> str:
    t = unicodedata.normalize("NFKD", text.lower())
    return re.sub(r"[^a-z0-9]+", " ", "".join(c for c in t if not unicodedata.combining(c))).strip()


def lade_lebensmittel(basis: Path) -> dict[str, dict]:
    """FooDB-Food-Tabelle: interne ID → {id, public_id, name, name_wiss, gruppe}."""
    it = lies(finde_tabelle(basis, "Food"))
    h = next(it)
    s = {f: spalte(h, f) for f in ("id", "public_id", "name", "name_wiss", "gruppe")}
    return {r[s["id"]]: {f: (r.get(c) or "").strip() if c else "" for f, c in s.items()} for r in it}


def lade_verbindungen(basis: Path) -> dict[str, dict]:
    it = lies(finde_tabelle(basis, "Compound"))
    h = next(it)
    s = {f: spalte(h, f) for f in ("id", "public_id", "name", "cas", "inchi")}
    return {r[s["id"]]: {f: (r.get(c) or "").strip() if c else "" for f, c in s.items()} for r in it}


def lade_zuordnung(pfad: Path = FOODB_MAPPING) -> dict[str, str]:
    """mapping/foodb.csv: slug → FooDB-Lebensmittel (public_id wie FOOD00123, interne ID oder exakter Name)."""
    if not pfad.exists():
        return {}
    with pfad.open(encoding="utf-8") as f:
        return {r["slug"].strip(): r["foodb"].strip() for r in csv.DictReader(f) if r.get("foodb", "").strip()}


def loese_lebensmittel(wert: str, lebensmittel: dict[str, dict]) -> dict | None:
    for f in ("public_id", "id"):
        for le in lebensmittel.values():
            if le[f] == wert:
                return le
    ziel = normalisiert(wert)
    treffer = [le for le in lebensmittel.values() if normalisiert(le["name"]) == ziel]
    return treffer[0] if len(treffer) == 1 else None


def extrahiere(basis: Path, zuordnung: dict[str, str], entities: list[dict]) -> dict:
    """Liest Content.csv (groß, gestreamt) und sammelt je zugeordneter Zutat die abgebildeten Aromastoffe."""
    lebensmittel = lade_lebensmittel(basis)
    verbindungen = lade_verbindungen(basis)
    index = molekuel_index(entities)
    ziele: dict[str, list[str]] = defaultdict(list)  # FooDB-interne food_id → slugs
    ergebnis: dict[str, dict] = {}
    for slug, wert in zuordnung.items():
        le = loese_lebensmittel(wert, lebensmittel)
        if not le:
            print(f"! {slug}: FooDB-Lebensmittel „{wert}“ nicht eindeutig gefunden – mit --suche prüfen")
            continue
        ziele[le["id"]].append(slug)
        ergebnis[slug] = {"food": {k: le[k] for k in ("public_id", "name", "name_wiss", "gruppe")},
                          "cids": {}, "zeilen": 0, "nicht_zugeordnet": set()}

    it = lies(finde_tabelle(basis, "Content"))
    h = next(it)
    s = {f: spalte(h, f) for f in ("source_id", "source_type", "food_id", "citation_type", "standard_content")}
    cid_cache: dict[str, tuple] = {}
    for r in it:
        fid = r.get(s["food_id"])
        if fid not in ziele:
            continue
        if s["source_type"] and (r.get(s["source_type"]) or "").strip().lower() != "compound":
            continue  # Nährstoffe (Nutrient) gehören nicht zu den Aromastoffen
        if s["citation_type"] and (r.get(s["citation_type"]) or "").strip().upper() == "PREDICTED":
            continue
        vid = r.get(s["source_id"])
        if vid not in cid_cache:
            cid_cache[vid] = verbindung_zu_cid(verbindungen.get(vid, {}), index)
        cid, weg = cid_cache[vid]
        for slug in ziele[fid]:
            e = ergebnis[slug]
            e["zeilen"] += 1
            if cid is None:
                e["nicht_zugeordnet"].add(vid)
                continue
            eintrag = e["cids"].setdefault(str(cid), {"weg": weg, "foodb_id": verbindungen.get(vid, {}).get("public_id"), "belege": 0})
            eintrag["belege"] += 1
    molekuele = index[3]
    for e in ergebnis.values():
        e["nicht_zugeordnet"] = len(e["nicht_zugeordnet"])
    benutzt = {int(c) for e in ergebnis.values() for c in e["cids"]}
    return {"zutaten": ergebnis, "molekuele": {str(c): molekuele[c] for c in sorted(benutzt)}}


def lade_entities() -> list[dict]:
    return [json.loads(p.read_text(encoding="utf-8")) for p in sorted((CACHE / "flavordb").glob("*.json"))]


def suche(basis: Path, text: str) -> None:
    ziel = normalisiert(text)
    for le in lade_lebensmittel(basis).values():
        if ziel in normalisiert(le["name"]) or ziel in normalisiert(le["name_wiss"]):
            print(f"{le['public_id']}\t{le['name']}\t{le['name_wiss']}\t{le['gruppe']}")


def vorschlaege(basis: Path) -> None:
    """Vorschläge für Zutaten, die mangels Aromadaten ausgeschlossen sind oder keinen FlavorDB-Eintrag haben.
    Abgleich über englische Namen aus Ahn et al. und FlavorDB – Vorschläge sind von Hand zu prüfen."""
    meta_pfad = OUT / "meta.json"
    ausgeschlossen = {a["slug"] for a in json.loads(meta_pfad.read_text(encoding="utf-8")).get("ausgeschlossen", [])} if meta_pfad.exists() else set()
    lebensmittel = list(lade_lebensmittel(basis).values())
    namen = defaultdict(list)
    for le in lebensmittel:
        namen[normalisiert(le["name"])].append(le)
    entity_namen = {}
    for e in lade_entities():
        entity_namen[str(e.get("entity_id"))] = e.get("entity_alias_readable") or ""
    vorhanden = lade_zuordnung()
    with MAPPING.open(encoding="utf-8") as f:
        zeilen = list(csv.DictReader(f))
    print("slug,foodb  # Vorschlag – prüfen, dann in pipeline/mapping/foodb.csv übernehmen")
    for z in zeilen:
        if z["slug"] in vorhanden or (z["slug"] not in ausgeschlossen and z["flavordb_id"]):
            continue
        kandidaten = [entity_namen.get(z["flavordb_id"], "")] + z["ahn"].replace("_", " ").split("|") + [z["slug"].replace("_", " ")]
        treffer = next((namen[normalisiert(k)] for k in kandidaten if k and normalisiert(k) in namen), None)
        if treffer:
            print(f"{z['slug']},{treffer[0]['public_id']}  # {treffer[0]['name']}")
        else:
            print(f"# {z['slug']} ({z['name_de']}): kein Namenstreffer – mit --suche suchen")


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--quelle", type=Path, default=FOODB_DIR, help="Ordner mit dem FooDB-CSV-Archiv")
    ap.add_argument("--suche", help="FooDB-Lebensmittel nach Name suchen")
    ap.add_argument("--vorschlaege", action="store_true", help="Zuordnungsvorschläge ausgeben")
    args = ap.parse_args()

    if not args.quelle.exists():
        args.quelle.mkdir(parents=True, exist_ok=True)
    entpacke_falls_noetig(args.quelle)
    fehlend = [t for t in ("Food", "Compound", "Content") if not finde_tabelle(args.quelle, t)]
    if fehlend:
        print(f"! FooDB-Tabellen fehlen in {args.quelle}: {', '.join(t + '.csv' for t in fehlend)}\n"
              "  FooDB sperrt automatisierte Abrufe; bitte das CSV-Archiv im Browser von https://foodb.ca/downloads laden\n"
              "  und (entpackt oder als .tar.gz) in diesen Ordner legen.")
        return 1
    if args.suche:
        suche(args.quelle, args.suche)
        return 0
    if args.vorschlaege:
        vorschlaege(args.quelle)
        return 0
    zuordnung = lade_zuordnung()
    if not zuordnung:
        print(f"! {FOODB_MAPPING.relative_to(PIPE.parent)} enthält keine Zuordnungen – zuerst --vorschlaege oder --suche nutzen")
        return 1
    daten = extrahiere(args.quelle, zuordnung, lade_entities())
    EXTRAKT.write_text(json.dumps(daten, ensure_ascii=False), encoding="utf-8")
    for slug, e in sorted(daten["zutaten"].items()):
        print(f"  {slug}: {e['food']['name']} – {len(e['cids'])} Aromastoffe zugeordnet, {e['nicht_zugeordnet']} Verbindungen ohne FlavorDB-Gegenstück")
    print(f"✓ {EXTRAKT.relative_to(PIPE.parent)} geschrieben – jetzt build.py ausführen")
    return 0


if __name__ == "__main__":
    sys.exit(main())
