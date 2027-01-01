'use client'
// O editor do bloco escolhido: as notas do padrão dele desenhadas numa grade, ou as peças do kit.
import { type PointerEvent, type RefObject, useEffect, useMemo, useRef, useState } from 'react'
import { tamanhoDoPadrao } from '@shared/estudio/arranjo'
import {
  type Bloco,
  COMPASSO,
  type Dados,
  ehKit,
  ESCALAS,
  type Faixa,
  LIMITES,
  type Nota,
  novoId,
  type Padrao,
  PECAS,
} from '@shared/estudio/musica'
import type { Zona } from './Faixas'
import { BotaoDesenho, Campo, Deslizante, Numero, type Traduzir } from './pecas'
import type { Arranjo } from './useArranjo'
import { variaveis } from './util'
import { ehPreta, nomeDaNota } from './notas'
import type { Sala } from './useSala'
import type { SomDoEstudio } from './useSom'
import { useAtual } from './useAtual'

const GRADES = [48, 24, 16, 12, 6] as const
const AGUDA = 96
const GRAVE = 24

interface Linha {
  n: number
  nome: string
  tipo: 'peca' | 'branca' | 'preta'
  fora: boolean
  raiz: boolean
}

function linhasDe(faixa: Faixa, { tom, escala }: Dados, t: Traduzir): Linha[] {
  if (ehKit(faixa.som)) {
    return PECAS[faixa.som].map(({ n, nome }) => ({
      n,
      nome: t(`peca_${nome}`),
      tipo: 'peca',
      fora: false,
      raiz: false,
    }))
  }
  const graus = new Set<number>(ESCALAS[escala])
  return Array.from({ length: AGUDA - GRAVE + 1 }, (_, i) => {
    const n = AGUDA - i
    const grau = (n - tom + 120) % 12
    return {
      n,
      nome: nomeDaNota(n),
      tipo: ehPreta(n) ? 'preta' : 'branca',
      fora: !graus.has(grau),
      raiz: grau === 0 && escala !== 'todas',
    }
  })
}

/** O que o dedo ou o mouse está fazendo agora. Só vai para o servidor ao soltar. */
type Gesto =
  | { tipo: 'desenha'; nota: Nota }
  | { tipo: 'pinta'; notas: Map<string, Nota> }
  | { tipo: 'apaga'; ids: Set<string> }
  | { tipo: 'move' | 'estica'; notas: Nota[]; tique: number; linha: number; mudou: boolean; com: Nota[] }
  | { tipo: 'laco'; x0: number; y0: number; x1: number; y1: number }

