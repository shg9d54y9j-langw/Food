/** Testhilfen: minimale, künstliche Datensätze (keine echten Messwerte). */
import type { Compound, Ingredient } from '../types'

const nullProfil = { suess: 0, sauer: 0, salzig: 0, bitter: 0, umami: 0, fett: 0 }
const nullTextur = { scharf: 0, kuehlend: 0, adstringierend: 0, knusprig: 0, cremig: 0, saftig: 0 }

export function fixtureIngredient(slug: string, aromastoffe: number[], aroma = true): Ingredient {
  return {
    slug,
    name: slug,
    synonyme: [],
    kategorie: 'Test',
    flavordb: { id: 0, name: slug },
    ahn: [],
    aromastoffe,
    aroma_verfuegbar: aroma,
    geschmack: { ...nullProfil },
    geschmack_herkunft: { suess: 'kuratiert', sauer: 'kuratiert', salzig: 'kuratiert', bitter: 'kuratiert', umami: 'kuratiert', fett: 'kuratiert' },
    textur: { ...nullTextur },
    textur_herkunft: 'kuratiert',
    trigeminal_molekuele: {},
    fdc: null,
  }
}

export function fixtureCompounds(ids: number[], familien: Record<number, string[]> = {}): Compound[] {
  return ids.map((id) => ({
    id,
    name: `Stoff ${id}`,
    deskriptoren_en: [],
    deskriptoren_de: [],
    familien: familien[id] ?? [],
    geruch_text_en: null,
    fema: false,
    mw: 100,
    schwelle: null,
  }))
}

export const profil = (p: Partial<typeof nullProfil>) => ({ ...nullProfil, ...p })
export const textur = (t: Partial<typeof nullTextur>) => ({ ...nullTextur, ...t })
