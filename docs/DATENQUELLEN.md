# Datenquellen und Lizenzen (Prüfstand: 2026-12-07, Phase 0)

Legende: ✅ geprüft (Lizenztext selbst gelesen) · ⚠️ nicht abschließend geprüft · ❌ nicht nutzbar

| Quelle | Inhalt für uns | Lizenz / Bedingungen | Zugriff aus dieser Umgebung | Entscheidung |
|---|---|---|---|---|
| **FlavorDB** (Garg et al. 2018, NAR, doi:10.1093/nar/gkx957) | ~936 Lebensmittel mit Aromamolekülen, Geruchs-/Geschmacksdeskriptoren, PubChem-IDs, FEMA-Profile | ✅ Fußzeile der Website: „This work is licensed under a Creative Commons Attribution-NonCommercial-ShareAlike 3.0 Unported License“ (CC BY-NC-SA 3.0). Keine robots.txt (404), keine Nutzungsbedingungen, die automatisierten Abruf verbieten. | ✅ JSON-Endpunkt `flavordb/entities_json?id=N` erreichbar | **Hauptquelle Aroma.** Abruf nur der ~200 benötigten Einträge, gedrosselt (≤1 Anfrage/s), lokal gecacht, mit Quellenangabe. |
| **Ahn et al. 2011**, Sci. Rep. 1:196, „Flavor network and the principles of food pairing“ | Supplementary Dataset 2: Zutatenpaare mit Anzahl geteilter Verbindungen (221 777 Zeilen); Dataset 3: 56 498 Rezepte mit Küchenregion | ⚠️ Artikel erschien unter CC BY-NC-SA 3.0 (so aus der Literatur bekannt; die Artikelseite leitet auf einen Cookie-Login um und war nicht lesbar). Die Supplementary-Dateien liegen frei auf static-content.springer.com. | ✅ alle drei SI-Dateien geladen | **Hauptquelle kulinarische Evidenz (PMI)** und Kontrollgröße für Aromaüberlappung. Lizenz in Phase 1 erneut prüfen. |
| **FooDB** (Wishart Lab) | Verbindungen mit Konzentrationen (für echte OAV ideal) | ✅ (Text via pyrfume-Manifest): „freely available resource. Use and re-distribution … for commercial purposes requires explicit permission“ → nichtkommerziell frei, Zitierpflicht. | ❌ foodb.ca liefert eine Cloudflare-JavaScript-Bot-Sperre (403). Umgehen wäre gegen den Willen des Betreibers. | **Optional, Import vorbereitet.** Wer `foodb_2020_04_07_csv.tar.gz` im Browser lädt und nach `pipeline/raw/foodb/` legt, kann mit `pipeline/import_foodb.py` Aromastoffe für Zutaten in `mapping/foodb.csv` ergänzen (ohne vorhergesagte Gehalte, nur Stoffe mit FlavorDB-Gegenstück). Konzentrationen für echte OAV werden noch nicht genutzt. Im aktuellen Datensatz ist keine Zuordnung eingetragen. |
| **PubChem** (NCBI/NLM) | Geruchsbeschreibung und Geruchsschwellen (Abschnitte „Odor“, „Odor Threshold“, v. a. aus HSDB) je CID | ✅ NLM: von der US-Regierung erstellte Inhalte sind gemeinfrei; ⚠️ PubChem enthält Daten Dritter mit eigenen Bedingungen – je Datensatz die Quelle mitführen. Ratenlimit (bekannt): ≤5 Anfragen/s, ≤400/min. | ✅ erreichbar (antwortete zeitweise „ServerBusy“) | **Ergänzung**: Geruchsschwellen für die Relevanzgewichtung, mit Quellenangabe pro Wert. |
| **USDA FoodData Central** | Zucker, Natrium, Fett, Koffein je Lebensmittel (→ objektive Teile des Geschmacksprofils) | ✅ (Phase 1, fdc.nal.usda.gov/api-guide): „USDA FoodData Central data are in the public domain and they are not copyrighted. They are published under CC0 1.0 Universal“ – Bitte um Quellenangabe. | ✅ erreichbar | **Ergänzung Geschmack** (süß, salzig, Fett, Bitter-Indikator Koffein/Theobromin). |
| **pyrfume-data** (GitHub) | Aufbereitete Geruchsdeskriptoren (FlavorDB, Leffingwell, GoodScents, Flavornet …) | ✅ Repo: MIT. Die Daten selbst behalten die Lizenz der Ursprungsquelle; GoodScents/Leffingwell/Flavornet/Arctander haben eigene Beschränkungen bzw. stammen aus Scrapes. | ✅ raw.githubusercontent.com | **Nur der FlavorDB-Teil** (CC BY-NC-SA) zum Gegenprüfen. GoodScents, Leffingwell, Flavornet, Arctander: **nicht genutzt** (unklare/proprietäre Rechte). |
| **Recipe1M+** (MIT CSAIL) | 1 Mio. Rezepte | ⚠️ Seite nur per HTTP bzw. vom Proxy abgewiesen, nicht lesbar. Bekannt: Registrierung, nur nichtkommerzielle Forschung, keine Weitergabe. | ❌ | **Nicht genutzt** (Weitergabe abgeleiteter Daten unklar; Download nur nach Registrierung). Alternative: Ahn-Rezepte (oben). |
| **RecipeNLG** | 2,2 Mio. Rezepte | ⚠️ Seite nicht erreichbar (Verbindungsabbruch). Bekannt: nichtkommerziell, Zustimmung zu Bedingungen vor Download. | ❌ | **Nicht genutzt.** |

