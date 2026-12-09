import { useMemo } from 'react'
import { EvidenzBadge } from '../components/Badges'
import { IconHeart, IconPlus, IconSwap, IconX } from '../components/Icons'
import { ScoreRing } from '../components/ScoreRing'
import { SearchBox } from '../components/SearchBox'
import { GESCHMACK_NAME, TEXTUR_NAME, scoreWort } from '../lib/format'
import { kombi, vorschlaege } from '../lib/kombi'
import { href, MAX_KOMBI, navigate } from '../lib/router'
import { useAusgeblendet, useKombis } from '../lib/store'
import { GESCHMACK, TEXTUR } from '../lib/types'
import { useEngine } from '../lib/useEngine'
import { PairView } from './PairPage'

const BEISPIELE: string[][] = [
  ['erdbeere', 'basilikum'],
  ['tomate', 'mozzarella', 'basilikum'],
  ['kakao', 'kaffee', 'orange'],
  ['lachs', 'dill', 'zitrone', 'gurke'],
]

/** Kombinieren: 2 Zutaten → Paar-Detail, 3–5 → Bewertung der Kombination. */
export function KombiPage({ z }: { z: string[] }) {
  const engine = useEngine()
  const { liste: versteckt } = useAusgeblendet()
  const zs = z.filter((s) => engine.bySlug.has(s))
  const setze = (n: string[]) => navigate({ name: 'vergleich', z: n })
  const name = (s: string) => engine.bySlug.get(s)!.name

  const partner = useMemo(
    () => (zs.length === 1 ? engine.partners(zs[0]).filter((r) => !versteckt.includes(r.b)).slice(0, 6) : []),
    [engine, zs, versteckt],
  )

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Kombinieren</h1>
        <p className="mt-1 text-ink-2">
          Zwei Zutaten vergleichen oder bis zu {MAX_KOMBI} zu einem Teller zusammenstellen. Du hast schon Zutaten da?{' '}
          <a href={href({ name: 'vorhanden', z: zs })} className="font-semibold text-accent underline underline-offset-2">Was habe ich da?</a>
        </p>
      </header>

      <div className="rounded-[2rem] border border-line bg-surface p-4 shadow-soft sm:p-5">
        <ul className="flex flex-wrap items-center gap-2" aria-label="Gewählte Zutaten">
          {zs.map((s, i) => (
            <li key={s} className="flex items-center gap-2 rounded-full bg-surface-2 py-1.5 pr-1.5 pl-4 font-semibold">
              {zs.length === 2 && <span className={`h-2 w-5 rounded-full ${i === 0 ? 'bg-series-a' : 'border-2 border-dashed border-series-b'}`} aria-hidden />}
              {name(s)}
              <button type="button" onClick={() => setze(zs.filter((x) => x !== s))} className="rounded-full p-1.5 text-ink-3 hover:bg-surface-3" aria-label={`${name(s)} entfernen`}>
                <IconX width={16} height={16} />
              </button>
            </li>
          ))}
          {zs.length === 2 && (
            <li>
              <button type="button" onClick={() => setze([zs[1], zs[0]])} className="rounded-full p-2.5 text-ink-2 hover:bg-surface-2" aria-label="Reihenfolge tauschen">
                <IconSwap width={18} height={18} />
              </button>
            </li>
          )}
        </ul>
        {zs.length < MAX_KOMBI && (
          <div className={zs.length ? 'mt-3' : ''}>
            <SearchBox
              label={zs.length ? 'Zutat hinzufügen' : 'Erste Zutat wählen'}
              placeholder={zs.length === 0 ? 'Erste Zutat …' : zs.length === 1 ? 'Zweite Zutat …' : 'Weitere Zutat hinzufügen …'}
              onSelect={(s) => setze([...zs, s])}
              exclude={zs}
            />
          </div>
        )}
      </div>

      {zs.length === 0 && (
        <div className="rounded-3xl border border-dashed border-line p-6 text-center">
          <p className="mb-3 text-ink-2">Oder mit einem Beispiel starten:</p>
          <div className="flex flex-wrap justify-center gap-2">
            {BEISPIELE.filter((b) => b.every((s) => engine.bySlug.has(s))).map((b) => (
              <a key={b.join()} href={href({ name: 'vergleich', z: b })} className="rounded-full bg-surface-2 px-4 py-2 text-sm font-semibold hover:bg-accent-soft hover:text-accent">
                {b.map(name).join(' + ')}
              </a>
            ))}
          </div>
        </div>
      )}

      {zs.length === 1 && (
        <section className="rounded-[2rem] border border-line bg-surface p-5 sm:p-7">
          <h2 className="text-xl font-bold">Beste Partner für {name(zs[0])}</h2>
          <p className="mt-1 text-sm text-ink-2">Antippen zum Hinzufügen – oder oben frei suchen.</p>
          <Vorschlagsliste items={partner.map((r) => ({ slug: r.b, min: r.score }))} onAdd={(s) => setze([...zs, s])} />
        </section>
      )}

      {zs.length === 2 && <PairView a={zs[0]} b={zs[1]} />}
      {zs.length >= 3 && <KombiView z={zs} onSetze={setze} versteckt={versteckt} />}
    </div>
  )
}

