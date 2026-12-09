"""Erzeugt die statischen Daten in public/data/ aus den gecachten Rohdaten.

Schritte (jeweils mit Cache, mehrfach ausführbar):
  1. FlavorDB-Einträge laden (fetch_flavordb.py)
  2. optional PubChem-Geruchsschwellen (fetch_pubchem.py, wird bei Sperre übersprungen)
  3. USDA FDC SR Legacy (lokal in pipeline/raw/fdc_sr/)
  4. Rezepte aus Ahn et al. 2011 (pipeline/raw/srep00196-s3.csv)
  5. kuratierte Sensorik (pipeline/kuratiert/sensorik.csv)

Aufruf: python3 pipeline/build.py [--offline]
"""
from __future__ import annotations

import csv
import datetime as dt
import json
import re
import sys
from collections import Counter, defaultdict
from itertools import combinations

from common import CACHE, KURATIERT, OUT, PIPE, RAW, load_mapping

MAX_MW = 350.0  # Näherung für Flüchtigkeit: typische Aromastoffe < 300 g/mol
# FlavorDB weist vielen Einträgen pauschal dasselbe Molekül-Basisset zu (Artefakt, z. B. Maltose beim Hering).
# Moleküle, die in ≥ 50 % der Zutaten vorkommen, gelten als unspezifisch und zählen nicht zur Aromaüberlappung.
BASISSET_ANTEIL = 0.5
MIN_SPEZIFISCH = 5  # Mindestzahl spezifischer Aromastoffe für eine Aromaanalyse
MIN_REZEPTE_OHNE_AROMA = 20  # Zutaten ohne Aromadaten bleiben nur mit ausreichender Rezeptbasis
# Deskriptoren, die Geschmack statt Geruch beschreiben: Moleküle nur mit diesen Wörtern sind nicht geruchsaktiv belegt
NUR_GESCHMACK = {"bitter", "sweet", "sour", "salty", "umami", "astringent", "acidic", "acid", "sugar", "mouthfeel", "sweet-like"}
GESCHMACK = ["suess", "sauer", "salzig", "bitter", "umami", "fett"]
TEXTUR = ["scharf", "kuehlend", "adstringierend", "knusprig", "cremig", "saftig"]
# Für Gewürze/Kräuter sind Nährwerte je 100 g nicht repräsentativ für die verwendete Menge.
FDC_NICHT_ANWENDEN = {"Gewürze", "Kräuter"}
# Zuckergehalt ≠ wahrgenommene Süße: Laktose hat geringe relative Süße, die Süße von Meeresfrüchten
# stammt überwiegend von freien Aminosäuren (Glycin, Alanin). Hier bleibt „süß“ kuratiert.
FDC_SUESSE_NICHT_ANWENDEN = {"Milchprodukte", "Käse", "Fisch", "Fleisch", "Meeresfrüchte"}
AEHNLICH_JACCARD = 0.9  # Schwelle für den Hinweis „Aromaprofil nahezu identisch“

# Moleküle, die trigeminale Reize auslösen (PubChem-CID → Tag). Nur als Evidenz-Hinweis genutzt.
TRIGEMINAL = {
    1548943: ("scharf", "Capsaicin"),
    107982: ("scharf", "Dihydrocapsaicin"),
    638024: ("scharf", "Piperin"),
    5971: ("scharf", "Allylisothiocyanat"),
    442793: ("scharf", "[6]-Gingerol"),
    5281794: ("scharf", "[6]-Shogaol"),
    65036: ("scharf", "Allicin"),
    1254: ("kuehlend", "Menthol"),
    16666: ("kuehlend", "(-)-Menthol"),
    2758: ("kuehlend", "1,8-Cineol"),
    16129778: ("adstringierend", "Tanninsäure"),
}


# ---------------------------------------------------------------- Hilfen
def split_desc(s: str | None) -> list[str]:
    """Zerlegt FlavorDB-Deskriptorlisten (Trenner „@“ bzw. „,“), verwirft Anmerkungssätze."""
    if not s:
        return []
    out = []
    for part in re.split(r"[@,]", s):
        p = part.strip().lower()
        if p and len(p) <= 30 and p not in out:
            out.append(p)
    return out


