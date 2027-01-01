'use client'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { COMPASSO, LIMITES } from '@shared/estudio/musica'
import { createT } from '../framework/translate'
import { Editor } from './Editor'
import { Canal, Faixas, type Janela } from './Faixas'
import { Campo, type Textos, type Traduzir } from './pecas'
import { Teclado } from './Teclado'
import { Arquivo, Gente, Transporte } from './Topo'
import { useSala } from './useSala'
import { useSom } from './useSom'

export function Estudio({ textos }: { textos: Textos }) {
  const t = useMemo((): Traduzir => createT(textos), [textos])
  const sala = useSala(textos)
  const [solos, setSolos] = useState<ReadonlySet<string>>(new Set())
  const [metronomo, setMetronomo] = useState(false)
  const [grade, setGrade] = useState(12)
  const som = useSom(sala, solos, { metronomo, quantiza: grade })
  const [escolhida, setEscolhida] = useState('')
  const [pedida, setJanela] = useState<Janela>({ compasso: 0, quantos: 1 })

  const { faixas, dados, pronta, olhar, codigo } = sala
  const faixa = faixas.find(({ id }) => id === escolhida) ?? faixas[0]
  const idDaFaixa = faixa?.id ?? ''
  // A música pode ter encolhido, aqui ou na tela de outra pessoa.
  const quantos = Math.min(pedida.quantos, dados.compassos)
  const janela = { quantos, compasso: Math.min(pedida.compasso, Math.max(0, dados.compassos - quantos)) }

  // biome-ignore lint/correctness/useExhaustiveDependencies: avisa de novo ao trocar de sala
  useEffect(() => {
    if (pronta && idDaFaixa) olhar(idDaFaixa)
  }, [pronta, idDaFaixa, olhar, codigo])

  const { soltarTudo } = som
  const escolher = useCallback(
    (id: string) => {
      soltarTudo()
      setEscolhida(id)
    },
    [soltarTudo],
  )
  const alternarSolo = (id: string) => {
    const novos = new Set(solos)
    if (!novos.delete(id)) novos.add(id)
    setSolos(novos)
  }
  const aoTrocar = () => {
    setSolos(new Set())
    setEscolhida('')
    setJanela({ compasso: 0, quantos: 1 })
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
          <Faixas
            {...{ sala, som, t, escolher, solos, alternarSolo, janela }}
            escolhida={idDaFaixa}
            setJanela={setJanela}
          />
          {faixa ? (
            <>
              <div className="est-mesa">
                <Canal key={faixa.id} faixa={faixa} sala={sala} t={t} />
                <Editor {...{ sala, som, t, faixa, janela, setJanela, grade, setGrade }} />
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

function duracao(compassos: number, bpm: number): string {
  const segundos = Math.round((compassos * COMPASSO * 60) / 48 / bpm)
  return `${Math.floor(segundos / 60)}:${String(segundos % 60).padStart(2, '0')}`
}
