# Architektur und Score-Formel (Entwurf Phase 0)

## Überblick

```
pipeline/ (Python 3, nur Build-Zeit)
  raw/                 Rohdaten-Cache (gitignored)
  mapping/zutaten.csv  ~200 Zutaten: deutscher Name, Synonyme, FlavorDB-ID, Ahn-Name, FDC-ID
  kuratiert/*.csv      kuratierte Geschmacks-/Textur-Tags (als solche markiert)
  fetch_*.py           Download mit Cache und Drosselung
  build.py             erzeugt public/data/*.json
  validate.py          meldet fehlende/unplausible Daten (Exit-Code ≠ 0 bei Fehlern)
        │
        ▼
public/data/ (statisch, CC BY-NC-SA 3.0)
  ingredients.json     Zutaten mit Aromastoffen (IDs), Geschmack, Textur, Herkunftsflags
  compounds.json       Verbindungen: Name, PubChem-CID, Geruchsbeschreibung, Geruchsschwelle+Quelle
  recipes.json         Rezeptstatistik: Häufigkeit je Zutat, Ko-Vorkommen je Paar (gesamt + je Küche)
  meta.json            Quellen, Lizenzen, Build-Datum
        │
        ▼
src/ (Vite + React + TypeScript + Tailwind, rein statisch)
  lib/scoring/         reine Funktionen, Vitest-getestet: aroma, taste, texture, culinary, combine, labels
  lib/search.ts        fehlertolerante Suche (Umlaute, Synonyme, Präfix, Damerau-Levenshtein)
  lib/router.ts        Hash-Router; lib/store.ts localStorage (Merkliste, zuletzt, Theme); lib/tips.ts Hinweise aus Regeln
  lib/kombi.ts         Kombination aus 3–5 Zutaten: Gesamtwert, Balance-Hinweise, Vorschläge
  pages/               Start, Zutat (Partnerliste), Paar, Kombinieren, Merkliste, Methodik
  components/          Layout, SearchBox, PartnerCard, ScoreRing, Breakdown, RadarChart (SVG), SharedCompounds,
                       TasteCompare, InfoBox, Badges
```

Scores werden im Browser aus den statischen JSON berechnet (200 Zutaten → ~20 000 Paare, < 100 ms).
Dadurch sind Formel und Gewichte testbar und transparent; nichts läuft auf einem Server.

## Score-Formel (Stand Phase 2, implementiert in `src/lib/scoring/`)

**S(a,b) = 100 · (0,40 · A + 0,20 · G + 0,15 · T + 0,25 · K)**, alle Teilscores in [0, 1].
Fehlen Aroma- oder Rezeptdaten, wird der Teil **neutral mit 0,5** angesetzt und in der UI als „nicht verfügbar“ markiert.
(Änderung gegenüber Phase 0: Renormierung hätte Paare ohne Evidenz gegenüber Paaren mit negativer Evidenz bevorzugt –
z. B. stand Comté ohne Rezeptdaten auf Platz 1 bei Erdbeere.)

### A – Aroma (nach Ahn et al. 2011, relevanzgewichtet)

**A = 0,65 · A_mol + 0,35 · A_qual**

*A_mol – molekulare Überlappung.* Nur geruchsaktive, spezifische Verbindungen (FlavorDB-Basisset entfernt).
Gewicht je Verbindung c: w_c = r_c · idf_c mit
- r_c = Relevanz aus der Geruchsschwelle in Wasser (log-skaliert auf [0,2; 1]); ohne Schwelle 0,5 – derzeit für
  1 238 von 1 267 Stoffen (PubChem nennt überwiegend Luftwerte, die nicht vergleichbar sind),
- idf_c = ln(N / df_c) (Spezifität: allgegenwärtige Stoffe zählen weniger).

A_roh = Σ_{c ∈ a∩b} w_c / √(Σ_{c∈a} w_c · Σ_{c∈b} w_c) (gewichteter Ochiai-Koeffizient); A_mol = Perzentilrang unter allen Paaren.

*A_qual – Geruchsqualität.* Jeder Stoff verteilt w_c auf seine Aromafamilien (13 Familien, Zuordnung der Deskriptoren in
`pipeline/mapping/aromafamilien.csv`); Kosinus der Familienprofile, als Perzentilrang. Ergänzt A_mol dort, wo FlavorDB
für ähnlich riechende Zutaten unterschiedliche Einzelmoleküle führt. Dieselben Profile speisen das Radar-Chart.