def load_translations() -> dict[str, str]:
    path = PIPE / "mapping" / "deskriptoren_de.csv"
    if not path.exists():
        return {}
    with path.open(encoding="utf-8") as f:
        return {r["en"].strip().lower(): r["de"].strip() for r in csv.DictReader(f) if r["de"].strip()}


def load_families() -> dict[str, list[str]]:
    """Zuordnung englischer Geruchsdeskriptoren zu Aromafamilien (für Geruchsqualität und Radar-Chart)."""
    fam: dict[str, list[str]] = defaultdict(list)
    with (PIPE / "mapping" / "aromafamilien.csv").open(encoding="utf-8") as f:
        for r in csv.DictReader(f):
            if r["familie"] not in fam[r["en"]]:
                fam[r["en"]].append(r["familie"])
    return fam


def level(value: float, bounds: tuple[float, float, float]) -> int:
    a, b, c = bounds
    return 0 if value < a else 1 if value < b else 2 if value < c else 3


# ---------------------------------------------------------------- PubChem
NUM = r"(\d+(?:\.\d+)?(?:\s*[x×]\s*10\s*\^?\s*[-+]?\d+)?)"
UNIT_FACTORS_PPB = {"ppb": 1.0, "ppm": 1000.0, "ug/l": 1.0, "µg/l": 1.0, "mg/l": 1000.0, "mg/kg": 1000.0, "ug/kg": 1.0, "µg/kg": 1.0}
WASSER = re.compile(r"\b(water|aqueous|aq\.)")


def parse_threshold(text: str) -> float | None:
    """Liest einen Geruchsschwellenwert in Wasser (ppb).

    Streng: Nur Angaben, die ausdrücklich Wasser als Medium nennen. Werte ohne Medium sind in PubChem meist
    Luftwerte (z. B. AIHA, ppm v/v) und mit Wasserwerten nicht vergleichbar – sie werden verworfen.
    Enthält ein Text mehrere Angaben (z. B. „(water) …; (air) …“), zählt nur der Abschnitt mit Wasser.
    """
    t = text.lower().replace("μ", "µ")
    if "respectively" in t:
        return None  # mehrere Werte mit Zuordnung im Satz – nicht eindeutig auslesbar
    einheit = NUM + r"\s*(ppb|ppm|µg/l|ug/l|mg/l|mg/kg|µg/kg|ug/kg)"
    for teil in re.split(r"[;\n]|\.\s", t):
        w = WASSER.search(teil)
        if not w or "v/v" in teil:
            continue
        # bevorzugt der erste Wert NACH „water“ (z. B. „in air is 0.07 ppm and in water is 0.25 mg/L“),
        # sonst der letzte davor (z. B. „0.4 mg/l (detection in water)“), sofern dazwischen kein „air“ steht
        rest = teil[w.end():]
        nach = list(re.finditer(einheit, rest))
        if nach:
            kandidaten, text_davor = nach, rest
        else:
            vor = list(re.finditer(einheit, teil[: w.start()]))
            if not vor or "air" in teil[vor[-1].end(): w.start()]:
                continue
            kandidaten, text_davor = vor, teil
        if len(kandidaten) > 1:
            continue  # mehrere Werte (Liste oder Spanne) – nicht eindeutig
        m = kandidaten[0]
        if re.search(r"(\bto|-|–)\s*$", text_davor[: m.start()]):
            continue  # obere Grenze einer Spanne
        raw = m.group(1).replace(" ", "")
        try:
            em = re.fullmatch(r"([\d.]+)[x×]10\^?([-+]?\d+)", raw)
            val = float(em.group(1)) * 10 ** int(em.group(2)) if em else float(raw)
        except ValueError:
            continue
        return val * UNIT_FACTORS_PPB[m.group(2)]
    return None


