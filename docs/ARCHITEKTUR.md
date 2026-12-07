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
  lib/search/          fehlertolerante Suche (Normalisierung von Umlauten, Trigramm/Levenshtein, Synonyme)
  pages/               Start (Suche), Ergebnisse, Detail (Paar), Vergleich
  components/          ScoreRing, ScoreBreakdown, AromaRadar (SVG), Infobox, ThemeToggle
```

Scores werden im Browser aus den statischen JSON berechnet (200 Zutaten → ~20 000 Paare, < 100 ms).
Dadurch sind Formel und Gewichte testbar und transparent; nichts läuft auf einem Server.

## Score-Formel

**S(a,b) = 100 · (0,40 · A + 0,20 · G + 0,15 · T + 0,25 · K)**, alle Teilscores in [0, 1].
Fehlt ein Teil (z. B. keine Rezeptdaten), wird er weggelassen und die übrigen Gewichte werden renormiert; die UI zeigt das an.

### A – Aromaüberlappung (nach Ahn et al. 2011, relevanzgewichtet)

Nur geruchsaktive Verbindungen zählen (Geruchsdeskriptor vorhanden; nichtflüchtige wie Thiamin werden ausgeschlossen).
Gewicht je Verbindung c:

- Relevanz r_c aus der Geruchsschwelle OT (PubChem/HSDB, mit Quelle): r_c = Normierung von log10(1/OT) auf [0,2, 1]. Ohne Schwelle: r_c = 0,5 (gekennzeichnet).
- Spezifität idf_c = ln(N / df_c): allgegenwärtige Stoffe (z. B. Ethanol, Hexanal) zählen weniger.
- w_c = r_c · idf_c

Roh-Überlappung (gewichteter Ochiai-/Kosinus-Koeffizient):
A_roh = Σ_{c ∈ a∩b} w_c / √(Σ_{c∈a} w_c · Σ_{c∈b} w_c)

A = Perzentilrang von A_roh unter allen Paaren (macht Werte vergleichbar, da Zutaten sehr unterschiedlich viele bekannte Moleküle haben).
Ehrlicher Hinweis: Echte OAV bräuchten Konzentrationen (FooDB, derzeit gesperrt); die Schwelle ist ein Näherungswert.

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

NPMI(a,b) = ln(p(a,b) / (p(a)·p(b))) / −ln p(a,b), mit Add-k-Glättung.
K = (NPMI + 1) / 2, mit Konfidenz: bei < 3 gemeinsamen Rezepten wird K Richtung 0,5 geschrumpft (Bayes-Shrinkage).
Zusätzlich je Küchenregion (Nordamerika, Westeuropa, Ostasien …) verfügbar – zeigt, dass die Shared-Compound-Hypothese regional unterschiedlich gilt.

### Evidenz-Label

- **Kulinarisch etabliert**: ≥ 20 gemeinsame Rezepte und NPMI > 0,1
- **Molekular belegt**: A ≥ 0,85 (oberste 15 %) und ≥ 3 geteilte geruchsaktive Verbindungen (sofern nicht schon etabliert; beide Abzeichen möglich)
- **Hypothese**: sonst

### Überraschungs-Modus

Paare mit A ≥ 0,80 **und** seltener gemeinsamer Verwendung (≤ 2 gemeinsame Rezepte oder NPMI < 0), sortiert nach A · (1 − K).

### Plausibilitätsprüfung (Phase 2)

Tests prüfen u. a., dass Tomate–Basilikum und Erdbeere–Basilikum im oberen Bereich der Partnerliste der jeweiligen Zutat landen
und dass Teilscores, Labels und Renormierung bei fehlenden Daten korrekt sind.
