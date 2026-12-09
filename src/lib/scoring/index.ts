/**
 * Pairing-Engine: kombiniert Aroma (A), Geschmack (G), Textur/Trigeminal (T) und kulinarische Evidenz (K).
 *
 *   S = 100 · (0,40·A + 0,20·G + 0,15·T + 0,25·K)
 *
 * A = 0,65 · A_mol + 0,35 · A_qual
 *     A_mol  Perzentil der relevanzgewichteten Molekülüberlappung (Ahn et al. 2011)
 *     A_qual Perzentil der Ähnlichkeit der Geruchsqualität (Aromafamilien)
 * K = Perzentil der evidenzgeschrumpften NPMI unter allen Paaren mit Rezeptdaten.
 * Fehlen Aroma- oder Rezeptdaten, wird der Teil neutral mit 0,5 angesetzt und als „nicht verfügbar“ markiert
 * (statt ihn wegzulassen – das würde Paare ohne Evidenz gegenüber Paaren mit negativer Evidenz bevorzugen).
 */
import { pairKey, type Compound, type Dataset, type Ingredient } from '../types'
import { aromaScore, buildAromaModel, percentile, type AromaModel, type SharedCompound } from './aroma'
import { culinaryScore, type CulinaryResult } from './culinary'
import { cosine, familyProfile, type FamilienProfil } from './families'
import { tasteScore, type RegelErgebnis } from './taste'
import { textureScore } from './texture'

export const GEWICHTE = { aroma: 0.4, geschmack: 0.2, textur: 0.15, kulinarisch: 0.25 } as const
export const AROMA_ANTEIL_MOLEKULAR = 0.65
export const NEUTRAL = 0.5
export type TeilKey = keyof typeof GEWICHTE

export const LABEL_SCHWELLEN = {
  etabliertMinRezepte: 20,
  etabliertMinNpmi: 0.1,
  molekularMinPerzentil: 0.85,
  molekularMinGeteilt: 3,
  ueberraschungMinA: 0.8,
  ueberraschungMaxRezepte: 2,
} as const

export type EvidenzLabel = 'Kulinarisch etabliert' | 'Molekular belegt' | 'Hypothese'

export interface Teilscore {
  key: TeilKey
  /** verwendeter Wert 0…1 (bei fehlenden Daten der Neutralwert) */
  wert: number
  gewicht: number
  verfuegbar: boolean
}

export interface AromaDetail {
  wert: number
  molekular: number
  qualitaet: number
  roh: number
  kosinus: number
  geteilt: SharedCompound[]
}

export interface KulinarischDetail extends CulinaryResult {
  /** Perzentil 0…1 */
  perzentil: number
}

export interface PairResult {
  a: string
  b: string
  score: number
  teile: Record<TeilKey, Teilscore>
  aroma: AromaDetail | null
  geschmack: RegelErgebnis
  textur: RegelErgebnis
  kulinarisch: KulinarischDetail | null
  label: EvidenzLabel
  /** alle zutreffenden Evidenzarten (ein Paar kann molekular belegt UND kulinarisch etabliert sein) */
  abzeichen: EvidenzLabel[]
  ueberraschung: boolean
}

export function combine(werte: Record<TeilKey, number | null>): { score: number; teile: Record<TeilKey, Teilscore> } {
  const teile = {} as Record<TeilKey, Teilscore>
  let total = 0
  for (const k of Object.keys(GEWICHTE) as TeilKey[]) {
    const v = werte[k]
    const wert = v ?? NEUTRAL
    teile[k] = { key: k, wert, gewicht: GEWICHTE[k], verfuegbar: v != null }
    total += GEWICHTE[k] * wert
  }
  return { score: Math.round(100 * total), teile }
}

export function evidenz(
  aroma: AromaDetail | null,
  kul: KulinarischDetail | null,
): { label: EvidenzLabel; abzeichen: EvidenzLabel[]; ueberraschung: boolean } {
  const L = LABEL_SCHWELLEN
  const abzeichen: EvidenzLabel[] = []
  const etabliert = !!kul && kul.gemeinsam >= L.etabliertMinRezepte && kul.npmi > L.etabliertMinNpmi
  // „Molekular belegt“ stützt sich ausschließlich auf identische Moleküle, nicht auf Geruchsqualität
  const molekular = !!aroma && aroma.molekular >= L.molekularMinPerzentil && aroma.geteilt.length >= L.molekularMinGeteilt
  if (etabliert) abzeichen.push('Kulinarisch etabliert')
  if (molekular) abzeichen.push('Molekular belegt')
  const label: EvidenzLabel = etabliert ? 'Kulinarisch etabliert' : molekular ? 'Molekular belegt' : 'Hypothese'
  if (label === 'Hypothese') abzeichen.push('Hypothese')
  // Überraschung: hohe Aromaüberlappung, aber selten zusammen verwendet – nur wenn Rezeptdaten eine Aussage erlauben
  const ueberraschung =
    !!aroma && !!kul && aroma.wert >= L.ueberraschungMinA && (kul.gemeinsam <= L.ueberraschungMaxRezepte || kul.npmi < 0)
  return { label, abzeichen, ueberraschung }
}

