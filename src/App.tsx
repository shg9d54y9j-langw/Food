import { useEffect, useState } from 'react'
import { Layout } from './components/Layout'
import { loadDataset } from './lib/data/load'
import { useRoute } from './lib/router'
import { PairingEngine } from './lib/scoring'
import { useTheme } from './lib/store'
import { EngineContext } from './lib/useEngine'
import { HomePage } from './pages/HomePage'
import { IngredientPage } from './pages/IngredientPage'
import { MerklistePage } from './pages/MerklistePage'
import { MethodikPage } from './pages/MethodikPage'
import { KombiPage } from './pages/KombiPage'
import { PairPage } from './pages/PairPage'
import { VorhandenPage } from './pages/VorhandenPage'

export default function App() {
  useTheme()
  const route = useRoute()
  const [engine, setEngine] = useState<PairingEngine | null>(null)
  const [fehler, setFehler] = useState<string | null>(null)

  useEffect(() => {
    loadDataset()
      .then((d) => setEngine(new PairingEngine(d)))
      .catch((e) => setFehler(String(e)))
  }, [])

  useEffect(() => {
    if (!engine) return
    const name = (s: string) => engine.bySlug.get(s)?.name ?? s
    const t =
      route.name === 'zutat'
        ? `Was passt zu ${name(route.slug)}?`
        : route.name === 'paar'
          ? `${name(route.a)} & ${name(route.b)}`
          : route.name === 'vergleich'
            ? 'Kombinieren'
            : route.name === 'vorhanden'
              ? 'Was habe ich da?'
              : route.name === 'methodik'
              ? 'Methodik & Quellen'
              : route.name === 'merkliste'
                ? 'Merkliste'
                : 'Food Pairing mit Wissenschaft'
    document.title = `${t} – Aromapaare`
  }, [route, engine])

  return (
    <Layout route={route}>
      {fehler ? (
        <div role="alert" className="rounded-3xl border border-line bg-surface p-6">
          <p className="font-bold">Die Daten konnten nicht geladen werden.</p>
          <p className="mt-1 text-sm text-ink-2">{fehler}</p>
        </div>
      ) : !engine ? (
        <Laden />
      ) : (
        <EngineContext.Provider value={engine}>
          {route.name === 'start' && <HomePage />}
          {route.name === 'zutat' && <IngredientPage key={route.slug} slug={route.slug} modus={route.modus} />}
          {route.name === 'paar' && <PairPage key={`${route.a}-${route.b}`} a={route.a} b={route.b} />}
          {route.name === 'vergleich' && <KombiPage z={route.z} />}
          {route.name === 'vorhanden' && <VorhandenPage z={route.z} />}
          {route.name === 'merkliste' && <MerklistePage />}
          {route.name === 'methodik' && <MethodikPage />}
        </EngineContext.Provider>
      )}
    </Layout>
  )
}

function Laden() {
  return (
    <div className="space-y-4" aria-busy="true" aria-live="polite">
      <span className="sr-only">Daten werden geladen …</span>
      <div className="mx-auto h-10 w-2/3 animate-pulse rounded-full bg-surface-2" />
      <div className="mx-auto h-16 w-full max-w-2xl animate-pulse rounded-full bg-surface-2" />
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-24 animate-pulse rounded-3xl bg-surface-2" />
      ))}
    </div>
  )
}
