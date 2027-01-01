'use client'
// A barra de cima: tocar, gravar, tempo e tom; quem está na sala; e os arquivos.
import { useEffect, useRef, useState } from 'react'
import { deMidi, MidiInvalido, paraMidi } from '@shared/estudio/midi'
import { EXEMPLOS, type Exemplo } from '@shared/estudio/exemplos'
import { BPM, COMPASSO, type Escala, ESCALAS, limparMusica, LIMITES, type Musica, TEMPO } from '@shared/estudio/musica'
import { TONS } from './notas'
import { Visor } from './Visor'
import { paraWav } from './mesa'
import { BotaoDesenho, Campo, Deslizante, Desenho, Menu, Numero, type Traduzir } from './pecas'
import type { Sala } from './useSala'
import type { SomDoEstudio } from './useSom'

/** Compasso, tempo e semicolcheia, como nos programas de música: 003.2.1 */
function escreverPonto(ponto: number): string {
  if (ponto < 0) return `−${Math.min(4, Math.ceil(-ponto / TEMPO))}`
  const compasso = Math.floor(ponto / COMPASSO) + 1
  const tempo = Math.floor((ponto % COMPASSO) / TEMPO) + 1
  return `${String(compasso).padStart(3, '0')}.${tempo}.${Math.floor((ponto % TEMPO) / 12) + 1}`
}

