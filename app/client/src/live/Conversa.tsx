'use client'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Live } from '@/core/client'
import { LiveConversa } from '@server/live/LiveConversa'
import type { ConversaRoom } from '@server/live/rooms/ConversaRoom'
import { createT } from '../framework/translate'
import type { TextsOf } from '../messages'

export function Conversa({ textos }: { textos: TextsOf<'demos'> }) {
  const t = createT(textos)
  const live = Live.use(LiveConversa, { persistState: false })
  const { codigo, quem, mensagens } = live.$state
  const pessoas = live.$room<ConversaRoom>(`conversa:${codigo}`).presence
  const [texto, setTexto] = useState('')
  const convidado = useRef(false)
  const avisado = useRef(0)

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

  function escrever(novo: string) {
    setTexto(novo)
    // A cada dois segundos basta: o servidor espera quatro antes de dizer que parou.
    if (!live.$ready || Date.now() - avisado.current < 2000) return
    avisado.current = Date.now()
    live.digitando().catch(() => {})
  }

  // O servidor dá um nome só para todos, "Pessoa 7"; cada tela o mostra no seu idioma.
  const traduzir = (nome = '…') => nome.replace(/^Pessoa(?= \d)/, t('pessoa'))
  const nomeDe = ({ nome, me }: { nome?: string; me: boolean }) => (me ? t('voce', { nome: traduzir(nome) }) : traduzir(nome))

  return (
    <div className="conversa">
      <p className="conversa-gente">
        {t('naSala')}{' '}
        {pessoas.map((pessoa) => (
          <span key={pessoa.id} data-digitando={(pessoa.digitando && !pessoa.me) || undefined}>
            {nomeDe(pessoa)}
            {pessoa.digitando && !pessoa.me && <em> {t('digitando')}</em>}
          </span>
        ))}
      </p>
      <ul aria-live="polite">
        {mensagens.map((mensagem) => (
          <li key={mensagem.id}>
            <strong>{traduzir(mensagem.quem)}</strong> {mensagem.texto}
          </li>
        ))}
        {mensagens.length === 0 && <li>{t('conversaVazia')}</li>}
      </ul>
      <form onSubmit={enviar}>
        <input
          value={texto}
          onChange={({ target }) => escrever(target.value)}
          aria-label={t('mensagem')}
          placeholder={quem ? t('escrevaComo', { quem: traduzir(quem) }) : t('conectando')}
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