function KombiView({ z, onSetze, versteckt }: { z: string[]; onSetze: (z: string[]) => void; versteckt: string[] }) {
  const engine = useEngine()
  const k = useMemo(() => kombi(engine, z), [engine, z])
  const vs = useMemo(() => (z.length < MAX_KOMBI ? vorschlaege(engine, z, k.hinweise, versteckt) : []), [engine, z, k, versteckt])
  const ohne = useMemo(
    () =>
      z
        .map((s) => ({ s, score: kombi(engine, z.filter((x) => x !== s)).score }))
        .sort((a, b) => b.score - a.score)[0],
    [engine, z],
  )
  const name = (s: string) => engine.bySlug.get(s)!.name
  const kombis = useKombis()
  const gemerkt = kombis.hat(z)

  return (
    <div className="space-y-6">
      <section className="rounded-[2rem] border border-line bg-surface p-6 shadow-soft sm:p-8">
        <div className="flex flex-col items-center gap-6 text-center sm:flex-row sm:text-left">
          <ScoreRing score={k.score} size={128} />
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight text-balance sm:text-3xl">{z.map(name).join(' + ')}</h2>
            <p className="mt-2 text-ink-2">
              {scoreWort(k.score)}: Die {k.paare.length} Paare erreichen im Mittel {Math.round(k.mittel)}. Das schwächste Paar ist{' '}
              <a className="font-semibold text-ink underline decoration-line underline-offset-4 hover:text-accent" href={href({ name: 'paar', a: k.schwaechstes.a, b: k.schwaechstes.b })}>
                {name(k.schwaechstes.a)} & {name(k.schwaechstes.b)}
              </a>{' '}
              mit {k.schwaechstes.score}.
            </p>
            <p className="mt-2 text-xs text-ink-3">Gesamtwert = Mittel aus Durchschnitt und schwächstem Paar – ein unpassendes Paar fällt so deutlich ins Gewicht.</p>
            <button type="button" onClick={() => kombis.umschalten(z)} aria-pressed={gemerkt} className={`mt-4 inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold ${gemerkt ? 'bg-accent text-accent-ink' : 'bg-accent-soft text-accent'}`}>
              <IconHeart filled={gemerkt} width={18} height={18} /> {gemerkt ? 'Kombination gemerkt' : 'Kombination merken'}
            </button>
          </div>
        </div>
        {ohne.score > k.score + 2 && (
          <p className="mt-5 flex flex-wrap items-center gap-2 rounded-2xl bg-surface-2 px-4 py-3 text-sm">
            Ohne <b>{name(ohne.s)}</b> stiege der Wert auf {ohne.score}.
            <button type="button" onClick={() => onSetze(z.filter((x) => x !== ohne.s))} className="rounded-full border border-line bg-surface px-3 py-1 font-semibold hover:bg-surface-3">
              Entfernen
            </button>
          </p>
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="min-w-0 rounded-[2rem] border border-line bg-surface p-5 sm:p-7">
          <h2 className="text-xl font-bold">Alle Paare</h2>
          <ul className="mt-4 divide-y divide-line">
            {k.paare.map((r) => (
              <li key={r.a + r.b}>
                <a href={href({ name: 'paar', a: r.a, b: r.b })} className="flex items-center gap-3 py-2.5 hover:text-accent">
                  <ScoreRing score={r.score} size={44} />
                  <span className="min-w-0 flex-1 truncate font-semibold">{name(r.a)} & {name(r.b)}</span>
                  <EvidenzBadge label={r.label} kurz />
                </a>
              </li>
            ))}
          </ul>
        </section>

        <section className="min-w-0 rounded-[2rem] border border-line bg-surface p-5 sm:p-7">
          <h2 className="text-xl font-bold">Balance auf dem Teller</h2>
          <p className="mt-1 text-sm text-ink-2">Stärkste Ausprägung je Eigenschaft unter den Zutaten (Skala 0–3).</p>
          <div className="mt-4 grid grid-cols-1 gap-x-6 gap-y-2 text-sm min-[420px]:grid-cols-2">
            {[...GESCHMACK.map((g) => [GESCHMACK_NAME[g], k.geschmack[g]] as const), ...TEXTUR.map((t) => [TEXTUR_NAME[t], k.textur[t]] as const)].map(([n, v]) => (
              <div key={n} className="flex items-center gap-2" aria-label={`${n}: ${Math.round(v * 3)} von 3`}>
                <span className="w-24 shrink-0 truncate">{n}</span>
                <span className="flex h-2 flex-1 gap-0.5" aria-hidden>
                  {[1, 2, 3].map((s) => <span key={s} className={`flex-1 rounded-full ${s <= Math.round(v * 3) ? 'bg-accent' : 'bg-surface-3'}`} />)}
                </span>
              </div>
            ))}
          </div>
          <ul className="mt-5 space-y-2">
            {k.hinweise.length === 0 ? (
              <li className="rounded-2xl bg-ok-soft px-4 py-3 text-sm text-ok">Keine offensichtliche Lücke in Geschmack und Textur.</li>
            ) : (
              k.hinweise.map((h) => (
                <li key={h.titel} className="rounded-2xl bg-surface-2 px-4 py-3 text-sm">
                  <b>{h.titel}.</b> <span className="text-ink-2">{h.text}</span>
                </li>
              ))
            )}
          </ul>
          <p className="mt-3 text-xs text-ink-3">Abgeleitet aus den Regeln des Geschmacks- und Texturmodells; teils kuratierte Werte.</p>
        </section>
      </div>

      {vs.length > 0 && (
        <section className="rounded-[2rem] border border-line bg-surface p-5 sm:p-7">
          <h2 className="text-xl font-bold">Was noch dazu passt</h2>
          <p className="mt-1 text-sm text-ink-2">Zahl: schwächster Score der Zutat zu allen bisherigen. Bevorzugt werden Zutaten, die eine Lücke schließen.</p>
          <Vorschlagsliste items={vs} onAdd={(s) => onSetze([...z, s])} />
        </section>
      )}
    </div>
  )
}

function Vorschlagsliste({ items, onAdd }: { items: { slug: string; min: number; behebt?: string }[]; onAdd: (s: string) => void }) {
  const engine = useEngine()
  return (
    <ul className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((v) => (
        <li key={v.slug}>
          <button type="button" onClick={() => onAdd(v.slug)} className="flex w-full items-center gap-3 rounded-2xl bg-surface-2 px-4 py-3 text-left hover:bg-accent-soft">
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">{engine.bySlug.get(v.slug)!.name}</span>
              {v.behebt && <span className="block text-xs text-ink-2">gegen „{v.behebt}“</span>}
            </span>
            <span className="text-sm text-ink-2 tabular-nums">{v.min}</span>
            <IconPlus width={18} height={18} className="text-accent" aria-label="hinzufügen" />
          </button>
        </li>
      ))}
    </ul>
  )
}
