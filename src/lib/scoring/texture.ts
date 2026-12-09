/**
 * Textur und trigeminale Reize (Schärfe, Kühle, Adstringenz, Fett, Knusprigkeit, Cremigkeit, Saftigkeit).
 *
 * T = clamp(0,5 + Σ Beiträge, 0, 1).
 * - Fett/Cremigkeit mildert Capsaicin-Schärfe (lipophil; Nolden, Lenart & Hayes 2019, Physiol. Behav. 208:112557:
 *   Milch reduziert das Brennen) und Adstringenz (Fett/Proteine binden Polyphenole).
 * - Kühlende Stoffe (Menthol, TRPM8) kontrastieren Schärfe (TRPV1).
 * - Texturkontrast (knusprig ↔ cremig/saftig) steigert die Attraktivität („dynamic contrast“,
 *   Hyde & Witherly 1993, Appetite 21:1–16).
 * - Abzüge für Häufung von Schärfe oder Adstringenz und für einförmige Textur.
 */
import type { TexturKey } from '../types'
import { clamp01, type Beitrag, type Profil, type RegelErgebnis } from './taste'

export type Textur = Record<TexturKey, number>

const c2 = (x1: number, y2: number, x2: number, y1: number) => Math.min(x1, y2) + Math.min(x2, y1)

export function textureScore(ta: Textur, tb: Textur, ga: Profil, gb: Profil): RegelErgebnis {
  const beitraege: Beitrag[] = []
  const add = (text: string, delta: number) => {
    if (Math.abs(delta) >= 0.005) beitraege.push({ text, delta })
  }
  const fettA = Math.max(ga.fett, ta.cremig)
  const fettB = Math.max(gb.fett, tb.cremig)

  add('Fett und Cremigkeit mildern Schärfe', 0.25 * c2(fettA, tb.scharf, fettB, ta.scharf))
  add('Fett mildert Adstringenz', 0.15 * c2(fettA, tb.adstringierend, fettB, ta.adstringierend))
  add('Kühle kontrastiert Schärfe', 0.15 * c2(ta.kuehlend, tb.scharf, tb.kuehlend, ta.scharf))
  add('Knusprig trifft cremig', 0.2 * c2(ta.knusprig, tb.cremig, tb.knusprig, ta.cremig))
  add('Knusprig trifft saftig', 0.1 * c2(ta.knusprig, tb.saftig, tb.knusprig, ta.saftig))
  add('Saftigkeit lockert Cremiges auf', 0.05 * c2(ta.saftig, tb.cremig, tb.saftig, ta.cremig))

  const sumScharf = ta.scharf + tb.scharf
  if (sumScharf > 1.34) add('Doppelte Schärfe', -0.4 * (sumScharf - 1.34))
  const sumAdstr = ta.adstringierend + tb.adstringierend
  if (sumAdstr > 1.0) add('Doppelte Adstringenz', -0.4 * (sumAdstr - 1.0))
  add('Einförmig cremig', -0.1 * Math.min(ta.cremig, tb.cremig))

  const wert = clamp01(0.5 + beitraege.reduce((s, x) => s + x.delta, 0))
  beitraege.sort((x, y) => Math.abs(y.delta) - Math.abs(x.delta))
  return { wert, beitraege }
}
