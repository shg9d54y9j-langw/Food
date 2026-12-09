"""Prüft public/data/*.json auf fehlende oder unplausible Daten.

Ausgabe: FEHLER (Exit-Code 1), WARNUNG und INFO. Aufruf: python3 pipeline/validate.py [--streng]
--streng: Warnungen zählen ebenfalls als Fehler.
"""
from __future__ import annotations

import json
import math
import sys
from collections import Counter, defaultdict

from common import OUT, RAW

MIN_AROMA_FEHLER = 5
MIN_AROMA_WARNUNG = 15
MIN_REZEPTE = 5

fehler: list[str] = []
warnungen: list[str] = []
infos: list[str] = []


_ip = RAW / "build_intern.json"  # von build.py: kuratierte Rohstufen (nicht ausgeliefert)
intern: dict = json.loads(_ip.read_text(encoding="utf-8")) if _ip.exists() else {}


def load(name: str):
    path = OUT / name
    if not path.exists():
        fehler.append(f"{name} fehlt – zuerst pipeline/build.py ausführen")
        return None
    return json.loads(path.read_text(encoding="utf-8"))


def norm(s: str) -> str:
    return s.lower().replace("ä", "ae").replace("ö", "oe").replace("ü", "ue").replace("ß", "ss").strip()


def main() -> int:
    ingredients = load("ingredients.json")
    compounds = load("compounds.json")
    recipes = load("recipes.json")
    meta = load("meta.json")
    if fehler:
        return report()

    comp_ids = {c["id"] for c in compounds}
    slugs = Counter(i["slug"] for i in ingredients)
    for s, n in slugs.items():
        if n > 1:
            fehler.append(f"Slug doppelt: {s}")

    # Namens-/Synonym-Kollisionen (würden die Suche mehrdeutig machen)
    names: dict[str, list[str]] = defaultdict(list)
    for i in ingredients:
        for n in [i["name"], *i["synonyme"]]:
            names[norm(n)].append(i["slug"])
    for n, owners in names.items():
        if len(set(owners)) > 1:
            warnungen.append(f"Name/Synonym „{n}“ gehört zu mehreren Zutaten: {sorted(set(owners))}")

    ahn_vocab: set[str] = set()
    with (RAW / "srep00196-s3.csv").open(encoding="utf-8") as f:
        for line in f:
            if not line.startswith("#") and line.strip():
                ahn_vocab.update(line.strip().split(",")[1:])

    aroma_sets = {}
    neutral: list[str] = []
    trig_hinweise: list[str] = []
    aehnlich: list[str] = []
    for i in ingredients:
        s, n = i["slug"], len(i["aromastoffe"])
        aroma_sets[s] = frozenset(i["aromastoffe"])
        if not i["aroma_verfuegbar"]:
            warnungen.append(f"{s}: keine spezifischen Aromadaten in FlavorDB – Aroma-Score entfällt ({recipes['zutat'].get(s, 0)} Rezepte)")
        elif n < MIN_AROMA_FEHLER:
            fehler.append(f"{s}: nur {n} geruchsaktive Aromastoffe")
        elif n < MIN_AROMA_WARNUNG:
            warnungen.append(f"{s}: nur {n} geruchsaktive Aromastoffe (Aromaüberlappung wenig belastbar)")
        missing = [c for c in i["aromastoffe"] if c not in comp_ids]
        if missing:
            fehler.append(f"{s}: {len(missing)} Aromastoff-IDs ohne Eintrag in compounds.json")

        for a in i["ahn"]:
            if a not in ahn_vocab:
                fehler.append(f"{s}: Ahn-Name „{a}“ kommt in den Rezepten nicht vor")
        if not i["ahn"]:
            warnungen.append(f"{s}: keine Rezeptzuordnung – kulinarische Evidenz fehlt")
        elif recipes["zutat"].get(s, 0) < MIN_REZEPTE:
            warnungen.append(f"{s}: nur {recipes['zutat'].get(s, 0)} Rezepte – PMI unsicher")

        for block in ("geschmack", "textur"):
            for k, v in i[block].items():
                if not (0 <= v <= 1):
                    fehler.append(f"{s}: {block}.{k}={v} außerhalb [0,1]")
        if all(v == 0 for v in i["geschmack"].values()):
            neutral.append(s)

        # FDC gegen kuratierte Einschätzung (Plausibilität beider Seiten)
        roh = intern.get(s) or {k: round(v * 3) for k, v in {**i["geschmack"], **i["textur"]}.items()}
        for g, src in i["geschmack_herkunft"].items():
            if src.startswith("USDA"):
                fdc_level = round(i["geschmack"][g] * 3)
                if abs(fdc_level - roh[g]) >= 2:
                    warnungen.append(f"{s}: {g} laut FDC Stufe {fdc_level}, kuratiert {roh[g]} – prüfen")
        f = i.get("fdc") or {}
        if (f.get("koffein_mg", 0) > 5 or f.get("theobromin_mg", 0) > 50) and roh["bitter"] == 0:
            warnungen.append(f"{s}: Koffein/Theobromin laut FDC, aber bitter=0")

        # FlavorDB nennt Vorkommen, keine Konzentration: Spuren von Menthol/Cineol machen nichts „kühlend“.
        for tag, mols in i["trigeminal_molekuele"].items():
            if roh[tag] == 0:
                trig_hinweise.append(f"{s}:{tag}")
        if i.get("aroma_aehnlich") and len(i["aroma_aehnlich"]) >= 1:
            aehnlich.append(s)

    # Identische Aromaprofile deuten auf generische Kategorieprofile in FlavorDB hin
    groups: dict[frozenset, list[str]] = defaultdict(list)
    for s, st in aroma_sets.items():
        if st:
            groups[st].append(s)
    for st, members in groups.items():
        if len(members) > 1:
            warnungen.append(f"Identisches Aromaprofil ({len(st)} Stoffe): {members}")

    # Gegenprobe zu Ahn et al.: geteilte Verbindungen (Dataset 2) vs. unsere Zählung
    ahn_shared = {}
    with (RAW / "srep00196-s2.csv").open(encoding="utf-8") as f:
        for line in f:
            if line.startswith("#") or not line.strip():
                continue
            a, b, n = line.strip().split(",")
            ahn_shared[frozenset((a, b))] = int(n)
    first_ahn = {i["slug"]: i["ahn"][0] for i in ingredients if i["ahn"] and i["aroma_verfuegbar"]}
    xs, ys = [], []
    sl = list(first_ahn)
    for x in range(len(sl)):
        for y in range(x + 1, len(sl)):
            key = frozenset((first_ahn[sl[x]], first_ahn[sl[y]]))
            if key in ahn_shared:
                xs.append(ahn_shared[key])
                ys.append(len(aroma_sets[sl[x]] & aroma_sets[sl[y]]))
    if len(xs) > 10:
        r = spearman(xs, ys)
        infos.append(f"Gegenprobe Ahn et al.: Spearman ρ = {r:.2f} zwischen Ahns und unseren geteilten Verbindungen ({len(xs)} Paare)")
        if r < 0.3:
            warnungen.append("Geringe Übereinstimmung mit Ahn et al. bei geteilten Verbindungen – Mapping prüfen")

    if neutral:
        infos.append(f"Geschmacksprofil komplett 0 (neutral, kuratiert bestätigen): {', '.join(neutral)}")
    if trig_hinweise:
        infos.append(f"Trigeminales Molekül in FlavorDB, Tag kuratiert 0 (Konzentration unbekannt): {', '.join(trig_hinweise)}")
    if aehnlich:
        warnungen.append(f"Aromaprofil nahezu identisch mit anderer Zutat (Jaccard ≥ 0,9; als Hinweis in den Daten): {', '.join(aehnlich)}")
    unue = RAW / "unuebersetzte_deskriptoren.txt"
    untranslated = len([z for z in unue.read_text(encoding="utf-8").splitlines() if z.strip()]) if unue.exists() else 0
    infos.append(f"{len(ingredients)} Zutaten, {len(compounds)} Aromastoffe, {recipes['rezepte_gesamt']} Rezepte")
    infos.append(f"Unspezifisches FlavorDB-Basisset entfernt: {meta['basisset_ausgeschlossen']} Moleküle")
    for a in meta["ausgeschlossen"]:
        infos.append(f"Ausgeschlossen: {a['name']} ({a['grund']})")
    infos.append(f"Geruchsschwellen verfügbar für {meta['schwellen_verfuegbar']} von {len(compounds)} Aromastoffen")
    infos.append(f"Aromastoffe ohne deutsche Deskriptoren: {untranslated}")
    kur_only = sum(1 for i in ingredients if not i.get("fdc"))
    infos.append(f"Zutaten ohne FDC-Nährwerte (Geschmack komplett kuratiert): {kur_only}")
    return report()