def pubchem_threshold(cid: int) -> dict | None:
    path = CACHE / "pubchem" / f"{cid}.json"
    if not path.exists():
        return None
    data = json.loads(path.read_text(encoding="utf-8"))
    if data.get("not_found"):
        return None

    def walk(sec):
        for s in sec.get("Section", []):
            yield from walk(s)
        for info in sec.get("Information", []):
            yield info

    values = []
    for info in walk(data.get("Record", {})):
        for swm in info.get("Value", {}).get("StringWithMarkup", []):
            v = parse_threshold(swm.get("String", ""))
            if v and v > 0:
                values.append((v, swm.get("String", "")[:200], info.get("Reference", [""])[0] if info.get("Reference") else ""))
    if not values:
        return None
    v, text, ref = min(values)  # niedrigste berichtete Schwelle = relevanteste Angabe
    return {"ppb": v, "text": text, "quelle": f"PubChem CID {cid}" + (f" ({ref})" if ref else "")}


# ---------------------------------------------------------------- Stereoisomere
STEREO_LAYER = ("b", "t", "m", "s", "i")
STEREO_MIN_DESKRIPTOREN = 3


def konnektivitaet(inchi: str | None) -> str | None:
    """InChI ohne Stereo- und Isotopen-Schichten = Konstitution des Moleküls."""
    if not inchi or not inchi.startswith("InChI="):
        return None
    return "/".join(p for p in inchi.split("/") if p[:1] not in STEREO_LAYER)


def hat_stereo(inchi: str) -> bool:
    return any(p[:1] in ("b", "t") for p in inchi.split("/")[1:])


def stereo_kanon(entities: dict) -> tuple[dict[int, int], dict[int, list[int]], dict[int, dict]]:
    """Führt Stereoisomere desselben Stoffs zusammen (FlavorDB ordnet Enantiomere uneinheitlich zu).

    Gruppen = gleiche Konnektivität laut InChI. Kanonisch ist der CID mit den meisten FlavorDB-Einträgen.
    Ausnahme: Haben zwei Formen mit festgelegter Stereochemie je ≥ 3 Geruchsdeskriptoren und keinen gemeinsamen,
    riechen sie laut FlavorDB verschieden (z. B. D- und L-Limonen) – die Gruppe bleibt dann getrennt.
    """
    mols: dict[int, dict] = {}
    df: Counter = Counter()
    for e in entities.values():
        for m in {int(x["pubchem_id"]): x for x in e.get("molecules", [])}.values():
            mols[int(m["pubchem_id"])] = m
            df[int(m["pubchem_id"])] += 1
    gruppen: dict[str, list[int]] = defaultdict(list)
    for cid, m in mols.items():
        k = konnektivitaet(m.get("inchi"))
        if k:
            gruppen[k].append(cid)
    kanon: dict[int, int] = {}
    isomere: dict[int, list[int]] = {}
    vereinigt: dict[int, dict] = {}
    for cids in gruppen.values():
        if len(cids) < 2:
            continue
        desk = {c: set(split_desc(mols[c].get("flavor_profile")) + split_desc(mols[c].get("fema_flavor_profile"))) for c in cids}
        definiert = [c for c in cids if hat_stereo(mols[c]["inchi"]) and len(desk[c]) >= STEREO_MIN_DESKRIPTOREN]
        if any(not (desk[a] & desk[b]) for i, a in enumerate(definiert) for b in definiert[i + 1:]):
            continue  # verschieden riechende Enantiomere/Diastereomere: nicht zusammenführen
        haupt = max(cids, key=lambda c: (df[c], -c))
        isomere[haupt] = sorted(c for c in cids if c != haupt)
        for c in cids:
            if c != haupt:
                kanon[c] = haupt
        # global über alle Einträge vereinigt, damit das Ergebnis nicht von der Verarbeitungsreihenfolge abhängt
        vereinigt[haupt] = vereinige(mols[haupt], [mols[c] for c in sorted(cids) if c != haupt])
    return kanon, isomere, vereinigt


def kanonisiere(entity: dict, kanon: dict[int, int], vereinigt: dict[int, dict]) -> dict:
    """Ersetzt Stereoisomere durch den kanonischen Stoff (mit vereinigten Deskriptoren aller Formen)."""
    out: dict[int, dict] = {}
    for m in entity.get("molecules", []):
        cid = int(m["pubchem_id"])
        h = kanon.get(cid, cid)
        out.setdefault(h, vereinigt.get(h, m))
    return dict(entity, molecules=list(out.values()))


