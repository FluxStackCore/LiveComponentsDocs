'use client'
import { useEffect, useState } from 'react'
import type { Secao } from './leitura'

/** O índice da página, com a seção que está na tela em destaque. */
export function NestaPagina({ titulo, secoes }: { titulo: string; secoes: Secao[] }) {
  const [atual, setAtual] = useState('')
  useEffect(() => {
    const titulos = secoes.flatMap(({ id }) => document.getElementById(id) ?? [])
    function aoRolar() {
      const passou = titulos.filter((elemento) => elemento.getBoundingClientRect().top < 140)
      setAtual(passou.at(-1)?.id ?? '')
    }
    aoRolar()
    window.addEventListener('scroll', aoRolar, { passive: true })
    return () => window.removeEventListener('scroll', aoRolar)
  }, [secoes])

  if (secoes.length < 2) return null
  return (
    <nav className="nesta-pagina" aria-label={titulo}>
      <strong>{titulo}</strong>
      <ul>
        {secoes.map(({ id, nivel, titulo: nome }) => (
          <li key={id} data-nivel={nivel}>
            <a href={`#${id}`} aria-current={id === atual ? 'location' : undefined}>
              {nome}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  )
}
