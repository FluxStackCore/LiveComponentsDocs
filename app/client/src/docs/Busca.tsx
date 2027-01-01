'use client'
import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import type { Href } from '@core/utils/href'
import { navigate } from '../framework/navigation'
import { createT } from '../framework/translate'
import type { TextsOf } from '../messages'
import { buscar, type Trecho } from './procurar'

const INDICES: Record<string, () => Promise<{ indice: Trecho[] }>> = {
  'pt-BR': () => import('./indice-pt-BR'),
  en: () => import('./indice-en'),
}

/** Botão e janela de busca. Sem JavaScript, o botão é um link para a página /busca. */
export function Busca({ textos, base }: { textos: TextsOf<'busca'>; base: string }) {
  const t = createT(textos)
  const janela = useRef<HTMLDialogElement>(null)
  const [indice, setIndice] = useState<Trecho[] | 'falhou'>()
  const [texto, setTexto] = useState('')
  const [escolhido, setEscolhido] = useState(0)
  const raiz = base.replace(/\/$/, '')

  function abrir() {
    if (janela.current?.open) return
    janela.current?.showModal()
    INDICES[textos.lang]?.().then(
      (modulo) => setIndice(modulo.indice),
      () => setIndice('falhou'),
    )
  }

  useEffect(() => {
    function aoTeclar(evento: globalThis.KeyboardEvent) {
      const digitando = evento.target instanceof Element && evento.target.closest('input, textarea, select')
      if ((evento.key === 'k' && (evento.ctrlKey || evento.metaKey)) || (evento.key === '/' && !digitando)) {
        evento.preventDefault()
        abrir()
      }
    }
    window.addEventListener('keydown', aoTeclar)
    return () => window.removeEventListener('keydown', aoTeclar)
  })

  const achados = Array.isArray(indice) ? buscar(indice, texto) : []
  const enderecoDe = ({ slug, id }: Trecho) => `${raiz}/docs/${slug}${id ? `#${id}` : ''}` as Href

  function ir(trecho: Trecho | undefined) {
    if (!trecho) return
    janela.current?.close()
    navigate(enderecoDe(trecho))
  }

  function aoTeclarNoCampo(evento: KeyboardEvent) {
    const passo = { ArrowDown: 1, ArrowUp: -1 }[evento.key]
    if (passo && achados.length > 0) {
      evento.preventDefault()
      const novo = (escolhido + passo + achados.length) % achados.length
      setEscolhido(novo)
      document.getElementById(`achado-${novo}`)?.scrollIntoView({ block: 'nearest' })
    }
    if (evento.key === 'Enter') {
      evento.preventDefault()
      ir(achados[escolhido])
    }
  }

  return (
    <>
      <a
        href={`${raiz}/busca`}
        className="buscar"
        onClick={(evento) => {
          evento.preventDefault()
          abrir()
        }}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="10.5" cy="10.5" r="6" />
          <path d="M15 15l5.5 5.5" />
        </svg>
        <span>{t('abrir')}</span>
        <kbd aria-hidden="true">Ctrl K</kbd>
      </a>
      <dialog
        ref={janela}
        className="busca"
        aria-label={t('campo')}
        onClick={({ target, currentTarget }) => target === currentTarget && currentTarget.close()}
      >
        <div className="busca-topo">
          <input
            type="search"
            // A janela existe para digitar.
            autoFocus
            role="combobox"
            aria-expanded={achados.length > 0}
            aria-controls="achados"
            aria-activedescendant={achados.length > 0 ? `achado-${escolhido}` : undefined}
            aria-label={t('campo')}
            placeholder={t('exemplo')}
            value={texto}
            onChange={({ target }) => {
              setTexto(target.value)
              setEscolhido(0)
            }}
            onKeyDown={aoTeclarNoCampo}
          />
          <button type="button" onClick={() => janela.current?.close()}>
            {t('fechar')}
          </button>
        </div>
        <div id="achados" role="listbox" aria-label={t('titulo')} className="busca-lista">
          {achados.map((achado, i) => (
            // O teclado chega aqui pelas setas do campo; o link serve ao mouse e a "abrir em outra aba".
            <a
              key={`${achado.slug}#${achado.id}`}
              id={`achado-${i}`}
              role="option"
              aria-selected={i === escolhido}
              tabIndex={-1}
              href={enderecoDe(achado)}
              onMouseMove={() => setEscolhido(i)}
              onClick={(evento) => {
                if (evento.ctrlKey || evento.metaKey || evento.shiftKey) return
                evento.preventDefault()
                ir(achado)
              }}
            >
              <span lang={achado.emPortugues ? 'pt-BR' : undefined}>
                <strong>{achado.secao || achado.pagina}</strong>
                {achado.secao && ` ${achado.pagina}`}
              </span>
              {achado.emPortugues && <em> {t('emPortugues')}</em>}
              <small lang={achado.emPortugues ? 'pt-BR' : undefined}>{achado.resumo}</small>
            </a>
          ))}
        </div>
        <p className="busca-pe" aria-live="polite">
          {indice === undefined && t('carregando')}
          {indice === 'falhou' && t('falhou')}
          {Array.isArray(indice) &&
            (achados.length > 0 ? t('dica') : texto.trim() ? t('nada', { texto: texto.trim() }) : t('dica'))}
        </p>
      </dialog>
    </>
  )
}
