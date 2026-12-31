'use client'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Live } from '@/core/client'
import { LiveConversa } from '@server/live/LiveConversa'
import { createT } from '../framework/translate'
import type { TextsOf } from '../messages'

export function Conversa({ textos }: { textos: TextsOf<'demos'> }) {
  const t = createT(textos)
  const live = Live.use(LiveConversa, { persistState: false })
  const { codigo, quem, mensagens } = live.$state
  const [texto, setTexto] = useState('')
  const convidado = useRef(false)

  // Quem abriu pelo convite (?conversa=...) entra na conversa de quem convidou.
  useEffect(() => {
    const convite = new URLSearchParams(window.location.search).get('conversa')
    if (!live.$ready || !convite || convidado.current) return
    convidado.current = true
    live.entrar({ codigo: convite }).catch(() => {})
  }, [live.$ready, live])

  function enviar(evento: FormEvent) {
    evento.preventDefault()
    live.dizer({ texto }).then(
      () => setTexto(''),
      () => {},
    )
  }

  return (
    <div className="conversa">
      <ul aria-live="polite">
        {mensagens.map((mensagem) => (
          <li key={mensagem.id}>
            <strong>{mensagem.quem}</strong> {mensagem.texto}
          </li>
        ))}
        {mensagens.length === 0 && <li>{t('conversaVazia')}</li>}
      </ul>
      <form onSubmit={enviar}>
        <input
          value={texto}
          onChange={({ target }) => setTexto(target.value)}
          aria-label={t('mensagem')}
          placeholder={quem ? t('escrevaComo', { quem }) : t('conectando')}
          maxLength={200}
        />
        <button type="submit" className="botao" disabled={!live.$ready}>
          {t('enviar')}
        </button>
        <button
          type="button"
          className="botao-leve"
          disabled={!codigo}
          onClick={() => window.open(`?conversa=${codigo}`, '_blank', 'width=760,height=640')}
        >
          {t('convidar')}
        </button>
      </form>
    </div>
  )
}
