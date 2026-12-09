# Food Pairing – wissenschaftlich fundiert

Statische Web-App (Deutsch): Ein Lebensmittel suchen und passende Partner mit einem Score von 0–100 erhalten,
inklusive ungewöhnlicher Kombinationen. Jeder Score ist aufgeschlüsselt und mit Quellen belegt.

> Hinweis: `vorrat.html` ist eine ältere, eigenständige App in diesem Repository und gehört nicht zu diesem Projekt.

## Schnellstart

```bash
# Daten (einmalig bzw. nach Änderungen an pipeline/mapping oder pipeline/kuratiert)
python3 pipeline/fetch_static.py      # Ahn et al. 2011 (SI) + USDA FDC SR Legacy
python3 pipeline/fetch_flavordb.py    # FlavorDB-Einträge, gedrosselt (≈ 15 min, gecacht)
python3 pipeline/fetch_pubchem.py     # optional: Geruchsschwellen (nur ausdrücklich in Wasser angegebene werden genutzt)
python3 pipeline/fetch_pubchem_namen.py  # optional: lesbare Stoffnamen (PubChem-Titel)
python3 pipeline/build.py             # erzeugt public/data/*.json
python3 pipeline/validate.py          # prüft Daten (Exit-Code 1 bei Fehlern, --streng: auch bei Warnungen)
```

```bash
npm install
npm run dev       # Dev-Server: http://localhost:5173
npm test          # Scoring- und Suchtests (Vitest)
npm run build     # Typprüfung + statischer Build nach dist/ (auf jedem statischen Hosting lauffähig)
```

## Die App

- **Entdecken:** große Suche mit Autovervollständigung, Tippfehler-Toleranz und Synonymen („Paradeiser“, „Marille“),
  Beispiel-Chips, „Zufällig“, Stöbern nach Kategorie, zuletzt gesuchte Zutaten.
- **Partnerliste:** Score-Ring, Kurzbegründung und Evidenz-Label je Partner; aufklappbare Aufschlüsselung;
  Umschalter „Beste Partner“ / „Überraschend“; Filter nach Evidenz und Kategorie; Rezeptdaten je Küchenregion.
- **Paar-Detail:** Aufschlüsselung, Duftradar beider Zutaten (mit Tabellenansicht), gemeinsame Aromastoffe mit
  Geruchsbeschreibungen, Tipps zu Zubereitung und Textur (aus den Modellregeln abgeleitet), Geschmack/Textur im Vergleich
  (kuratierte Werte gekennzeichnet), Küchenregionen, Vorschläge für eine dritte Zutat, Quellen, Teilen-Link.
- **Kombinieren:** zwei Zutaten vergleichen oder bis zu fünf zu einem Teller zusammenstellen. Bei drei oder mehr Zutaten:
  Gesamtwert (Mittel der Paare, zur Hälfte zum schwächsten Paar gezogen), alle Paare, Balance von Geschmack und Textur mit
  Hinweisen aus den Modellregeln (z. B. „Fett ohne Säure“), Vorschläge für die nächste Zutat und Hinweis auf das
  schwächste Glied.
- **Was habe ich da?** Bis zu 12 vorhandene Zutaten eintragen; die App findet die stimmigsten Paare, Dreier- und
  Vierergruppen daraus (vollständige Suche).
- **Zusammenfassung je Paar** in einem Satz (aus den Teilergebnissen abgeleitet) und **Datenlage**: gut, teilweise oder
  wenig belegt, mit Begründung; unsichere Paare tragen in Listen den Hinweis „wenig belastbar“.
- **Filter** nach Evidenz, Kategorie, Duftnote und Küche („nur Partner, die dort mindestens 3-mal gemeinsam vorkommen“).
- **Merkliste** für Paare und Kombinationen, **eigene Bewertungen** („Schmeckt“ / „Nicht meins“) mit Auswertung, ob der
  Score den eigenen Geschmack trifft – alles nur im Browser gespeichert und nicht Teil des Scores. **Ausgeblendete
  Zutaten**, **Methodik**-Seite, kurze **Einführung** beim ersten Besuch.
- **Offline nutzbar** (Service Worker, installierbar als Web-App).
- Hell/Dunkel (folgt dem System), mobil mit Tab-Leiste unten, Kontraste nach WCAG AA, Tastatur- und Screenreader-tauglich.
- Hash-Routing (`#/zutat/tomate`, `#/paar/tomate/basilikum`) – Links lassen sich teilen, kein Server nötig.

## Methodik

### Datengrundlage je Zutat