export class PairingEngine {
  readonly bySlug: Map<string, Ingredient>
  readonly compoundById: Map<number, Compound>
  readonly aromaModel: AromaModel
  readonly profile = new Map<string, FamilienProfil>()
  private readonly sortedCos: Float64Array
  private readonly sortedK: Float64Array
  private readonly cache = new Map<string, PairResult>()

  constructor(readonly data: Dataset) {
    this.bySlug = new Map(data.ingredients.map((i) => [i.slug, i]))
    this.compoundById = new Map(data.compounds.map((c) => [c.id, c]))
    this.aromaModel = buildAromaModel(data.ingredients, data.compounds)
    for (const i of data.ingredients) {
      const p = familyProfile(this.aromaModel, this.compoundById, i.slug)
      if (p) this.profile.set(i.slug, p)
    }
    const cos: number[] = []
    const ks: number[] = []
    const slugs = data.ingredients.map((i) => i.slug)
    for (let x = 0; x < slugs.length; x++)
      for (let y = x + 1; y < slugs.length; y++) {
        const pa = this.profile.get(slugs[x])
        const pb = this.profile.get(slugs[y])
        if (pa && pb) cos.push(cosine(pa, pb))
        const k = culinaryScore(data.recipes, slugs[x], slugs[y])
        if (k) ks.push(k.wert)
      }
    this.sortedCos = Float64Array.from(cos).sort()
    this.sortedK = Float64Array.from(ks).sort()
  }

  private aroma(a: string, b: string): AromaDetail | null {
    const mol = aromaScore(this.aromaModel, a, b)
    const pa = this.profile.get(a)
    const pb = this.profile.get(b)
    if (!mol || !pa || !pb) return null
    const kosinus = cosine(pa, pb)
    const qualitaet = percentile(this.sortedCos, kosinus)
    return {
      wert: AROMA_ANTEIL_MOLEKULAR * mol.wert + (1 - AROMA_ANTEIL_MOLEKULAR) * qualitaet,
      molekular: mol.wert,
      qualitaet,
      roh: mol.roh,
      kosinus,
      geteilt: mol.geteilt,
    }
  }

  pair(a: string, b: string, region?: string): PairResult {
    const cacheKey = `${a}|${b}|${region ?? ''}`
    const hit = this.cache.get(cacheKey)
    if (hit) return hit
    const ia = this.bySlug.get(a)
    const ib = this.bySlug.get(b)
    if (!ia || !ib) throw new Error(`Unbekannte Zutat: ${!ia ? a : b}`)
    const aroma = this.aroma(a, b)
    const geschmack = tasteScore(ia.geschmack, ib.geschmack)
    const textur = textureScore(ia.textur, ib.textur, ia.geschmack, ib.geschmack)
    const kul = culinaryScore(this.data.recipes, a, b, region)
    // Regionale Werte nutzen die Perzentile der Gesamtdaten als Bezug
    const kulinarisch: KulinarischDetail | null = kul ? { ...kul, perzentil: percentile(this.sortedK, kul.wert) } : null
    const { score, teile } = combine({
      aroma: aroma?.wert ?? null,
      geschmack: geschmack.wert,
      textur: textur.wert,
      kulinarisch: kulinarisch?.perzentil ?? null,
    })
    const res: PairResult = { a, b, score, teile, aroma, geschmack, textur, kulinarisch, ...evidenz(aroma, kulinarisch) }
    this.cache.set(cacheKey, res)
    return res
  }

  /** Alle Partner einer Zutat, absteigend nach Score (im Überraschungs-Modus nach A·(1−K)). */
  partners(slug: string, opts: { ueberraschung?: boolean; region?: string } = {}): PairResult[] {
    const res = this.data.ingredients.filter((o) => o.slug !== slug).map((o) => this.pair(slug, o.slug, opts.region))
    if (opts.ueberraschung) return res.filter((r) => r.ueberraschung).sort((x, y) => surpriseKey(y) - surpriseKey(x))
    return res.sort((x, y) => y.score - x.score || (y.aroma?.roh ?? 0) - (x.aroma?.roh ?? 0))
  }

  /** Rang (1 = bester) eines Partners in der Liste von slug. */
  rank(slug: string, partner: string): { rang: number; von: number } {
    const list = this.partners(slug)
    return { rang: list.findIndex((r) => r.b === partner) + 1, von: list.length }
  }

  /** Anzahl geruchsaktiver Aromastoffe, die in die Überlappung eingehen */
  aromaAnzahl(slug: string): number {
    return this.aromaModel.sets.get(slug)?.size ?? 0
  }

  /** Anzahl gemeinsamer Rezepte (für Anzeige), unabhängig von Score-Berechnung. */
  gemeinsameRezepte(a: string, b: string): number {
    return this.data.recipes.paar[pairKey(a, b)] ?? 0
  }
}

export const surpriseKey = (r: PairResult) => (r.aroma?.wert ?? 0) * (1 - (r.kulinarisch?.perzentil ?? NEUTRAL))

export { aromaScore, buildAromaModel, culinaryScore, tasteScore, textureScore }
