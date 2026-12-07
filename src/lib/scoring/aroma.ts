/**
 * Aromaüberlappung nach Ahn et al. (2011), gewichtet nach Geruchsrelevanz statt reiner Molekülanzahl.
 *
 * Gewicht je Verbindung c:  w_c = r_c · idf_c
 *   r_c   Relevanz aus der Geruchsschwelle (niedrige Schwelle = relevanter), sonst neutral 0,5
 *   idf_c ln(N / df_c): Stoffe, die in vielen Zutaten vorkommen, unterscheiden wenig
 * Roh-Überlappung (gewichteter Ochiai-/Kosinus-Koeffizient):
 *   A_roh = Σ_{c∈a∩b} w_c / √(Σ_{c∈a} w_c · Σ_{c∈b} w_c)
 * A = Perzentilrang von A_roh unter allen Paaren (macht Zutaten mit vielen bzw. wenigen bekannten Stoffen vergleichbar).
 */
import type { Compound, Ingredient } from '../types'

export const RELEVANZ_OHNE_SCHWELLE = 0.5
export const RELEVANZ_MIN = 0.2

export interface AromaModel {
  weight: Map<number, number>
  relevanz: Map<number, number>
  idf: Map<number, number>
  /** Summe der Gewichte je Zutat */
  total: Map<string, number>
  sets: Map<string, Set<number>>
  /** sortierte A_roh-Werte aller Paare (für Perzentile) */
  sortedRaw: Float64Array
}

/** Relevanz aus Geruchsschwelle (ppb): log-skaliert auf [RELEVANZ_MIN, 1]. 0,001 ppb → 1, ≥ 10 000 ppb → 0,2. */
export function relevanzAusSchwelle(ppb: number | null | undefined): number {
  if (ppb == null || !(ppb > 0)) return RELEVANZ_OHNE_SCHWELLE
  const x = (Math.log10(1e4) - Math.log10(ppb)) / (Math.log10(1e4) - Math.log10(1e-3))
  return RELEVANZ_MIN + (1 - RELEVANZ_MIN) * Math.min(1, Math.max(0, x))
}

export function buildAromaModel(ingredients: Ingredient[], compounds: Compound[]): AromaModel {
  const withAroma = ingredients.filter((i) => i.aroma_verfuegbar && i.aromastoffe.length > 0)
  const N = withAroma.length
  const df = new Map<number, number>()
  for (const i of withAroma) for (const c of i.aromastoffe) df.set(c, (df.get(c) ?? 0) + 1)
  const byId = new Map(compounds.map((c) => [c.id, c]))

  const relevanz = new Map<number, number>()
  const idf = new Map<number, number>()
  const weight = new Map<number, number>()
  for (const [c, n] of df) {
    const r = relevanzAusSchwelle(byId.get(c)?.schwelle?.ppb)
    const v = Math.log(N / n)
    relevanz.set(c, r)
    idf.set(c, v)
    weight.set(c, r * v)
  }

  const sets = new Map<string, Set<number>>()
  const total = new Map<string, number>()
  for (const i of withAroma) {
    const s = new Set(i.aromastoffe)
    sets.set(i.slug, s)
    let t = 0
    for (const c of s) t += weight.get(c) ?? 0
    total.set(i.slug, t)
  }

  const model: AromaModel = { weight, relevanz, idf, total, sets, sortedRaw: new Float64Array(0) }
  const slugs = [...sets.keys()]
  const raws: number[] = []
  for (let x = 0; x < slugs.length; x++)
    for (let y = x + 1; y < slugs.length; y++) raws.push(aromaRaw(model, slugs[x], slugs[y]) ?? 0)
  model.sortedRaw = Float64Array.from(raws).sort()
  return model
}

/** Gewichteter Ochiai-Koeffizient; null, wenn eine Zutat keine Aromadaten hat. */
export function aromaRaw(model: AromaModel, a: string, b: string): number | null {
  const sa = model.sets.get(a)
  const sb = model.sets.get(b)
  if (!sa || !sb) return null
  const [small, large] = sa.size <= sb.size ? [sa, sb] : [sb, sa]
  let shared = 0
  for (const c of small) if (large.has(c)) shared += model.weight.get(c) ?? 0
  const denom = Math.sqrt((model.total.get(a) ?? 0) * (model.total.get(b) ?? 0))
  return denom > 0 ? shared / denom : 0
}

/** Anteil der Paare mit kleinerem A_roh (0…1). Gleichstände zählen zur Hälfte. */
export function percentile(sorted: Float64Array, value: number): number {
  if (sorted.length === 0) return 0
  let lo = 0
  let hi = sorted.length
  while (lo < hi) {
    const mid = (lo + hi) >> 1
    if (sorted[mid] < value) lo = mid + 1
    else hi = mid
  }
  const below = lo
  let eqEnd = lo
  while (eqEnd < sorted.length && sorted[eqEnd] === value) eqEnd++
  return (below + (eqEnd - below) / 2) / sorted.length
}

export interface SharedCompound {
  id: number
  gewicht: number
  /** Anteil am gemeinsamen Gewicht */
  anteil: number
}

export interface AromaResult {
  roh: number
  /** Perzentil 0…1 */
  wert: number
  geteilt: SharedCompound[]
}

export function aromaScore(model: AromaModel, a: string, b: string): AromaResult | null {
  const roh = aromaRaw(model, a, b)
  if (roh == null) return null
  const sa = model.sets.get(a)!
  const sb = model.sets.get(b)!
  const geteilt: SharedCompound[] = []
  let sum = 0
  for (const c of sa)
    if (sb.has(c)) {
      const g = model.weight.get(c) ?? 0
      geteilt.push({ id: c, gewicht: g, anteil: 0 })
      sum += g
    }
  for (const s of geteilt) s.anteil = sum > 0 ? s.gewicht / sum : 0
  geteilt.sort((x, y) => y.gewicht - x.gewicht)
  return { roh, wert: percentile(model.sortedRaw, roh), geteilt }
}
