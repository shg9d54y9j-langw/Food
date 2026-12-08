/** Lädt die statischen Daten im Browser (relativ zur Seite, funktioniert auch in Unterordnern). */
import type { Dataset } from '../types'
import { entpackeRezepte } from './decode'

export async function loadDataset(): Promise<Dataset> {
  const get = async (f: string) => {
    const r = await fetch(`${import.meta.env.BASE_URL}data/${f}`)
    if (!r.ok) throw new Error(`${f}: HTTP ${r.status}`)
    return r.json()
  }
  const [ingredients, compounds, recipes, meta] = await Promise.all(
    ['ingredients.json', 'compounds.json', 'recipes.json', 'meta.json'].map(get),
  )
  return { ingredients, compounds, recipes: entpackeRezepte(recipes), meta }
}