def vereinige(basis: dict, formen: list[dict]) -> dict:
    """Deskriptor-Vereinigung über alle Formen eines Stoffs (Reihenfolge der kanonischen Form zuerst)."""
    fp = list(dict.fromkeys(d for f in [basis] + formen for d in split_desc(f.get("flavor_profile"))))
    fe = list(dict.fromkeys(d for f in [basis] + formen for d in split_desc(f.get("fema_flavor_profile"))))
    return dict(basis, flavor_profile="@".join(fp), fema_flavor_profile="@".join(fe))


# ---------------------------------------------------------------- Literatur
def load_literatur() -> dict[str, list[dict]]:
    """Ergänzungen fehlender Schlüsselaromen aus begutachteter Literatur (kuratiert/literatur.csv).

    Jede Zeile braucht DOI und ein wörtliches Zitat aus dem Abstract als Beleg; die Deskriptoren des Stoffs
    stammen weiterhin aus FlavorDB (aus einem anderen Eintrag, in dem der Stoff vorkommt).
    """
    path = KURATIERT / "literatur.csv"
    out: dict[str, list[dict]] = defaultdict(list)
    if not path.exists():
        return out
    with path.open(encoding="utf-8") as f:
        for r in csv.DictReader(f):
            if not (r["doi"].strip() and r["beleg"].strip()):
                raise SystemExit(f"Literatur-Zeile ohne DOI oder Beleg: {r}")
            out[r["slug"]].append({"cid": int(r["pubchem_cid"]), "stoff": r["stoff"], "quelle": r["quelle"], "doi": r["doi"], "beleg": r["beleg"], "hinweis": r["hinweis"]})
    return out


# ---------------------------------------------------------------- FDC
def load_fdc() -> dict[str, dict]:
    base = RAW / "fdc_sr"
    with (PIPE / "mapping" / "fdc.csv").open(encoding="utf-8") as f:
        wanted = {r["slug"]: r["fdc_description"].lower() for r in csv.DictReader(f)}
    with (base / "food.csv").open(encoding="utf-8") as f:
        by_desc = {r["description"].lower(): r for r in csv.DictReader(f)}
    ids: dict[str, list[str]] = defaultdict(list)
    out: dict[str, dict] = {}
    for slug, desc in wanted.items():
        if desc in by_desc:
            food = by_desc[desc]
            ids[food["fdc_id"]].append(slug)
            out[slug] = {"fdc_id": int(food["fdc_id"]), "beschreibung": food["description"]}
    nutrients = {"2000": "zucker_g", "1004": "fett_g", "1093": "natrium_mg", "1057": "koffein_mg", "1058": "theobromin_mg"}
    with (base / "food_nutrient.csv").open(encoding="utf-8") as f:
        for r in csv.DictReader(f):
            if r["fdc_id"] in ids and r["nutrient_id"] in nutrients:
                for slug in ids[r["fdc_id"]]:
                    out[slug][nutrients[r["nutrient_id"]]] = float(r["amount"])
    return out


# ---------------------------------------------------------------- Rezepte
def load_recipes(rows: list[dict]) -> dict:
    ahn_to_slug: dict[str, str] = {}
    for r in rows:
        for a in r["ahn"]:
            ahn_to_slug[a] = r["slug"]
    counts: Counter = Counter()
    pairs: Counter = Counter()
    region_totals: Counter = Counter()
    region_pairs: dict[str, Counter] = defaultdict(Counter)
    region_counts: dict[str, Counter] = defaultdict(Counter)
    total = 0
    with (RAW / "srep00196-s3.csv").open(encoding="utf-8") as f:
        for line in f:
            if line.startswith("#") or not line.strip():
                continue
            parts = line.strip().split(",")
            region, ingr = parts[0], parts[1:]
            slugs = sorted({ahn_to_slug[i] for i in ingr if i in ahn_to_slug})
            total += 1
            region_totals[region] += 1
            counts.update(slugs)
            region_counts[region].update(slugs)
            for a, b in combinations(slugs, 2):
                key = f"{a}|{b}"
                pairs[key] += 1
                region_pairs[key][region] += 1
    return {
        "quelle": "Ahn et al. 2011, Sci. Rep. 1:196, Supplementary Dataset 3",
        "rezepte_gesamt": total,
        "regionen": dict(region_totals),
        "zutat": dict(counts),
        "zutat_region": {reg: dict(c) for reg, c in region_counts.items()},
        "paar": dict(pairs),
        # Regionsaufschlüsselung nur für Paare mit ≥ 5 Rezepten (Dateigröße)
        "paar_region": {k: dict(v) for k, v in region_pairs.items() if pairs[k] >= 5},
    }


