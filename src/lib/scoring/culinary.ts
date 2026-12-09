/**
 * Kulinarische Evidenz aus Rezeptdaten (Ahn et al. 2011): normierte punktweise Transinformation (NPMI).
 *
 *   PMI  = ln( p(a,b) / (p(a)·p(b)) ),   NPMI = PMI / −ln p(a,b)  ∈ [−1, 1]   (Bouma 2009)
 * Mit Add-k-Glättung (k = 0,5), damit seltene Paare nicht unendlich negativ werden.
 * K = (NPMI + 1) / 2, geschrumpft Richtung 0,5 bei geringer Evidenz:
 *   Konfidenz = min(1, max(n_ab, E_ab) / 3), E_ab = n_a·n_b / N (erwartete Anzahl).
 * So bleibt K neutral, wenn weder beobachtete noch erwartete gemeinsame Rezepte vorhanden sind,
 * während häufige Zutaten, die nie zusammen vorkommen, echte Evidenz für Meidung liefern.
 */
import { pairKey, type Recipes } from '../types'

export const GLAETTUNG_K = 0.5
export const KONFIDENZ_REZEPTE = 3

export interface CulinaryResult {
  wert: number
  npmi: number
  gemeinsam: number
  erwartet: number
  konfidenz: number
  nA: number
  nB: number
}

export function npmi(nAB: number, nA: number, nB: number, N: number, k = GLAETTUNG_K): number {
  const pab = (nAB + k) / N
  const pa = (nA + k) / N
  const pb = (nB + k) / N
  const pmi = Math.log(pab / (pa * pb))
  const v = pmi / -Math.log(pab)
  return Math.max(-1, Math.min(1, v))
}

export function culinaryFromCounts(nAB: number, nA: number, nB: number, N: number): CulinaryResult {
  const n = npmi(nAB, nA, nB, N)
  const erwartet = (nA * nB) / N
  const konfidenz = Math.min(1, Math.max(nAB, erwartet) / KONFIDENZ_REZEPTE)
  const roh = (n + 1) / 2
  return { wert: 0.5 + konfidenz * (roh - 0.5), npmi: n, gemeinsam: nAB, erwartet, konfidenz, nA, nB }
}

/** null, wenn eine der Zutaten nicht in den Rezeptdaten vorkommt (keine Aussage möglich). */
export function culinaryScore(recipes: Recipes, a: string, b: string, region?: string): CulinaryResult | null {
  const key = pairKey(a, b)
  if (region) {
    const N = recipes.regionen[region]
    const nA = recipes.zutat_region[region]?.[a] ?? 0
    const nB = recipes.zutat_region[region]?.[b] ?? 0
    if (!N || !nA || !nB) return null
    // paar_region enthält nur Paare mit ≥ 5 Rezepten insgesamt; fehlend heißt dort < 5 gesamt
    const nAB = recipes.paar_region[key]?.[region] ?? 0
    return culinaryFromCounts(nAB, nA, nB, N)
  }
  const nA = recipes.zutat[a] ?? 0
  const nB = recipes.zutat[b] ?? 0
  if (!nA || !nB) return null
  return culinaryFromCounts(recipes.paar[key] ?? 0, nA, nB, recipes.rezepte_gesamt)
}
