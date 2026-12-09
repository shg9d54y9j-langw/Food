/** Entpackt die kompakte Speicherform aus recipes.json in die Struktur, mit der das Scoring rechnet. */
import type { Recipes } from '../types'

interface RecipesKompakt extends Omit<Recipes, 'paar_region'> {
  regionen_reihenfolge?: string[]
  paar_region_kompakt?: Record<string, number[]>
  paar_region?: Recipes['paar_region']
}

export function entpackeRezepte(r: RecipesKompakt): Recipes {
  if (r.paar_region) return r as Recipes
  const reihe = r.regionen_reihenfolge ?? []
  const paar_region: Recipes['paar_region'] = {}
  for (const [k, werte] of Object.entries(r.paar_region_kompakt ?? {})) {
    const o: Record<string, number> = {}
    werte.forEach((n, i) => {
      if (n > 0) o[reihe[i]] = n
    })
    paar_region[k] = o
  }
  const { paar_region_kompakt: _a, regionen_reihenfolge: _b, ...rest } = r
  return { ...rest, paar_region }
}