## Folgen für das Projekt

- FlavorDB und (voraussichtlich) Ahn et al. stehen unter **CC BY-NC-SA 3.0**. Die erzeugten Dateien in `public/data/` sind abgeleitete Werke und stehen daher ebenfalls unter **CC BY-NC-SA 3.0: nur nichtkommerziell, Namensnennung, Weitergabe unter gleichen Bedingungen.** Der Code kann separat (z. B. MIT) lizenziert werden.
- **Echte OAV** (Konzentration ÷ Geruchsschwelle) sind ohne Konzentrationsdaten (FooDB) nicht möglich. Wir gewichten deshalb nach Geruchsschwelle (wo vorhanden) und Spezifität; das wird in UI und README offen gesagt.
- Für **saure, bittere, umami Geschmackswerte, Textur und Teile der trigeminalen Tags** gibt es keine offene, maschinenlesbare Quelle. Diese Werte werden **kuratiert** (Fachliteratur/kulinarisches Wissen), im Datensatz mit `"herkunft": "kuratiert"` markiert und in der UI als „Kuratierte Einschätzung“ gekennzeichnet. Wo FlavorDB passende Moleküle enthält (Capsaicin, Piperin, Allylisothiocyanat, Menthol, Tannine), werden trigeminale Tags daraus abgeleitet.

## Befunde aus Phase 1

- **FlavorDB-Basisset:** 95 Moleküle (u. a. D-Milchsäure, Maltose, Hexanal) sind über 50 % aller Einträge pauschal zugeordnet –
  auch Hering, Nori oder Feldsalat haben dasselbe 88-Molekül-Profil. Das ist ein Datenbank-Artefakt (vermutlich
  übernommene Kategorie-/FooDB-Zuordnungen), keine Messung. Diese Moleküle werden für die Aromaüberlappung ignoriert.
  Gegenprobe: Die Rangkorrelation unserer geteilten Verbindungen mit Ahn et al. (Dataset 2) steigt dadurch von
  ρ = 0,08 auf ρ = 0,63 (≈ 15 000 Zutatenpaare).
- **Zutaten ohne spezifische Aromadaten** bleiben nur mit ≥ 20 Rezepten erhalten; ihre Aroma-Komponente ist als
  „nicht verfügbar“ markiert. 35 Zutaten wurden ausgeschlossen (Liste in `public/data/meta.json`).
- **Käse** teilen in FlavorDB ein weitgehend gemeinsames Profil (Jaccard bis 0,99). Exakte Dubletten wurden entfernt,
  sehr ähnliche Profile tragen das Feld `aroma_aehnlich`.
- **PubChem** antwortete während der Entwicklung überwiegend mit „ServerBusy“ (Drosselung der gemeinsam genutzten IP).
  Geruchsschwellen sind daher (noch) nicht oder nur teilweise verfügbar; siehe `meta.json → schwellen_verfuegbar`.

## Befunde aus der Verbesserungsrunde

- **PubChem-Geruchsschwellen** waren jetzt abrufbar (1 564 Stoffe, gedrosselt). Viele Angaben gelten für **Luft**
  (z. B. AIHA, ppm v/v) oder nennen kein Medium. Sie sind mit Wasserwerten nicht vergleichbar. Übernommen werden nur
  Werte, die ausdrücklich für Wasser angegeben sind und eindeutig auslesbar sind (keine Spannen oder Listen):
  **29 von 1 267** genutzten Stoffen. Alle anderen behalten die neutrale Relevanz 0,5.