export function Editor({
  sala,
  som,
  t,
  faixa,
  bloco,
  padrao,
  arranjo,
  grade,
  setGrade,
  zona,
}: {
  sala: Sala
  som: SomDoEstudio
  t: Traduzir
  faixa: Faixa
  bloco: Bloco
  padrao: Padrao
  arranjo: Arranjo
  grade: number
  setGrade: (grade: number) => void
  zona: RefObject<Zona>
}) {
  const { dados } = sala
  const { janela, setJanela } = arranjo
  const editar = (por: Nota[], tirar: string[] = []) => {
    if (por.length + tirar.length > 0) sala.editar({ notas: { por, tirar } })
  }
  const kit = ehKit(faixa.som)
  const passo = kit ? Math.min(grade, 24) : grade
  const comeco = janela.compasso * COMPASSO
  const largura = janela.quantos * COMPASSO
  const fim = padrao.c * COMPASSO

  const linhas = useMemo(() => linhasDe(faixa, dados, t), [faixa, dados, t])
  const doPadrao = useMemo(() => sala.notas.filter(({ p }) => p === padrao.id), [sala.notas, padrao.id])
  const visiveis = useMemo(
    () => doPadrao.filter(({ i, d }) => i < comeco + largura && i + d > comeco),
    [doPadrao, comeco, largura],
  )

  const [gesto, setGesto] = useState<Gesto | null>(null)
  const [selecao, setSelecao] = useState<ReadonlySet<string>>(new Set())
  const [laco, setLaco] = useState(false)
  const [acompanha, setAcompanha] = useState(false)
  const ultimaDuracao = useRef(24)
  const copiadas = useRef<{ notas: Nota[]; largura: number; kit: boolean }>(undefined)
  const [temCopia, setTemCopia] = useState(false)
  const area = useRef<HTMLDivElement>(null)
  const rolagem = useRef<HTMLDivElement>(null)
  const agulha = useRef<HTMLDivElement>(null)

  const escolhidas = doPadrao.filter(({ id }) => selecao.has(id))

  const faixaVista = useRef('')
  // biome-ignore lint/correctness/useExhaustiveDependencies: outro padrão, outra seleção, e a altura certa
  useEffect(() => {
    setSelecao(new Set())
    setGesto(null)
    const caixa = rolagem.current
    const outraFaixa = faixaVista.current !== faixa.id
    faixaVista.current = faixa.id
    if (!caixa || kit) return
    const alturas = doPadrao.map(({ n }) => n)
    const noAlto = AGUDA - (caixa.scrollTop / caixa.scrollHeight) * linhas.length
    const cabem = (caixa.clientHeight / caixa.scrollHeight) * linhas.length
    // Na mesma faixa, a altura só muda se as notas do outro padrão não estão à vista.
    if (!outraFaixa && (alturas.length === 0 || alturas.some((n) => n < noAlto && n > noAlto - cabem))) return
    const meio =
      alturas.length > 0
        ? (Math.max(...alturas) + Math.min(...alturas)) / 2
        : faixa.som === 'baixo' || faixa.som === 'grave'
          ? 38
          : 64
    const altura = caixa.scrollHeight / linhas.length
    caixa.scrollTop = (AGUDA - meio) * altura - caixa.clientHeight / 2
  }, [padrao.id, faixa.som, sala.codigo])

  // ─── A agulha ──────────────────────────────────────────────────────────────

  const { aoQuadro, tocando } = som
  const agora = useAtual({ janela, acompanha, tocando, bloco, padrao, daFaixa: arranjo.daFaixa, abrir: arranjo.abrir })
  useEffect(
    () =>
      aoQuadro((ponto) => {
        const { janela, acompanha, tocando, bloco, padrao, daFaixa, abrir } = agora.current
        // O ponto da música, contado dentro do padrão que o bloco repete.
        const compasso = Math.floor(ponto / COMPASSO)
        const noBloco = ponto >= 0 && compasso >= bloco.em && compasso < bloco.em + bloco.c
        const dele = (((bloco.de + compasso - bloco.em) % padrao.c) + padrao.c) % padrao.c
        const parte = (dele + ponto / COMPASSO - compasso - janela.compasso) / janela.quantos
        const dentro = noBloco && parte >= 0 && parte < 1
        if (agulha.current) {
          agulha.current.hidden = !dentro
          if (dentro) agulha.current.style.left = `${parte * 100}%`
        }
        if (!acompanha || !tocando || dentro || ponto < 0) return
        const alvo = noBloco ? bloco : daFaixa.find(({ em, c }) => compasso >= em && compasso < em + c)
        if (alvo) abrir(alvo.id, compasso)
      }),
    [aoQuadro],
  )

  // ─── Gestos ────────────────────────────────────────────────────────────────

  const ponto = ({ clientX, clientY }: { clientX: number; clientY: number }) => {
    const { left, top, width, height } = area.current?.getBoundingClientRect() ?? new DOMRect(0, 0, 1, 1)
    const x = (clientX - left) / width
    const y = (clientY - top) / height
    const linha = Math.min(linhas.length - 1, Math.max(0, Math.floor(y * linhas.length)))
    return { x, y, linha, tique: Math.min(comeco + largura - 1, Math.max(comeco, comeco + x * largura)) }
  }
  const casa = (tique: number) => Math.floor(tique / passo) * passo
  const naCasa = (n: number, i: number) => doPadrao.filter((nota) => nota.n === n && nota.i >= i && nota.i < i + passo)

  function apertou(evento: PointerEvent<HTMLDivElement>) {
    if (evento.button !== 0) return
    evento.currentTarget.setPointerCapture(evento.pointerId)
    const { x, y, linha, tique } = ponto(evento)
    const n = linhas[linha]?.n ?? 60
    const alvo = evento.target instanceof HTMLElement ? evento.target.closest<HTMLElement>('[data-nota]') : null
    const nota = alvo ? doPadrao.find(({ id }) => id === alvo.dataset.nota) : undefined

    if (laco || (evento.shiftKey && !nota)) return setGesto({ tipo: 'laco', x0: x, y0: y, x1: x, y1: y })
    if (kit) {
      const jaTem = nota ? [nota] : naCasa(n, casa(tique))
      if (jaTem.length > 0) return setGesto({ tipo: 'apaga', ids: new Set(jaTem.map(({ id }) => id)) })
      const nova: Nota = {
        id: novoId(),
        p: padrao.id,
        i: casa(tique),
        d: Math.min(12, passo),
        n,
        v: evento.altKey ? 60 : 100,
      }
      som.provar(faixa, n, nova.v)
      return setGesto({ tipo: 'pinta', notas: new Map([[`${nova.n}-${nova.i}`, nova]]) })
    }
    if (nota && alvo) {
      if (evento.shiftKey) {
        const outra = new Set(selecao)
        if (!outra.delete(nota.id)) outra.add(nota.id)
        return setSelecao(outra)
      }
      const grupo = selecao.has(nota.id) ? escolhidas : [nota]
      if (!selecao.has(nota.id)) setSelecao(new Set([nota.id]))
      som.provar(faixa, nota.n, nota.v)
      const caixa = alvo.getBoundingClientRect()
      // A ponta direita estica. Numa nota pequena, sobra um terço dela.
      const ponta = caixa.right - evento.clientX < Math.min(10, caixa.width / 3)
      return setGesto({ tipo: ponta ? 'estica' : 'move', notas: grupo, com: grupo, tique, linha, mudou: false })
    }
    setSelecao(new Set())
    som.provar(faixa, n)
    const i = casa(tique)
    setGesto({
      tipo: 'desenha',
      nota: { id: novoId(), p: padrao.id, i, d: Math.min(fim - i, Math.max(passo, ultimaDuracao.current)), n, v: 100 },
    })
  }

  function moveu(evento: PointerEvent<HTMLDivElement>) {
    if (!gesto) return
    const { x, y, linha, tique } = ponto(evento)
    const n = linhas[linha]?.n ?? 60
    switch (gesto.tipo) {
      case 'laco':
        return setGesto({ ...gesto, x1: x, y1: y })
      case 'pinta': {
        const i = casa(tique)
        const chave = `${n}-${i}`
        if (gesto.notas.has(chave) || naCasa(n, i).length > 0) return
        som.provar(faixa, n)
        return setGesto({
          tipo: 'pinta',
          notas: new Map(gesto.notas).set(chave, { id: novoId(), p: padrao.id, i, d: Math.min(12, passo), n, v: 100 }),
        })
      }
      case 'apaga': {
        const ids = naCasa(n, casa(tique)).map(({ id }) => id)
        if (ids.some((id) => !gesto.ids.has(id))) setGesto({ tipo: 'apaga', ids: new Set([...gesto.ids, ...ids]) })
        return
      }
      case 'desenha': {
        const d = Math.max(passo, casa(tique) + passo - gesto.nota.i)
        // Um tremor da mão não muda a duração da última vez: só quando passa para outra casa.
        if (casa(tique) !== gesto.nota.i || d < gesto.nota.d)
          return setGesto({
            tipo: 'desenha',
            nota: { ...gesto.nota, d: Math.min(d, fim - gesto.nota.i), n: gesto.nota.n },
          })
        return
      }
      case 'move':
      case 'estica': {
        const anda = Math.round((tique - gesto.tique) / passo) * passo
        const sobe = gesto.linha - linha
        if (!gesto.mudou && anda === 0 && sobe === 0) return
        const com = gesto.notas.map((nota) => {
          if (gesto.tipo === 'estica')
            return { ...nota, d: Math.min(fim - nota.i, Math.max(Math.min(passo, nota.d), nota.d + anda)) }
          const i = Math.min(fim - 1, Math.max(0, nota.i + anda))
          return { ...nota, i, d: Math.min(nota.d, fim - i), n: Math.min(AGUDA, Math.max(GRAVE, nota.n + sobe)) }
        })
        const [antes] = gesto.com
        const [depois] = com
        if (antes && depois && antes.n !== depois.n) som.provar(faixa, depois.n, depois.v)
        return setGesto({ ...gesto, mudou: true, com })
      }
    }
  }

  function soltou() {
    if (!gesto) return
    setGesto(null)
    switch (gesto.tipo) {
      case 'laco': {
        const [de, ate] = [Math.min(gesto.x0, gesto.x1), Math.max(gesto.x0, gesto.x1)].map(
          (x) => comeco + x * largura,
        ) as [number, number]
        const [cima, baixo] = [Math.min(gesto.y0, gesto.y1), Math.max(gesto.y0, gesto.y1)].map((y) =>
          Math.floor(y * linhas.length),
        ) as [number, number]
        const alturas = new Set(linhas.slice(Math.max(0, cima), baixo + 1).map(({ n }) => n))
        return setSelecao(
          new Set(visiveis.filter(({ i, d, n }) => i < ate && i + d > de && alturas.has(n)).map(({ id }) => id)),
        )
      }
      case 'pinta':
        return editar([...gesto.notas.values()])
      case 'apaga':
        return editar([], [...gesto.ids])
      case 'desenha':
        ultimaDuracao.current = gesto.nota.d
        setSelecao(new Set([gesto.nota.id]))
        return editar([gesto.nota])
      default: {
        if (!gesto.mudou) return
        if (gesto.tipo === 'estica' && gesto.com[0]) ultimaDuracao.current = gesto.com[0].d
        return editar(gesto.com)
      }
    }
  }

  const apagar = (ids: Iterable<string>) => {
    editar([], [...ids])
    setSelecao(new Set())
  }

  // ─── Copiar, colar, duplicar ───────────────────────────────────────────────

  const doTrecho = () => doPadrao.filter(({ i }) => i >= comeco && i < comeco + largura)
  const copiar = () => {
    const notas = escolhidas.length > 0 ? escolhidas : doTrecho()
    if (notas.length === 0) return
    copiadas.current = { notas: notas.map((nota) => ({ ...nota, i: nota.i - comeco })), largura, kit }
    setTemCopia(true)
  }
  const porEm = (notas: Nota[], inicio: number) => {
    const novas = notas.flatMap((nota) => {
      const i = inicio + nota.i
      return i < 0 || i >= fim ? [] : [{ ...nota, id: novoId(), p: padrao.id, i, d: Math.min(nota.d, fim - i) }]
    })
    editar(novas)
    setSelecao(new Set(novas.map(({ id }) => id)))
  }
  const colar = () => {
    const copia = copiadas.current
    if (copia && copia.kit === kit) porEm(copia.notas, comeco)
  }
  const proxima = comeco + largura
  const depois = Math.max(padrao.c, janela.compasso + janela.quantos * 2)
  /** Repete o trecho logo depois dele. No fim do padrão, ele cresce para caber. */
  const duplicar = () => {
    const limite = depois * COMPASSO
    const novas = doTrecho().flatMap((nota) => {
      const i = nota.i + largura
      return i < limite ? [{ ...nota, id: novoId(), i, d: Math.min(nota.d, limite - i) }] : []
    })
    const tamanho = depois > padrao.c ? tamanhoDoPadrao(arranjo.musica, bloco.id, depois) : {}
    if (novas.length === 0 && depois === padrao.c) return
    if (!sala.editar({ ...tamanho, notas: { por: novas } })) return
    setJanela({ ...janela, compasso: janela.compasso + janela.quantos })
    setSelecao(new Set(novas.map(({ id }) => id)))
  }

  const atalhos = useAtual({ apagar, copiar, colar, selecao, escolhidas, editar })
  useEffect(() => {
    const tecla = (evento: KeyboardEvent) => {
      if (zona.current !== 'notas') return
      if (evento.target instanceof Element && evento.target.closest('input:not([type=range]), select, textarea')) return
      const { apagar, copiar, colar, selecao, escolhidas, editar } = atalhos.current
      const comando = evento.ctrlKey || evento.metaKey
      if (comando && evento.code === 'KeyC' && !window.getSelection()?.toString()) copiar()
      else if (comando && evento.code === 'KeyV') colar()
      else if (selecao.size === 0) return
      else if (evento.key === 'Delete' || evento.key === 'Backspace') apagar(selecao)
      else if (evento.key === 'Escape') setSelecao(new Set())
      else if (!kit && (evento.key === 'ArrowUp' || evento.key === 'ArrowDown')) {
        const anda = (evento.key === 'ArrowUp' ? 1 : -1) * (evento.shiftKey ? 12 : 1)
        editar(escolhidas.map((nota) => ({ ...nota, n: Math.min(AGUDA, Math.max(GRAVE, nota.n + anda)) })))
      } else return
      evento.preventDefault()
    }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [kit, zona])

  // ─── O que aparece ─────────────────────────────────────────────────────────

  const mostradas = useMemo(() => {
    if (!gesto || gesto.tipo === 'laco') return visiveis
    if (gesto.tipo === 'apaga') return visiveis.filter(({ id }) => !gesto.ids.has(id))
    const rascunho =
      gesto.tipo === 'desenha' ? [gesto.nota] : gesto.tipo === 'pinta' ? [...gesto.notas.values()] : gesto.com
    const ids = new Set(rascunho.map(({ id }) => id))
    return [...visiveis.filter(({ id }) => !ids.has(id)), ...rascunho]
  }, [gesto, visiveis])
  const linhaDe = useMemo(() => new Map(linhas.map(({ n }, linha) => [n, linha])), [linhas])
  const nome = arranjo.nomes.get(padrao.id) ?? ''
  const usos = sala.blocos.filter(({ p }) => p === padrao.id).length
  const forca =
    escolhidas.length > 0 ? Math.round(escolhidas.reduce((soma, { v }) => soma + v, 0) / escolhidas.length) : 100

  return (
    <section className="est-editor" data-cor={faixa.cor} data-kit={kit || undefined} aria-label={t('editor')}>
      <div className="est-padrao">
        <label>
          <span>{t('padrao')}</span>
          <Campo
            key={padrao.id}
            valor={nome}
            maxLength={LIMITES.nome}
            aria-label={t('nomeDoPadrao')}
            aoMudar={(novo) => sala.editar({ padroes: { por: [{ ...padrao, nome: novo }] } })}
          />
        </label>
        <Numero
          rotulo={t('tamanho')}
          valor={padrao.c}
          min={1}
          max={LIMITES.padrao}
          aoMudar={(c) => arranjo.mudar(tamanhoDoPadrao(arranjo.musica, bloco.id, c))}
        />
        {usos > 1 ? (
          <div className="est-repetido">
            <p>{t('valePara', { count: usos })}</p>
            <button
              type="button"
              className="est-texto"
              title={t('independenteSobre')}
              onClick={() => arranjo.separar(bloco.id)}
            >
              {t('independente')}
            </button>
          </div>
        ) : (
          <p>{t(bloco.c === 1 ? 'ondeTocaUm' : 'ondeToca', { de: bloco.em + 1, ate: bloco.em + bloco.c })}</p>
        )}
      </div>
      <div className="est-editor-barra" role="toolbar" aria-label={t('editor')}>
        <div className="est-grupo">
          <BotaoDesenho
            desenho="antes"
            nome={t('compassoAntes')}
            disabled={janela.compasso === 0}
            onClick={() => setJanela({ ...janela, compasso: Math.max(0, janela.compasso - janela.quantos) })}
          />
          <output className="est-onde">
            {janela.quantos === 1
              ? t('compassoUm', { de: janela.compasso + 1 })
              : t('compassoVarios', {
                  de: janela.compasso + 1,
                  ate: Math.min(padrao.c, janela.compasso + janela.quantos),
                })}
          </output>
          <BotaoDesenho
            desenho="depois"
            nome={t('compassoDepois')}
            disabled={proxima >= fim}
            onClick={() => setJanela({ ...janela, compasso: janela.compasso + janela.quantos })}
          />
        </div>
        <label className="est-escolha">
          <select
            aria-label={t('mostrar')}
            value={janela.quantos}
            onChange={({ currentTarget }) => {
              const quantos = Number(currentTarget.value)
              setJanela({ quantos, compasso: Math.floor(janela.compasso / quantos) * quantos })
            }}
          >
            {[...new Set([1, 2, 4, 8, janela.quantos])].map((quantos) => (
              <option key={quantos} value={quantos}>
                {t('quantosCompassos', { count: quantos })}
              </option>
            ))}
          </select>
        </label>
        <label className="est-escolha">
          <span>{t('grade')}</span>
          <select value={grade} onChange={({ currentTarget }) => setGrade(Number(currentTarget.value))}>
            {GRADES.map((valor) => (
              <option key={valor} value={valor}>
                {t(`grade_${valor}`)}
              </option>
            ))}
          </select>
        </label>
        <div className="est-grupo">
          <button type="button" className="est-texto" aria-pressed={laco} onClick={() => setLaco(!laco)}>
            {t('selecionar')}
          </button>
          <button type="button" className="est-texto" onClick={copiar}>
            {t('copiar')}
          </button>
          <button type="button" className="est-texto" disabled={!temCopia} onClick={colar}>
            {t('colar')}
          </button>
          <button
            type="button"
            className="est-texto"
            disabled={depois > LIMITES.padrao}
            onClick={duplicar}
            title={t('duplicarSobre')}
          >
            {t('duplicar')}
          </button>
          <button
            type="button"
            className="est-texto"
            disabled={doTrecho().length === 0}
            onClick={() => apagar(doTrecho().map(({ id }) => id))}
          >
            {t('limpar')}
          </button>
        </div>
        <label className="est-marca">
          <input
            type="checkbox"
            checked={acompanha}
            onChange={({ currentTarget }) => setAcompanha(currentTarget.checked)}
          />
          {t('acompanhar')}
        </label>
        {escolhidas.length > 0 && (
          <div className="est-grupo est-selecao">
            <span>{t('escolhidas', { count: escolhidas.length })}</span>
            <Deslizante
              rotulo={t('forca')}
              valor={forca}
              min={1}
              max={127}
              passo={1}
              aoMudar={(v) => editar(escolhidas.map((nota) => ({ ...nota, v })))}
            />
            <button type="button" className="est-texto" onClick={() => apagar(selecao)}>
              {t('apagar')}
            </button>
          </div>
        )}
      </div>

      <div ref={rolagem} className="est-rolo" style={variaveis({ '--linhas': linhas.length })}>
        <div className="est-teclas">
          {linhas.map(({ n, nome, tipo, fora, raiz }) => (
            <button
              key={n}
              type="button"
              tabIndex={tipo === 'peca' ? 0 : -1}
              data-tipo={tipo}
              data-fora={fora || undefined}
              data-raiz={raiz || undefined}
              data-acesa={som.acesas.get(`${faixa.id}-${n}`)}
              onPointerDown={() => som.provar(faixa, n)}
              onClick={({ detail }) => detail === 0 && som.provar(faixa, n)}
            >
              {tipo === 'peca' || n % 12 === 0 || raiz ? nome : ''}
            </button>
          ))}
        </div>
        <div
          ref={area}
          className="est-grade"
          role="application"
          aria-label={t('gradeDe', { nome: faixa.nome || t(`som_${faixa.som}`) })}
          data-laco={laco || undefined}
          style={variaveis({
            '--passo': `${(passo / largura) * 100}%`,
            '--tempo': `${(48 / largura) * 100}%`,
            '--compasso': `${(COMPASSO / largura) * 100}%`,
          })}
          onPointerDown={apertou}
          onPointerMove={moveu}
          onPointerUp={soltou}
          onPointerCancel={() => setGesto(null)}
          onContextMenu={(evento) => {
            evento.preventDefault()
            const alvo =
              evento.target instanceof Element
                ? evento.target.closest<HTMLElement>('[data-nota]')?.dataset.nota
                : undefined
            if (alvo) apagar([alvo])
          }}
          onDoubleClick={({ target }) => {
            const alvo =
              target instanceof Element ? target.closest<HTMLElement>('[data-nota]')?.dataset.nota : undefined
            if (alvo && !kit) apagar([alvo])
          }}
        >
          {linhas.map(({ n, tipo, fora, raiz }) => (
            <i
              key={n}
              className="est-linha"
              data-tipo={tipo}
              data-fora={fora || undefined}
              data-raiz={raiz || undefined}
            />
          ))}
          <div className="est-riscos" />
          {mostradas.map((nota) => {
            const linha = linhaDe.get(nota.n)
            if (linha === undefined) return null
            return (
              <div
                key={nota.id}
                className="est-nota-rolo"
                data-nota={nota.id}
                data-escolhida={selecao.has(nota.id) || undefined}
                style={{
                  left: `${((nota.i - comeco) / largura) * 100}%`,
                  width: `${((kit ? Math.max(nota.d, Math.min(passo, 12)) : nota.d) / largura) * 100}%`,
                  top: `${(linha / linhas.length) * 100}%`,
                  height: `${100 / linhas.length}%`,
                  ...variaveis({ '--forca': (0.4 + (nota.v / 127) * 0.6).toFixed(2) }),
                }}
              />
            )
          })}
          {gesto?.tipo === 'laco' && (
            <i
              className="est-laco"
              style={{
                left: `${Math.min(gesto.x0, gesto.x1) * 100}%`,
                top: `${Math.min(gesto.y0, gesto.y1) * 100}%`,
                width: `${Math.abs(gesto.x1 - gesto.x0) * 100}%`,
                height: `${Math.abs(gesto.y1 - gesto.y0) * 100}%`,
              }}
            />
          )}
          <div ref={agulha} className="est-agulha" hidden />
        </div>
      </div>
    </section>
  )
}