| Merkmal | Quelle | Kennzeichnung |
|---|---|---|
| Flüchtige Aromastoffe (PubChem-CID) mit Geruchsdeskriptoren | FlavorDB (`flavor_profile`, `fema_flavor_profile`, `odor`), Deskriptoren ins Deutsche übersetzt (`pipeline/mapping/deskriptoren_de.csv`) | Quelle FlavorDB |
| Geruchsschwelle | PubChem „Odor Threshold“, nur eindeutige Angaben in Wasser (derzeit 29 Stoffe; Luftwerte verworfen) | Wert + Quelle je Stoff, sonst `null` |
| In FlavorDB fehlende Schlüsselaromen | begutachtete Literatur, `pipeline/kuratiert/literatur.csv` (DOI + wörtliches Abstract-Zitat) | `aromastoffe_literatur`, in der App „Literatur-Ergänzung“ |
| süß / salzig / Fett | USDA FDC SR Legacy: Zucker gesamt, Natrium, Fett gesamt → Stufen 0–3 | `geschmack_herkunft` = „USDA FDC …“ |
| sauer, bitter, umami, Textur, trigeminale Reize (und süß/salzig/Fett ohne passende FDC-Daten) | eigene Einschätzung, Skala 0–3 | `"kuratiert"` – in der App als „Kuratierte Einschätzung“ ausgewiesen |
| Rezept-Ko-Vorkommen | Ahn et al. 2011, 56 498 Rezepte (Allrecipes, Epicurious, Menupan) mit Küchenregion | Quelle Ahn et al. |

Filterregeln in `pipeline/build.py`:

- Nur **geruchsaktiv beschriebene** Moleküle zählen (mindestens ein Geruchsdeskriptor, nicht nur Geschmackswörter wie „bitter“),
  Molmasse ≤ 350 g/mol als Näherung für Flüchtigkeit.
- **FlavorDB-Basisset entfernt:** Moleküle, die ≥ 50 % aller Zutaten zugeordnet sind, sind ein Datenbank-Artefakt
  (z. B. Maltose und D-Milchsäure beim Hering) und werden ignoriert. Danach korreliert unsere Zahl geteilter
  Verbindungen deutlich mit Ahn et al. (Spearman ρ ≈ 0,63 statt 0,08).
- Zutaten mit < 5 spezifischen Aromastoffen behalten nur bei ≥ 20 Rezepten einen Platz, dann ohne Aroma-Score.
- FDC-Zuckergehalt wird bei Milchprodukten, Käse, Fisch, Fleisch und Meeresfrüchten nicht als Süße gewertet
  (Laktose ist wenig süß; Süße von Meeresfrüchten stammt überwiegend von Aminosäuren). Bei Gewürzen und Kräutern
  werden FDC-Werte gar nicht genutzt, da Nährwerte je 100 g nicht der verwendeten Menge entsprechen.

### Score

**S = 100 · (0,40·A + 0,20·G + 0,15·T + 0,25·K)** – Details, Begründungen und Literatur in `docs/ARCHITEKTUR.md`
und in den Kommentaren unter `src/lib/scoring/`.

- **A Aroma** = 0,65 · molekulare Überlappung (relevanzgewichteter Ochiai-Koeffizient, Ahn et al. 2011) + 0,35 ·
  Ähnlichkeit der Geruchsqualität (13 Aromafamilien), jeweils als Perzentil über alle Paare.
- **G Geschmack** und **T Textur/Trigeminal**: regelbasierte Wechselwirkungen (z. B. Süße ↔ Säure, Umami-Synergie,
  Fett mildert Schärfe, knusprig ↔ cremig), jede Regel mit Erklärungstext.
- **K Kulinarik**: evidenzgeschrumpfte NPMI aus 56 498 Rezepten, als Perzentil; auch je Küchenregion.
- Fehlende Teile werden neutral (0,5) angesetzt und markiert. Evidenz-Labels: „Kulinarisch etabliert“ (≥ 20 Rezepte,
  NPMI > 0,1), „Molekular belegt“ (oberste 15 % molekulare Überlappung, ≥ 3 geteilte Stoffe), sonst „Hypothese“.
- Überraschungs-Modus: A ≥ 0,8 bei ≤ 2 gemeinsamen Rezepten oder negativer NPMI.

Die Tests (`npm test`) prüfen u. a., dass Klassiker hoch landen und dass der Kernbefund von Ahn et al. reproduziert wird
(Aromaüberlappung prägt nordamerikanische, aber nicht ostasiatische Rezepte).

