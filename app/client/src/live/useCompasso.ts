'use client'
import { useEffect, useRef, useState } from 'react'
import { DURACAO_MS, INSTRUMENTOS, TEMPOS } from './som'

/** O tempo sai do relógio, e não do servidor: todo mundo está no mesmo ponto sem mandar nada. */
export function useCompasso(casas: Record<string, number>) {
  const [tocando, setTocando] = useState(false)
  const [tempo, setTempo] = useState(-1)
  const audio = useRef<AudioContext>(undefined)
  const atuais = useRef(casas)
  useEffect(() => {
    atuais.current = casas
  }, [casas])

  useEffect(() => {
    if (!tocando) return
    let ultimo = -1
    const relogio = setInterval(() => {
      const agora = Math.floor(Date.now() / DURACAO_MS) % TEMPOS
      if (agora === ultimo || !audio.current) return
      ultimo = agora
      setTempo(agora)
      for (const [linha, { tocar }] of INSTRUMENTOS.entries()) {
        if (atuais.current[`${linha}-${agora}`]) tocar(audio.current)
      }
    }, 15)
    return () => {
      clearInterval(relogio)
      setTempo(-1)
    }
  }, [tocando])

  function alternar() {
    audio.current ??= new AudioContext()
    void audio.current.resume()
    setTocando(!tocando)
  }
  return { tempo, tocando, alternar }
}
