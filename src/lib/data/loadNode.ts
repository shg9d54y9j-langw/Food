/** Lädt den Datensatz aus public/data im Node-Kontext (Tests, Skripte). */
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import type { Dataset } from '../types'
import { entpackeRezepte } from './decode'

const dir = join(dirname(fileURLToPath(import.meta.url)), '../../../public/data')
const read = (f: string) => JSON.parse(readFileSync(join(dir, f), 'utf-8'))

export function loadDatasetNode(): Dataset {
  return {
    ingredients: read('ingredients.json'),
    compounds: read('compounds.json'),
    recipes: entpackeRezepte(read('recipes.json')),
    meta: read('meta.json'),
  }
}
