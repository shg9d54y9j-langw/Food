/**
 * Geruchsqualität: Profil je Zutat über Aromafamilien (fruchtig, blumig, grün …).
 *
 * Jeder Aromastoff verteilt sein Gewicht w_c (Spezifität × Relevanz, siehe aroma.ts) gleichmäßig auf seine Familien.
 * Profil(i)_f = Σ_c w_c · [f ∈ Familien(c)] / |Familien(c)|, anschließend auf Summe 1 normiert.
 * Ähnlichkeit = Kosinus der beiden Profile. So zählen auch verschiedene Moleküle mit ähnlichem Geruch –
 * eine Ergänzung zur rein molekularen Überlappung, die bei Lücken in FlavorDB robuster ist.
 */
import { FAMILIEN, type Compound, type Familie } from '../types'
import type { AromaModel } from './aroma'

export type FamilienProfil = Record<Familie, number>

export function familyProfile(model: AromaModel, compoundById: Map<number, Compound>, slug: string): FamilienProfil | null {
  const set = model.sets.get(slug)
  if (!set) return null
  const p = Object.fromEntries(FAMILIEN.map((f) => [f, 0])) as FamilienProfil
  for (const c of set) {
    const fams = compoundById.get(c)?.familien ?? []
    if (fams.length === 0) continue
    const w = (model.weight.get(c) ?? 0) / fams.length
    for (const f of fams) if (f in p) p[f as Familie] += w
  }
  const sum = FAMILIEN.reduce((s, f) => s + p[f], 0)
  if (sum > 0) for (const f of FAMILIEN) p[f] /= sum
  return p
}

export function cosine(a: FamilienProfil, b: FamilienProfil): number {
  let dot = 0
  let na = 0
  let nb = 0
  for (const f of FAMILIEN) {
    dot += a[f] * b[f]
    na += a[f] * a[f]
    nb += b[f] * b[f]
  }
  return na > 0 && nb > 0 ? dot / Math.sqrt(na * nb) : 0
}