- **Stoffnamen** stammen jetzt aus PubChem (Titel je CID, `fetch_pubchem_namen.py`). FlavorDB nennt teils
  CAS-Nummern oder Datenbank-IDs als Namen (z. B. Furaneol als „3658-77-3“).
- **Literatur-Ergänzung** (`pipeline/kuratiert/literatur.csv`): Fehlt ein in der Fachliteratur belegter Aromastoff
  in FlavorDB, wird er nur mit **DOI und einem wörtlichen Zitat aus dem Abstract** ergänzt. Die Abstracts wurden über die
  Europe-PMC-REST-API gelesen (www.ebi.ac.uk). Deskriptoren und Familien stammen weiter aus FlavorDB, und zwar aus einem
  anderen Eintrag, in dem der Stoff vorkommt. Derzeit sind es zwei Einträge:
  - Linalool in Erdbeere: Du et al. 2011, doi:10.1021/jf2030924 (GC-Olfaktometrie)
  - (E)-Methylcinnamat in Basilikum: Varga et al. 2017, doi:10.1016/j.indcrop.2017.09.018 (abhängig vom Chemotyp)

  Geprüft, aber nicht nötig: Furaneol (DMHF) in Erdbeere steht bereits in FlavorDB.
- **Zutaten ohne FlavorDB-Eintrag** (leere `flavordb_id`): Cayennepfeffer, Speck, Sesamöl und Schwarze Bohne. Sie sind
  häufig in den Ahn-Rezepten, haben aber keinen passenden FlavorDB-Eintrag. FlavorDB „Chili“ (833) ist ein Gericht,
  nicht die Schote. Aroma ist für sie eine markierte Datenlücke. **Schokolade** und **Chili-Schoten** bleiben außen vor:
  Für sie gibt es weder belastbare FlavorDB-Daten noch einen eigenen Rezepteintrag.
- **Stereoisomere:** FlavorDB ordnet Enantiomere uneinheitlich zu (Linalool steht unter drei CIDs). 74 Gruppen werden
  über die InChI-Konnektivität zu einem Stoff zusammengeführt (Feld `isomere`). Getrennt bleiben Formen, die FlavorDB
  völlig verschieden beschreibt (je ≥ 3 Deskriptoren, keiner gemeinsam), z. B. (+)- und (−)-Limonen.

## Erweiterung um weitere Lebensmittel

- Geprüft wurden 105 zusätzliche Lebensmittel mit eigenem FlavorDB-Eintrag (Urgetreide, seltene Früchte, Edelfische,
  Wildgeflügel, Wurzelgemüse, Käse, Spirituosen u. a.), wo vorhanden mit Rezeptnamen aus Ahn et al. und USDA-Zuordnung.
- **Aufgenommen: 30.** Die Pipeline übernimmt nur Zutaten mit genügend spezifischen Aromastoffen oder Rezeptdaten.
- **Nicht aufgenommen: 72** – fast alle aus FooDB übernommene FlavorDB-Einträge enthalten nur das unspezifische
  Basisset (0–3 spezifische Stoffe) und keine Rezepte; eine Aussage wäre nicht belastbar. Weitere 3 (Munsterkäse,
  Limabohne, Weiße Johannisbeere) hatten ein Aromaprofil, das mit einer vorhandenen Zutat identisch ist
  (FlavorDB-Sammelprofil) und wurden deshalb ebenfalls nicht übernommen.
- **Weg für weitere Lebensmittel:** Für ausgeschlossene Zutaten liefert `pipeline/import_foodb.py` Zuordnungsvorschläge
  zu FooDB-Lebensmitteln und ergänzt nach Prüfung deren Aromastoffe (Anleitung in der README unter „Weitere Zutaten
  ergänzen“). Zu erwarten ist, dass nicht jede Zutat dadurch die Hürde schafft: FlavorDB hat seine FooDB-Einträge
  bereits aus FooDB übernommen. Mehr Stoffe bringt der Import vor allem dort, wo FooDB Messwerte aus der Literatur
  führt, die FlavorDB nicht übernommen hat.
- Sensorik der neuen Zutaten (0–3): kuratierte Einschätzung, in der App als „kuratiert“ gekennzeichnet; süß, salzig und
  Fett wo möglich aus USDA FoodData Central.