export function Transporte({
  sala,
  som,
  t,
  metronomo,
  setMetronomo,
}: {
  sala: Sala
  som: SomDoEstudio
  t: Traduzir
  metronomo: boolean
  setMetronomo: (ligado: boolean) => void
}) {
  const { dados, ajustar, historico } = sala
  const contador = useRef<HTMLOutputElement>(null)
  const { aoQuadro } = som
  useEffect(
    () =>
      aoQuadro((ponto) => {
        const texto = escreverPonto(ponto)
        if (contador.current && contador.current.textContent !== texto) contador.current.textContent = texto
      }),
    [aoQuadro],
  )
  return (
    <div className="est-transporte" role="toolbar" aria-label={t('transporte')}>
      <div className="est-grupo">
        <BotaoDesenho
          desenho="inicio"
          nome={t('voltarAoInicio')}
          onClick={() => (som.tocando ? som.tocar(0) : som.parar())}
        />
        <button
          type="button"
          className="est-tocar"
          disabled={!sala.pronta}
          onClick={() => (som.tocando ? som.parar() : som.tocar())}
        >
          <Desenho nome={som.tocando ? 'parar' : 'tocar'} />
          {t(som.tocando ? 'parar' : 'tocar')}
        </button>
        <BotaoDesenho
          desenho="gravar"
          nome={t('gravar')}
          ativo={som.gravando}
          className="est-gravar"
          disabled={!sala.pronta}
          onClick={som.gravar}
        />
        <BotaoDesenho
          desenho="metronomo"
          nome={t('metronomo')}
          ativo={metronomo}
          onClick={() => setMetronomo(!metronomo)}
        />
      </div>
      <output ref={contador} className="est-contador" aria-label={t('posicao')}>
        001.1.1
      </output>
      <Visor aoQuadro={aoQuadro} />
      <div className="est-grupo est-ajustes">
        <Numero rotulo={t('bpm')} valor={dados.bpm} {...BPM} aoMudar={(bpm) => ajustar({ bpm })} />
        <Numero
          rotulo={t('compassos')}
          valor={dados.compassos}
          min={1}
          max={LIMITES.compassos}
          aoMudar={(compassos) => ajustar({ compassos })}
        />
        <Deslizante
          rotulo={t('suingue')}
          valor={dados.suingue}
          max={100}
          passo={1}
          padrao={0}
          aoMudar={(suingue) => ajustar({ suingue })}
        />
        <label className="est-escolha">
          <span>{t('tom')}</span>
          <select value={dados.tom} onChange={({ currentTarget }) => ajustar({ tom: Number(currentTarget.value) })}>
            {TONS.map((nome, tom) => (
              <option key={nome} value={tom}>
                {nome}
              </option>
            ))}
          </select>
          <select
            aria-label={t('escala')}
            value={dados.escala}
            onChange={({ currentTarget }) => ajustar({ escala: currentTarget.value as Escala })}
          >
            {(Object.keys(ESCALAS) as Escala[]).map((escala) => (
              <option key={escala} value={escala}>
                {t(`escala_${escala}`)}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="est-grupo">
        <BotaoDesenho desenho="desfazer" nome={t('desfazer')} disabled={!historico.desfazer} onClick={sala.desfazer} />
        <BotaoDesenho desenho="refazer" nome={t('refazer')} disabled={!historico.refazer} onClick={sala.refazer} />
      </div>
    </div>
  )
}

// ─── Quem está aqui ──────────────────────────────────────────────────────────

export function Gente({ sala, t }: { sala: Sala; t: Traduzir }) {
  const { pessoas, quem, mudarQuem, codigo } = sala
  const [copiado, setCopiado] = useState(false)
  async function convidar() {
    try {
      await navigator.clipboard.writeText(window.location.href)
      setCopiado(true)
      setTimeout(() => setCopiado(false), 2500)
    } catch {
      window.prompt(t('copieEndereco'), window.location.href)
    }
  }
  return (
    <div className="est-gente">
      <ul aria-label={t('naSala')}>
        {pessoas.map(({ id, nome = '', cor = 1, me }) => (
          <li key={id} data-cor={cor} title={me ? t('voce', { nome }) : nome}>
            <span aria-hidden="true">{[...nome][0]?.toUpperCase() ?? '?'}</span>
            <span className="est-so-leitor">{me ? t('voce', { nome }) : nome}</span>
          </li>
        ))}
      </ul>
      <Menu nome={t('pessoas', { count: Math.max(1, pessoas.length) })}>
        <label className="est-campo">
          {t('seuNome')}
          <Campo
            valor={quem.nome}
            maxLength={LIMITES.nome}
            aoMudar={(nome) => mudarQuem({ ...quem, nome: nome.trim() || quem.nome })}
          />
        </label>
        <div className="est-cores" role="group" aria-label={t('suaCor')}>
          {[1, 2, 3, 4, 5, 6, 7, 8].map((cor) => (
            <button
              key={cor}
              type="button"
              data-cor={cor}
              aria-label={t('cor', { numero: cor })}
              aria-pressed={quem.cor === cor}
              onClick={() => mudarQuem({ ...quem, cor })}
            />
          ))}
        </div>
        <hr />
        <p>{t(codigo === 'aberta' ? 'estaNaAberta' : 'estaNaSua')}</p>
        <button type="button" data-fecha onClick={codigo === 'aberta' ? sala.novaSala : sala.salaAberta}>
          {t(codigo === 'aberta' ? 'abrirSala' : 'irParaAberta')}
        </button>
      </Menu>
      <button type="button" className="est-convidar" disabled={!sala.pronta} onClick={() => void convidar()}>
        {t(copiado ? 'copiado' : 'convidar')}
      </button>
    </div>
  )
}

// ─── Arquivos ────────────────────────────────────────────────────────────────

function baixar(nome: string, tipo: string, conteudo: BlobPart) {
  const endereco = URL.createObjectURL(new Blob([conteudo], { type: tipo }))
  const link = document.createElement('a')
  link.href = endereco
  link.download = nome
  link.click()
  setTimeout(() => URL.revokeObjectURL(endereco), 30_000)
}
const nomeDoArquivo = ({ nome }: Musica) =>
  nome
    .trim()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-|-$/g, '')
    .toLowerCase() || 'musica'

const MAIOR_ARQUIVO = 2_000_000

export function Arquivo({ sala, t, aoTrocar }: { sala: Sala; t: Traduzir; aoTrocar: () => void }) {
  const entrada = useRef<HTMLInputElement>(null)
  const [fazendo, setFazendo] = useState(false)

  async function abrir(arquivo: File | undefined) {
    if (!arquivo) return
    try {
      if (arquivo.size > MAIOR_ARQUIVO) throw new MidiInvalido('grande demais')
      const bytes = new Uint8Array(await arquivo.arrayBuffer())
      const ehMidi = bytes[0] === 0x4d && bytes[1] === 0x54
      const musica = ehMidi ? deMidi(bytes) : limparMusica(JSON.parse(new TextDecoder().decode(bytes)))
      if (musica.faixas.length === 0) throw new MidiInvalido('sem faixas')
      if (!musica.nome) musica.nome = arquivo.name.replace(/\.\w+$/, '').slice(0, LIMITES.nome)
      await sala.abrir(musica)
      aoTrocar()
    } catch {
      sala.setAviso(t('arquivoRuim'))
    }
  }
  async function wav() {
    setFazendo(true)
    try {
      const musica = sala.musica()
      baixar(`${nomeDoArquivo(musica)}.wav`, 'audio/wav', await paraWav(musica))
    } catch {
      sala.setAviso(t('wavRuim'))
    } finally {
      setFazendo(false)
    }
  }

  return (
    <div className="est-arquivo">
      <Menu nome={t('exemplos')}>
        {(Object.keys(EXEMPLOS) as Exemplo[]).map((nome) => (
          <button
            key={nome}
            type="button"
            data-fecha
            disabled={!sala.pronta}
            onClick={() => void sala.exemplo(nome).then(aoTrocar)}
          >
            <strong>{t(`exemplo_${nome}`)}</strong>
            <small>{t(`exemplo_${nome}_sobre`)}</small>
          </button>
        ))}
        <p className="est-nota">{t('exemplosAviso')}</p>
      </Menu>
      <Menu nome={fazendo ? t('fazendoWav') : t('arquivo')}>
        <button type="button" data-fecha disabled={!sala.pronta} onClick={() => entrada.current?.click()}>
          <strong>{t('abrir')}</strong>
          <small>{t('abrirSobre')}</small>
        </button>
        <button type="button" data-fecha disabled={fazendo} onClick={() => void wav()}>
          <strong>{t('baixarWav')}</strong>
          <small>{t('baixarWavSobre')}</small>
        </button>
        <button
          type="button"
          data-fecha
          onClick={() => {
            const musica = sala.musica()
            baixar(
              `${nomeDoArquivo(musica)}.mid`,
              'audio/midi',
              paraMidi(musica, (som) => t(`som_${som}`)),
            )
          }}
        >
          <strong>{t('baixarMidi')}</strong>
          <small>{t('baixarMidiSobre')}</small>
        </button>
        <button
          type="button"
          data-fecha
          onClick={() => {
            const musica = sala.musica()
            baixar(`${nomeDoArquivo(musica)}.json`, 'application/json', JSON.stringify(musica))
          }}
        >
          <strong>{t('salvar')}</strong>
          <small>{t('salvarSobre')}</small>
        </button>
      </Menu>
      <input
        ref={entrada}
        type="file"
        accept=".mid,.midi,.json,audio/midi,application/json"
        hidden
        aria-label={t('abrir')}
        onChange={({ currentTarget }) => {
          void abrir(currentTarget.files?.[0])
          currentTarget.value = ''
        }}
      />
    </div>
  )
}
