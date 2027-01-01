'use client'
import { useCallback, useSyncExternalStore } from 'react'

interface Sala<T> {
  state: T
  on(evento: '$state:change', ouvir: () => void): () => void
}

/** O estado da sala, redesenhando a tela quando ele muda. `chave` é o nome dela. */
export function useEstadoDaSala<T>(sala: (chave: string) => Sala<T>, chave: string): T {
  // biome-ignore lint/correctness/useExhaustiveDependencies: a sala é a mesma enquanto a chave for a mesma
  const ouvir = useCallback((mudou: () => void) => sala(chave).on('$state:change', mudou), [chave])
  return useSyncExternalStore(
    ouvir,
    () => sala(chave).state,
    () => sala(chave).state,
  )
}
