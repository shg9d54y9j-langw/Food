import type { EvidenzLabel, TeilKey } from './scoring'
import type { GeschmackKey, TexturKey } from './types'

export const TEIL_NAME: Record<TeilKey, string> = {
  aroma: 'Aroma',
  geschmack: 'Geschmack',
  textur: 'Textur & Reize',
  kulinarisch: 'Rezepte',
}

export const TEIL_ERKLAERUNG: Record<TeilKey, string> = {
  aroma: 'Gemeinsame Aromastoffe und ähnliche Duftnoten (nach Ahn et al. 2011)',
  geschmack: 'Wie sich süß, sauer, salzig, bitter, umami und Fett ergänzen',
  textur: 'Mundgefühl, Schärfe, Kühle und Adstringenz',
  kulinarisch: 'Wie oft beide in 56 498 Rezepten gemeinsam vorkommen',
}

export const GESCHMACK_NAME: Record<GeschmackKey, string> = {
  suess: 'süß',
  sauer: 'sauer',
  salzig: 'salzig',
  bitter: 'bitter',
  umami: 'umami',
  fett: 'Fett',
}

export const TEXTUR_NAME: Record<TexturKey, string> = {
  scharf: 'scharf',
  kuehlend: 'kühlend',
  adstringierend: 'adstringierend',
  knusprig: 'knusprig',
  cremig: 'cremig',
  saftig: 'saftig',
}

export const REGION_NAME: Record<string, string> = {
  NorthAmerican: 'Nordamerika',
  LatinAmerican: 'Lateinamerika',
  WesternEuropean: 'Westeuropa',
  SouthernEuropean: 'Südeuropa',
  NorthernEuropean: 'Nordeuropa',
  EasternEuropean: 'Osteuropa',
  MiddleEastern: 'Naher Osten',
  African: 'Afrika',
  SouthAsian: 'Südasien',
  SoutheastAsian: 'Südostasien',
  EastAsian: 'Ostasien',
}

export const LABEL_INFO: Record<EvidenzLabel, { kurz: string; text: string }> = {
  'Kulinarisch etabliert': { kurz: 'Etabliert', text: 'Kommt in mindestens 20 Rezepten deutlich häufiger gemeinsam vor als zufällig erwartet.' },
  'Molekular belegt': { kurz: 'Molekular', text: 'Gehört zu den 15 % der Paare mit der größten Überlappung identischer Aromastoffe.' },
  Hypothese: { kurz: 'Hypothese', text: 'Weder kulinarisch etabliert noch molekular deutlich belegt – ein Vorschlag zum Ausprobieren.' },
}

/** Stufe 0–1 → Wort (für Screenreader und Texte) */
export const stufe = (v: number) => (v >= 0.84 ? 'stark' : v >= 0.5 ? 'deutlich' : v > 0.1 ? 'leicht' : 'kaum')

export const scoreWort = (s: number) =>
  s >= 80 ? 'Hervorragend' : s >= 70 ? 'Sehr gut' : s >= 60 ? 'Gut' : s >= 45 ? 'Möglich' : 'Eher schwierig'

export const zahl = (n: number) => n.toLocaleString('de-DE')
export const prozent = (v: number) => `${Math.round(v * 100)} %`