### Darstellung nach Vorbildern der Sensorik

- **Aromarad** (Zutatenseite): 13 Duftfamilien als Blütenblätter, gruppiert in sieben Duftwelten (Frucht, Grün & Kräuter,
  Würze & Holz, Herzhaft & Erde, Blüte, Süß & Röstig, Milch & Fett) – angelehnt an das Aromarad der Weinsensorik
  (Noble et al. 1987). Blattfläche ∝ Anteil.
- **Pairing-Blume**: die acht besten Partner rund um die Zutat; näher an der Mitte = höherer Score, Ring = stärkste Duftwelt.
- **Duft-Brücke** (Paarseite): Schmetterlingsdiagramm der Duftfamilien; kräftig zur Mitte = gemeinsamer Anteil.
- **Venn-Diagramm**: geruchsaktive Stoffe nur in A, gemeinsam, nur in B.
- **Harmonie oder Kontrast**: Paare werden – wie in Kulinarik und Getränkebegleitung üblich – als Harmonie-Paar (ähnliche
  Düfte, Aroma-Teil ≥ 60), Kontrast-Paar (ausgleichende Regeln aus Geschmack/Textur ≥ 50 von 100) oder beides eingeordnet.
  Auf der Zutatenseite gibt es dafür eigene Ansichten. Die Einordnung leitet sich nur aus den Teilscores ab.
- Farben der Duftwelten: kategoriale Palette, deren Reihenfolge im Rad mit einem Palettenvalidator auf Unterscheidbarkeit
  auch bei Farbsehschwäche geprüft wurde (hell und dunkel); jede Duftwelt trägt zusätzlich eine Skizze und ihren Namen.

### Gestaltung

- Schrift: **iA Writer Quattro** (Text; Schreibmaschinen-Anmutung, aber nicht streng gleichbreit) und **IBM Plex Mono**
  (Überschriften, Zahlen), beide SIL Open Font License, selbst gehostet über Fontsource.
- Bildsprache: eigene schwarz-weiße Tuscheskizzen (SVG, `src/components/Skizze.tsx`) für Duftfamilien, Kategorien und
  Paartypen – Kontur, Schraffur und versetzter Zweitstrich, mit einem leichten Verzerrungsfilter. Keine Emojis.

### Grenzen

- Echte OAV (Konzentration ÷ Schwelle) sind nicht möglich: FlavorDB nennt keine Konzentrationen, FooDB ist hinter einer
  Bot-Sperre. Die Aromaüberlappung gewichtet daher nach Spezifität (und Geruchsschwelle, wo verfügbar).
- Stereoisomere führt FlavorDB unter verschiedenen PubChem-IDs (z. B. Linalool, (+)- und (−)-Linalool). Sie werden
  zusammengeführt (gleiche Konnektivität laut InChI), außer zwei festgelegte Formen haben je ≥ 3 Deskriptoren und keinen
  gemeinsamen (z. B. D- und L-Limonen) – dann riechen sie laut FlavorDB verschieden und bleiben getrennt.
- Die Shared-Compound-Hypothese gilt nicht universell: Ahn et al. fanden sie in nordamerikanischen und westeuropäischen
  Rezepten bestätigt, in ostasiatischen Rezepten dagegen eher gemieden.
- Kuratierte Werte sind grobe Einschätzungen (0–3) und keine Messungen.
- Die App macht keine Gesundheits- oder Allergieaussagen.

## Datenquellen und Lizenzen

| Quelle | Lizenz | Verwendung |
|---|---|---|
| FlavorDB – Garg N. et al. (2018) *Nucleic Acids Res.* 46:D1210, doi:10.1093/nar/gkx957 | CC BY-NC-SA 3.0 | Aromastoffe, Deskriptoren |
| Ahn Y.-Y. et al. (2011) *Flavor network and the principles of food pairing.* Sci. Rep. 1:196, doi:10.1038/srep00196 | CC BY-NC-SA 3.0 (Artikel; Seite nicht direkt prüfbar, siehe `docs/DATENQUELLEN.md`) | Rezepte, Methodik |
| USDA FoodData Central, SR Legacy (2018) | CC0 1.0 | Zucker, Natrium, Fett, Koffein |
| PubChem (NCBI) | überwiegend gemeinfrei, Quelle je Wert | Geruchsschwellen (optional) |
| FooDB (foodb.ca, The Metabolomics Innovation Centre), nur wenn von Hand geladen | frei für nichtkommerzielle Nutzung, Quellenangabe Pflicht | Ergänzung von Aromastoffen je Lebensmittel (optional) |

