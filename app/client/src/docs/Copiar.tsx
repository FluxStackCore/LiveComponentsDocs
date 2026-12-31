'use client'
import { useState } from 'react'

export function Copiar({ codigo, copiar, copiado }: { codigo: string; copiar: string; copiado: string }) {
  const [feito, setFeito] = useState(false)
  async function aoClicar() {
    await navigator.clipboard.writeText(codigo)
    setFeito(true)
    setTimeout(() => setFeito(false), 1600)
  }
  return (
    <button type="button" className="copiar" onClick={() => void aoClicar()}>
      <span aria-live="polite">{feito ? copiado : copiar}</span>
    </button>
  )
}
