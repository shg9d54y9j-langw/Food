# Food Pairing – Projektleitfaden

## Ziel
Statische Web-App (UI auf Deutsch) für wissenschaftlich fundiertes Food Pairing: Ein Lebensmittel suchen und passende
Partner mit Score 0–100 erhalten, inklusive ungewöhnlicher Kombinationen („Überraschungs-Modus“). Der Score kombiniert
Aromaüberlappung (relevanzgewichtet, nach Ahn et al. 2011), Geschmacksbalance, Textur/trigeminale Reize und
kulinarische Evidenz (PMI aus Rezepten). Jedes Paar trägt ein Evidenz-Label: „Molekular belegt“, „Kulinarisch etabliert“
oder „Hypothese“. Details: `docs/ARCHITEKTUR.md`, Quellen/Lizenzen: `docs/DATENQUELLEN.md`.

Hinweis: `vorrat.html` ist eine ältere, eigenständige App im selben Repo und gehört nicht zu diesem Projekt – nicht verändern.

## Stack
- Datenpipeline: Python 3 in `pipeline/` → statische JSON in `public/data/`
- Frontend: Vite + React + TypeScript + Tailwind CSS, kein Backend
- Tests: Vitest (Scoring, Suche), Python-Validierungsskript für Daten

## Befehle
- `npm install` – Abhängigkeiten installieren
- `npm run dev` – Dev-Server (Vite)
- `npm run build` – Typprüfung + Produktions-Build nach `dist/`
- `npm test` – Unit-Tests (Vitest)
- `python3 pipeline/build.py` – Daten laden (mit Cache) und `public/data/*.json` erzeugen
- `python3 pipeline/validate.py` – Daten auf Lücken/Unplausibles prüfen

## Regeln
- **Keine erfundenen Daten.** Jeder Wert hat eine Quelle. Kuratierte Einschätzungen werden mit `"herkunft": "kuratiert"`
  markiert und in der UI als solche gekennzeichnet. Platzhalter sind deutlich als Platzhalter zu kennzeichnen.
- **Keine Gesundheits- oder Allergieversprechen** in UI, Daten oder Doku.
- **Nichts gegen Nutzungsbedingungen scrapen.** Keine Bot-Sperren umgehen; Abrufe drosseln und cachen.
- Lizenzen beachten: Abgeleitete Daten aus FlavorDB/Ahn et al. stehen unter CC BY-NC-SA 3.0 (nichtkommerziell); Quellen
  in UI und README nennen.
- Die README enthält Methodik, Datenquellen, Lizenzen und eine Anleitung zum Ergänzen weiterer Zutaten.
- Design: warm, weich, abgerundete Ecken, viel Weißraum, Light/Dark-Mode, mobile-first, WCAG AA.
- Arbeit in Phasen; nach jeder Phase selbst prüfen, committen und eine kurze Zusammenfassung geben.