**Die Daten in `public/data/` sind abgeleitete Werke und stehen unter CC BY-NC-SA 3.0 – nur nichtkommerzielle Nutzung,
Namensnennung, Weitergabe unter gleichen Bedingungen.** Nicht genutzte Quellen und Gründe: `docs/DATENQUELLEN.md`.

## Automatische Prüfung

`.github/workflows/ci.yml` führt bei jedem Push Pipeline-Tests, Datenvalidierung, Unit-Tests und Build aus.

## Weitere Zutaten ergänzen

0. Ohne passenden FlavorDB-Eintrag `flavordb_id` leer lassen: Die Zutat erhält dann nur Rezept-, FDC- und kuratierte Daten.
1. **FlavorDB-ID finden:** `pipeline/raw/flavordb_entities.json` enthält alle 936 Einträge (`entity_id`, `entity_alias_readable`).
2. **Zeile in `pipeline/mapping/zutaten.csv`** ergänzen: `slug,name_de,synonyme(|-getrennt),kategorie,flavordb_id,ahn`.
   Für `ahn` die Zutatennamen aus `pipeline/raw/srep00196-s3.csv` verwenden (mehrere mit `|`), oder leer lassen.
3. **Optional `pipeline/mapping/fdc.csv`:** exakte FDC-Beschreibung aus `pipeline/raw/fdc_sr/food.csv`.
4. **Pflicht `pipeline/kuratiert/sensorik.csv`:** Stufen 0–3 für alle 12 Spalten. Diese Werte gelten als kuratiert und
   werden so angezeigt – bitte nur nach bestem Wissen und nicht raten.
5. `python3 pipeline/fetch_flavordb.py && python3 pipeline/build.py && python3 pipeline/validate.py`
   und Warnungen prüfen (z. B. FDC-Stufe weicht stark von der Einschätzung ab, identisches Aromaprofil, wenige Rezepte).
6. Fehlt ein in der Literatur belegter Aromastoff, ihn in `pipeline/kuratiert/literatur.csv` eintragen. Pflicht sind
   PubChem-CID, Quelle, DOI und ein **wörtliches Zitat** aus dem Abstract. Der Stoff muss in irgendeinem FlavorDB-Eintrag
   vorkommen, sonst fehlen die Deskriptoren. Kandidaten liefert `python3 pipeline/literatur_kandidaten.py <slug …>`
   (Europe PMC); das Skript übernimmt nichts automatisch – jede Zeile wird von Hand am Zitat geprüft.
7. **Mit FooDB ergänzen**, wenn FlavorDB zu wenige spezifische Aromastoffe liefert (die Zutat steht dann in
   `meta.json` unter `ausgeschlossen`). Ablauf:
   - FooDB sperrt automatisierte Abrufe, deshalb wird das Archiv nicht von der Pipeline geladen. Lade auf
     https://foodb.ca/downloads im Browser das Archiv „FooDB CSV“ (`foodb_2020_04_07_csv.tar.gz`) herunter.
   - Lege es entpackt oder als `.tar.gz` nach `pipeline/raw/foodb/`. Der Ordner ist gitignored.
   - `python3 pipeline/import_foodb.py --vorschlaege` schlägt Zuordnungen für ausgeschlossene Zutaten vor.
     `python3 pipeline/import_foodb.py --suche "<Name>"` findet einzelne FooDB-Lebensmittel.
   - Geprüfte Zeilen in `pipeline/mapping/foodb.csv` eintragen: `slug,foodb`, wobei `foodb` die FooDB-ID wie
     `FOOD00123` oder der exakte Name ist.
   - `python3 pipeline/import_foodb.py && python3 pipeline/build.py` ausführen.

   Übernommen werden nur gemessene oder aus Datenbanken belegte Verbindungen. Vorhergesagte werden verworfen. Jede
   Verbindung muss sich einem FlavorDB-Molekül zuordnen lassen, sonst fehlt die Geruchsbeschreibung. Die Zuordnung
   läuft über die FooDB-ID, die CAS-Nummer und die InChI-Konnektivität. Danach gilt dieselbe Hürde wie für FlavorDB:
   Das unspezifische Basisset zählt nicht. Die App nennt FooDB als Quelle.
8. Neue englische Deskriptoren meldet `pipeline/raw/unuebersetzte_deskriptoren.txt` → in `deskriptoren_de.csv` übersetzen
   (`—` blendet nicht aussagekräftige Wörter aus).
