'use client'
import { useEffect } from 'react'
import { navigate } from '../framework/navigation'
import { SECOES_ANTIGAS } from './enderecos-antigos'

/** O site anterior era uma página só, com seções em /#rooms. O navegador não manda o # ao servidor. */
export function EnderecoAntigo() {
  useEffect(() => {
    const destino = SECOES_ANTIGAS[window.location.hash.slice(1)]
    if (destino) navigate(destino, { replace: true })
  }, [])
  return null
}