Ehrlicher Hinweis: Echte OAV bräuchten Konzentrationen (FooDB, derzeit gesperrt).

### G – Geschmacksbalance

Profil t = (süß, sauer, salzig, bitter, umami, Fett) ∈ [0,1].
G = clip(0,5 + Harmonie + Kontrast − Überladung, 0, 1), mit sensorisch belegten Regeln:

- Kontrast/Ausgleich: süß↔sauer, süß↔salzig, salzig unterdrückt bitter, Säure „schneidet“ Fett
- Synergie: umami + umami (Glutamat/Nukleotid-Synergie), salzig verstärkt umami
- Überladung: Summe bitter > 1,2 oder sauer > 1,2 oder salzig > 1,2 → Abzug

Jede Regel liefert einen kurzen deutschen Erklärungstext für die Aufschlüsselung.

### T – Textur und trigeminale Reize

Tags ∈ [0,1]: scharf, kühlend, adstringierend, fettig, knusprig, cremig, saftig.
T = clip(0,5 + Boni − Abzüge, 0, 1):
Fett + scharf (Fett trägt und mildert Capsaicin), Fett/cremig + adstringierend (mildert), knusprig ↔ cremig/saftig (Kontrast), kühlend ↔ scharf; Abzug für scharf+scharf und adstringierend+adstringierend.

### K – Kulinarische Evidenz (Ahn-Rezepte, 56 498 Rezepte)

NPMI(a,b) = ln(p(a,b) / (p(a)·p(b))) / −ln p(a,b), Add-k-Glättung (k = 0,5).
Konfidenz = min(1, max(n_ab, E_ab) / 3) mit E_ab = n_a·n_b/N; K_roh = 0,5 + Konfidenz · ((NPMI + 1)/2 − 0,5).
So bleibt K neutral, wenn es weder beobachtete noch erwartete gemeinsame Rezepte gibt, während häufige Zutaten,
die nie zusammen vorkommen, als Meidung zählen. **K = Perzentilrang von K_roh** unter allen Paaren mit Rezeptdaten
(NPMI streut eng; ohne Perzentil unterschied K kaum zwischen 2 284 und 100 gemeinsamen Rezepten).
Je Küchenregion abrufbar (gleicher Perzentil-Bezug).

### Evidenz-Label

- **Kulinarisch etabliert**: ≥ 20 gemeinsame Rezepte und NPMI > 0,1
- **Molekular belegt**: A_mol ≥ 0,85 (oberste 15 %, nur identische Moleküle) und ≥ 3 geteilte geruchsaktive Verbindungen (beide Abzeichen möglich)
- **Hypothese**: sonst

### Überraschungs-Modus

Paare mit A ≥ 0,80 **und** seltener gemeinsamer Verwendung (≤ 2 gemeinsame Rezepte oder NPMI < 0), nur wenn beide Zutaten Rezeptdaten haben; sortiert nach A · (1 − K).

### Plausibilitätsprüfung (Phase 2, `npm test`)

- Einheitentests je Baustein (künstliche Fixtures): Spezifität, Symmetrie, Wertebereiche, Regeln, NPMI, Schrumpfung, Labels.
- Integrationstests auf echten Daten: Tomate–Basilikum „Kulinarisch etabliert“, Score ≥ 60, oberes Drittel bei Tomate
  und obere 15 % bei Basilikum; Tomate–Mozzarella, Kakao–Vanille, Karotte–Ingwer, Kaffee–Kakao, Mango–Limette weit oben.
- **Reproduktion von Ahn et al.:** In nordamerikanischen Rezepten ist die rezeptgewichtete Aromaüberlappung deutlich
  höher als im Mittel aller Paare (0,58 vs. 0,52), in ostasiatischen nicht (0,51).
- **Erdbeere–Basilikum** landet nicht hoch: Linalool (Erdbeere) und (E)-Methylcinnamat (Basilikum) fehlten in FlavorDB und
  sind jetzt mit Literaturbeleg ergänzt. Das Paar war in den Rezepten von ≈ 2010 aber selten (8 statt ≈ 72 erwarteten).
  Der Test hält das als Hypothese fest.