def spearman(xs: list[float], ys: list[float]) -> float:
    def ranks(v):
        order = sorted(range(len(v)), key=lambda i: v[i])
        r = [0.0] * len(v)
        i = 0
        while i < len(v):
            j = i
            while j + 1 < len(v) and v[order[j + 1]] == v[order[i]]:
                j += 1
            for k in range(i, j + 1):
                r[order[k]] = (i + j) / 2
            i = j + 1
        return r
    rx, ry = ranks(xs), ranks(ys)
    mx, my = sum(rx) / len(rx), sum(ry) / len(ry)
    cov = sum((a - mx) * (b - my) for a, b in zip(rx, ry))
    sx = math.sqrt(sum((a - mx) ** 2 for a in rx))
    sy = math.sqrt(sum((b - my) ** 2 for b in ry))
    return cov / (sx * sy) if sx and sy else 0.0


def report() -> int:
    for m in infos:
        print(f"INFO     {m}")
    for m in warnungen:
        print(f"WARNUNG  {m}")
    for m in fehler:
        print(f"FEHLER   {m}")
    streng = "--streng" in sys.argv
    print(f"\n{len(fehler)} Fehler, {len(warnungen)} Warnungen")
    return 1 if fehler or (streng and warnungen) else 0


if __name__ == "__main__":
    sys.exit(main())
