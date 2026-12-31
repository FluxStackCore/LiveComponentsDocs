'use client'
import { useRef, type ReactNode } from 'react'

/** No celular, o menu da documentação abre por cima do texto e fecha ao escolher uma página. */
export function MenuMovel({ nome, children }: { nome: string; children: ReactNode }) {
  const menu = useRef<HTMLDetailsElement>(null)
  return (
    <details
      ref={menu}
      className="menu-movel"
      onClick={({ target }) => {
        if (target instanceof Element && target.closest('a')) menu.current?.removeAttribute('open')
      }}
    >
      <summary>{nome}</summary>
      {children}
    </details>
  )
}
