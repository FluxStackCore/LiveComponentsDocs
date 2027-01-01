'use client'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { COMPASSO, LIMITES } from '@shared/estudio/musica'
import { createT } from '../framework/translate'
import { Editor } from './Editor'
import { Canal } from './Canal'
import { Faixas, type Zona } from './Faixas'
import { Campo, Desenho, type Textos, type Traduzir } from './pecas'
import { Teclado } from './Teclado'
import { Arquivo, Gente, Transporte } from './Topo'
import { useArranjo } from './useArranjo'
import { useSala } from './useSala'
import { useSom } from './useSom'

export function Estudio({ textos }: { textos: Textos }) {
  const t = useMemo((): Traduzir => createT(textos), [textos])
  const sala = useSala(textos)
  const [solos, setSolos] = useState<ReadonlySet<string>>(new Set())
  const [metronomo, setMetronomo] = useState(false)
  const [grade, setGrade] = useState(12)
  const som = useSom(sala, solos, { metronomo, quantiza: grade })
  const arranjo = useArranjo(sala, t)
  const zona = useRef<Zona>('blocos')
  const [trocas, setTrocas] = useState(0)

  const { dados, pronta, olhar, codigo } = sala
  const { faixa, bloco, padrao } = arranjo
  const idDaFaixa = faixa?.id ?? ''

  // biome-ignore lint/correctness/useExhaustiveDependencies: avisa de novo ao trocar de sala
  useEffect(() => {
    if (pronta && idDaFaixa) olhar(idDaFaixa)
  }, [pronta, idDaFaixa, olhar, codigo])

  const { soltarTudo } = som
  // biome-ignore lint/correctness/useExhaustiveDependencies: ao trocar de faixa, solta a tecla que ficou apertada
  useEffect(() => soltarTudo, [idDaFaixa, soltarTudo])
  const mexeu = ({ target }: { target: EventTarget }) => {
    if (!(target instanceof Element)) return
    if (target.closest('.est-editor')) zona.current = 'notas'
    else if (target.closest('.est-faixas')) zona.current = 'blocos'
  }
  const alternarSolo = useCallback((id: string) => {
    setSolos((antes) => {
      const novos = new Set(antes)
      if (!novos.delete(id)) novos.add(id)
      return novos
    })
  }, [])
  const aoTrocar = () => {
    setSolos(new Set())
    arranjo.recomecar()
    setTrocas(trocas + 1)
  }

  const { desfazer, refazer } = sala
  useEffect(() => {
    const tecla = (evento: KeyboardEvent) => {
      if (
        !(evento.ctrlKey || evento.metaKey) ||
        (evento.target instanceof Element && evento.target.closest('input[type=text]'))
      )
        return
      if (evento.code === 'KeyZ' && !evento.shiftKey) desfazer()
      else if (evento.code === 'KeyY' || evento.code === 'KeyZ') refazer()
      else return
      evento.preventDefault()
    }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [desfazer, refazer])

  return (
    <div
      className="estudio"
      data-gravando={som.gravando || undefined}
      onPointerDownCapture={mexeu}
      onFocusCapture={mexeu}
      onMouseDown={(evento) => {
        // O foco fica onde estava: assim a barra de espaço e as letras continuam tocando depois de um clique.
        if (evento.target instanceof Element && evento.target.closest('button')) evento.preventDefault()
      }}
    >
      <header className="est-cabecalho">
        <h1>
          <Campo
            className="est-titulo"
            valor={dados.nome}
            maxLength={LIMITES.nome}
            placeholder={t('semNome')}
            aria-label={t('nomeDaMusica')}
            aoMudar={(nome) => sala.ajustar({ nome })}
          />
        </h1>
        <Arquivo sala={sala} t={t} aoTrocar={aoTrocar} />
        <Gente sala={sala} t={t} />
      </header>

      <Transporte {...{ sala, som, t, metronomo, setMetronomo }} />

      {sala.cheia && !pronta ? (
        <div className="est-espera">
          <p>{t('naoEntrou')}</p>
          <button type="button" className="botao" onClick={sala.novaSala}>
            {t('abrirSala')}
          </button>
        </div>
      ) : !pronta ? (
        <p className="est-espera">{t('conectando')}</p>
      ) : (
        <>
          <Faixas key={`${codigo}-${trocas}`} {...{ sala, som, t, arranjo, solos, alternarSolo, zona }} />
          {faixa ? (
            <>
              <div className="est-mesa">
                <Canal key={faixa.id} {...{ faixa, sala, som, t }} temBlocos={arranjo.daFaixa.length > 0} />
                {bloco && padrao ? (
                  <Editor {...{ sala, som, t, faixa, bloco, padrao, arranjo, grade, setGrade, zona }} />
                ) : (
                  <div className="est-sem-bloco" data-cor={faixa.cor}>
                    <p>{t('faixaVazia', { nome: faixa.nome || t(`som_${faixa.som}`) })}</p>
                    <button
                      type="button"
                      className="est-texto"
                      onClick={() => arranjo.criar({ faixa: faixa.id, compasso: 0 })}
                    >
                      <Desenho nome="mais" />
                      {t('primeiroBloco')}
                    </button>
                    <p className="est-nota">{t('faixaVaziaDica')}</p>
                  </div>
                )}
              </div>
              <Teclado
                faixa={faixa}
                dados={dados}
                som={som}
                t={t}
                tocarTecla={() => (som.tocando ? som.parar() : som.tocar())}
              />
            </>
          ) : (
            <p className="est-espera">{t('semFaixas')}</p>
          )}
        </>
      )}

      <footer className="est-pe">
        <label className="est-marca">
          <input
            type="checkbox"
            checked={som.sozinho}
            onChange={({ currentTarget }) => som.separar(currentTarget.checked)}
          />
          {t('ouvirSozinho')}
        </label>
        <p>
          {t('contagem', {
            notas: sala.notas.length,
            limite: LIMITES.notas,
            tempo: duracao(dados.compassos, dados.bpm),
          })}
        </p>
        <Creditos t={t} />
      </footer>

      {pronta && som.tocando && !som.ligado && <p className="est-aviso">{t('cliqueParaOuvir')}</p>}
      {sala.aviso && (
        <p className="est-aviso" role="alert">
          {sala.aviso}
        </p>
      )}
    </div>
  )
}

/** A licença do piano elétrico pede o endereço dele. */
function Creditos({ t }: { t: Traduzir }) {
  const [antes, depois] = t('creditos').split('jRhodes3d')
  return (
    <p className="est-creditos">
      {antes}
      <a href="https://github.com/sfzinstruments/jlearman.jRhodes3d" target="_blank" rel="noreferrer">
        jRhodes3d
      </a>
      {depois}{' '}
      <a href="/sons/LICENCAS.txt" target="_blank" rel="noreferrer">
        {t('verLicencas')}
      </a>
    </p>
  )
}

function duracao(compassos: number, bpm: number): string {
  const segundos = Math.round((compassos * COMPASSO * 60) / 48 / bpm)
  return `${Math.floor(segundos / 60)}:${String(segundos % 60).padStart(2, '0')}`
}
