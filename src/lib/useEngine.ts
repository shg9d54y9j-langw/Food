import { createContext, useContext } from 'react'
import type { PairingEngine } from './scoring'

export const EngineContext = createContext<PairingEngine | null>(null)

export function useEngine(): PairingEngine {
  const e = useContext(EngineContext)
  if (!e) throw new Error('EngineContext fehlt')
  return e
}