# ---------------------------------------------------------------- Hauptteil
def main() -> int:
    rows = load_mapping()
    translations = load_translations()
    families = load_families()
    fdc = load_fdc()
    with (KURATIERT / "sensorik.csv").open(encoding="utf-8") as f:
        kur = {r["slug"]: {k: int(v) for k, v in r.items() if k != "slug"} for r in csv.DictReader(f)}

    compounds: dict[int, dict] = {}
    ingredients = []
    ausgeschlossen = []
    untranslated: Counter = Counter()
    recipes = load_recipes(rows)

    entities = {}
    for r in rows:
        if r["flavordb_id"] is None:
            continue  # Zutat ohne FlavorDB-Eintrag: nur Rezept-, Nährwert- und kuratierte Daten
        path = CACHE / "flavordb" / f"{r['flavordb_id']}.json"
        if not path.exists():
            print(f"! FlavorDB-Cache fehlt für {r['slug']} – zuerst fetch_flavordb.py ausführen")
            return 1
        entities[r["slug"]] = json.loads(path.read_text(encoding="utf-8"))
    kanon, isomere, vereinigt = stereo_kanon(entities)
    entities = {slug: kanonisiere(e, kanon, vereinigt) for slug, e in entities.items()}
    df = Counter(int(m["pubchem_id"]) for e in entities.values() for m in {int(x["pubchem_id"]): x for x in e.get("molecules", [])}.values())
    basisset = {cid for cid, n in df.items() if n >= BASISSET_ANTEIL * len(entities)}
    alle_molekuele = {int(m["pubchem_id"]): m for e in entities.values() for m in e.get("molecules", [])}
    literatur = load_literatur()
    # FooDB-Auszug aus import_foodb.py (optional; Archiv muss von Hand geladen werden)
    foodb_pfad = RAW / "foodb_extrakt.json"
    foodb = json.loads(foodb_pfad.read_text(encoding="utf-8")) if foodb_pfad.exists() else {"zutaten": {}, "molekuele": {}}
    foodb_zuordnung = {r["slug"] for r in csv.DictReader((PIPE / "mapping" / "foodb.csv").open(encoding="utf-8"))} if (PIPE / "mapping" / "foodb.csv").exists() else set()
    foodb["zutaten"] = {k: v for k, v in foodb["zutaten"].items() if k in foodb_zuordnung}  # nur aktuelle Zuordnungen
    for cid, m in foodb["molekuele"].items():
        alle_molekuele.setdefault(kanon.get(int(cid), int(cid)), m)
    titel_path = CACHE / "pubchem_titel.json"  # aus fetch_pubchem_namen.py (optional)
    pubchem_titel = json.loads(titel_path.read_text(encoding="utf-8")) if titel_path.exists() else {}

    for r in rows:
        ent = entities.get(r["slug"], {})
        mol_ids = []
        trig: dict[str, list[str]] = defaultdict(list)
        eigene = {int(m["pubchem_id"]) for m in ent.get("molecules", [])}
        lit = [dict(x, cid=kanon.get(x["cid"], x["cid"])) for x in literatur.get(r["slug"], [])]
        lit = [x for x in lit if x["cid"] not in eigene]
        for x in lit:
            if x["cid"] not in alle_molekuele:
                print(f"! Literatur-Stoff CID {x['cid']} ({r['slug']}) in keinem FlavorDB-Eintrag – Deskriptoren fehlen, übersprungen")
        lit = [x for x in lit if x["cid"] in alle_molekuele]
        fdb = foodb["zutaten"].get(r["slug"])
        fdb_cids = sorted({kanon.get(int(c), int(c)) for c in (fdb["cids"] if fdb else {})} - eigene - {x["cid"] for x in lit})
        for m in list(ent.get("molecules", [])) + [alle_molekuele[x["cid"]] for x in lit] + [alle_molekuele[c] for c in fdb_cids]:
            cid = int(m["pubchem_id"])
            if cid in basisset:
                continue
            if cid in TRIGEMINAL:
                tag, name = TRIGEMINAL[cid]
                trig[tag].append(name)
            desc = split_desc(m.get("flavor_profile"))
            fema = split_desc(m.get("fema_flavor_profile"))
            odor_text = (m.get("odor") or "").strip()
            all_desc = [d for d in dict.fromkeys(desc + fema) if translations.get(d) != "—"]
            try:
                mw = float(m.get("molecular_weight") or 0)
            except ValueError:
                mw = 0.0
            if not all_desc or set(all_desc) <= NUR_GESCHMACK or mw <= 0 or mw > MAX_MW:
                continue  # nicht geruchsaktiv beschrieben oder vermutlich nicht flüchtig
            mol_ids.append(cid)
            if cid not in compounds:
                for d in all_desc:
                    if d not in translations:
                        untranslated[d] += 1
                compounds[cid] = {
                    "id": cid,
                    # PubChem-Titel bevorzugt: FlavorDB nennt teils CAS-Nummern oder Datenbank-IDs als Namen
                    "name": pubchem_titel.get(str(cid)) or m.get("common_name") or m.get("iupac_name") or f"CID {cid}",
                    "deskriptoren_en": all_desc,
                    "deskriptoren_de": list(dict.fromkeys(translations.get(d, d) for d in all_desc)),
                    "familien": list(dict.fromkeys(f for d in all_desc for f in families.get(d, []))),
                    "geruch_text_en": odor_text.replace("@", "; ") if odor_text else None,
                    "fema": bool(m.get("fema_number")),
                    "mw": round(mw, 2),
                    "schwelle": min(filter(None, (pubchem_threshold(c) for c in [cid] + isomere.get(cid, []))), key=lambda t: t["ppb"], default=None),
                    # zusammengeführte Stereoisomere (PubChem-CIDs), siehe stereo_kanon()
                    "isomere": isomere.get(cid, []),
                }

        n_rezepte = recipes["zutat"].get(r["slug"], 0)
        aroma_ok = len(set(mol_ids)) >= MIN_SPEZIFISCH
        if not aroma_ok and n_rezepte < MIN_REZEPTE_OHNE_AROMA:
            ausgeschlossen.append({"slug": r["slug"], "name": r["name_de"], "grund": (f"nur {len(set(mol_ids))} spezifische Aromastoffe in FlavorDB" + (" und FooDB" if fdb else "") if ent or fdb else "kein FlavorDB-Eintrag") + f" und {n_rezepte} Rezepte"})
            continue
        k = kur[r["slug"]]
        f = fdc.get(r["slug"])
        geschmack, herkunft = {}, {}
        for g in GESCHMACK:
            geschmack[g] = round(k[g] / 3, 3)
            herkunft[g] = "kuratiert"
        if f and r["kategorie"] not in FDC_NICHT_ANWENDEN:
            if "zucker_g" in f and r["kategorie"] not in FDC_SUESSE_NICHT_ANWENDEN:
                geschmack["suess"] = level(f["zucker_g"], (1, 5, 12)) / 3
                herkunft["suess"] = "USDA FDC (Zucker gesamt)"
            if "natrium_mg" in f:
                geschmack["salzig"] = level(f["natrium_mg"], (100, 400, 1000)) / 3
                herkunft["salzig"] = "USDA FDC (Natrium)"
            if "fett_g" in f:
                geschmack["fett"] = level(f["fett_g"], (3, 10, 25)) / 3
                herkunft["fett"] = "USDA FDC (Fett gesamt)"
        geschmack = {g: round(v, 3) for g, v in geschmack.items()}

        ingredients.append({
            "slug": r["slug"],
            "name": r["name_de"],
            "synonyme": r["synonyme"],
            "kategorie": r["kategorie"],
            "flavordb": {"id": r["flavordb_id"], "name": ent.get("entity_alias_readable")} if ent else None,
            "ahn": r["ahn"],
            "aromastoffe": sorted(set(mol_ids)) if aroma_ok else [],
            "aroma_verfuegbar": aroma_ok,
            "geschmack": geschmack,
            "geschmack_herkunft": herkunft,
            "textur": {t: round(k[t] / 3, 3) for t in TEXTUR},
            "textur_herkunft": "kuratiert",
            "trigeminal_molekuele": dict(trig),
            # aus der Literatur ergänzte Aromastoffe (nicht in FlavorDB für diese Zutat), je mit Beleg
            "aromastoffe_literatur": [x for x in lit if x["cid"] in set(mol_ids)] if aroma_ok else [],
            # aus FooDB ergänzte Aromastoffe (nicht in FlavorDB für diese Zutat), siehe import_foodb.py
            **({"foodb": {"id": fdb["food"]["public_id"], "name": fdb["food"]["name"]},
                "aromastoffe_foodb": [c for c in fdb_cids if c in set(mol_ids)] if aroma_ok else []} if fdb else {}),
            "fdc": f,
            "kuratiert_roh": k,
        })

    # Hinweis auf nahezu identische Aromaprofile (FlavorDB-Kategorieprofile, z. B. bei Käse)
    for a in ingredients:
        sa = set(a["aromastoffe"])
        a["aroma_aehnlich"] = sorted(
            b["slug"] for b in ingredients
            if b is not a and sa and b["aromastoffe"]
            and len(sa & set(b["aromastoffe"])) / len(sa | set(b["aromastoffe"])) >= AEHNLICH_JACCARD
        )
    kept = {i["slug"] for i in ingredients}
    used = {c for i in ingredients for c in i["aromastoffe"]}
    compounds = {cid: c for cid, c in compounds.items() if cid in used}
    recipes["zutat"] = {k: v for k, v in recipes["zutat"].items() if k in kept}
    recipes["zutat_region"] = {reg: {k: v for k, v in c.items() if k in kept} for reg, c in recipes["zutat_region"].items()}
    recipes["paar"] = {k: v for k, v in recipes["paar"].items() if set(k.split("|")) <= kept}
    recipes["paar_region"] = {k: v for k, v in recipes["paar_region"].items() if set(k.split("|")) <= kept}
    OUT.mkdir(parents=True, exist_ok=True)
    meta = {
        "erstellt": dt.date.today().isoformat(),
        "anzahl_zutaten": len(ingredients),
        "anzahl_aromastoffe": len(compounds),
        "schwellen_verfuegbar": sum(1 for c in compounds.values() if c["schwelle"]),
        "basisset_ausgeschlossen": len(basisset),
        "zutaten_ohne_aromadaten": sorted(i["slug"] for i in ingredients if not i["aroma_verfuegbar"]),
        "ausgeschlossen": ausgeschlossen,
        "lizenz_daten": "CC BY-NC-SA 3.0 (abgeleitet aus FlavorDB und Ahn et al. 2011)",
        "quellen": [
            {"name": "FlavorDB", "zitat": "Garg N. et al. (2018) FlavorDB: a database of flavor molecules. Nucleic Acids Res. 46(D1):D1210–D1216. doi:10.1093/nar/gkx957", "url": "https://cosylab.iiitd.edu.in/flavordb/", "lizenz": "CC BY-NC-SA 3.0", "verwendung": "Aromastoffe je Zutat, Geruchsdeskriptoren"},
            {"name": "Ahn et al. 2011", "zitat": "Ahn Y.-Y., Ahnert S. E., Bagrow J. P., Barabási A.-L. (2011) Flavor network and the principles of food pairing. Sci. Rep. 1:196. doi:10.1038/srep00196", "url": "https://www.nature.com/articles/srep00196", "lizenz": "CC BY-NC-SA 3.0", "verwendung": "56 498 Rezepte (Ko-Vorkommen, PMI), Methodik der Aromaüberlappung"},
            {"name": "USDA FoodData Central, SR Legacy", "zitat": "U.S. Department of Agriculture, Agricultural Research Service (2018/2019). FoodData Central: SR Legacy.", "url": "https://fdc.nal.usda.gov/", "lizenz": "CC0 1.0 (gemeinfrei)", "verwendung": "Zucker, Natrium, Fett (Geschmacksstufen süß/salzig/Fett)"},
            {"name": "PubChem", "zitat": "Kim S. et al. PubChem 2023 update. Nucleic Acids Res. 51(D1):D1373–D1380.", "url": "https://pubchem.ncbi.nlm.nih.gov/", "lizenz": "überwiegend gemeinfrei; Quelle je Wert", "verwendung": "Stoffnamen; Geruchsschwellen, nur wenn ausdrücklich für Wasser angegeben"},
        ] + [
            {"name": f"Literatur: {x['stoff']} in {next(r['name_de'] for r in rows if r['slug'] == slug)}", "zitat": x["quelle"], "url": f"https://doi.org/{x['doi']}", "lizenz": "Zitat (Abstract)", "verwendung": "Ergänzung eines in FlavorDB fehlenden Aromastoffs"}
            for slug, xs in literatur.items() for x in xs
        ] + ([
            {"name": "FooDB", "zitat": "FooDB, Version 1.0 (2020). The Metabolomics Innovation Centre. https://foodb.ca", "url": "https://foodb.ca", "lizenz": "frei für nichtkommerzielle Nutzung mit Quellenangabe", "verwendung": "Ergänzung von Aromastoffen je Lebensmittel (nur Stoffe mit FlavorDB-Geruchsbeschreibung)"},
        ] if any(i.get("foodb") for i in ingredients) else []) + [
            {"name": "Kuratierte Sensorik", "zitat": "Eigene Einschätzung auf einer Skala 0–3 (sauer, bitter, umami, Textur, trigeminale Reize sowie süß/salzig/Fett, wo keine FDC-Daten genutzt werden).", "url": "", "lizenz": "CC BY-NC-SA 3.0", "verwendung": "als „kuratiert“ gekennzeichnet"},
        ],
    }
    write = lambda name, obj: (OUT / name).write_text(json.dumps(obj, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    # Interna für validate.py (nicht ausgeliefert): kuratierte Rohstufen
    (RAW / "build_intern.json").write_text(json.dumps({i["slug"]: i["kuratiert_roh"] for i in ingredients}), encoding="utf-8")
    for i in ingredients:
        del i["kuratiert_roh"]
    # Ausgeliefert wird nur, was die App nutzt (englische Rohtexte bleiben im FlavorDB-Cache)
    for c in compounds.values():
        c.pop("deskriptoren_en", None)
        c.pop("geruch_text_en", None)
    # Regionale Paarzahlen kompakt: Liste je Paar in der Reihenfolge von regionen_reihenfolge (App entpackt beim Laden)
    reihenfolge = sorted(recipes["regionen"])
    recipes["regionen_reihenfolge"] = reihenfolge
    recipes["paar_region_kompakt"] = {k: [v.get(r, 0) for r in reihenfolge] for k, v in recipes.pop("paar_region").items()}
    write("ingredients.json", ingredients)
    write("compounds.json", sorted(compounds.values(), key=lambda c: c["id"]))
    write("recipes.json", recipes)
    write("meta.json", meta)

    report = PIPE / "raw" / "unuebersetzte_deskriptoren.txt"
    report.write_text("\n".join(f"{d}\t{n}" for d, n in untranslated.most_common()), encoding="utf-8")
    print(f"  Basisset (unspezifisch, entfernt): {len(basisset)} Moleküle; ausgeschlossen: {len(ausgeschlossen)} Zutaten")
    print(f"✓ {len(ingredients)} Zutaten, {len(compounds)} Aromastoffe, {recipes['rezepte_gesamt']} Rezepte")
    print(f"  Geruchsschwellen verfügbar: {meta['schwellen_verfuegbar']}")
    print(f"  Unübersetzte Deskriptoren: {len(untranslated)} (siehe {report.relative_to(PIPE.parent)})")
    return 0


if __name__ == "__main__":
    sys.exit(main())
