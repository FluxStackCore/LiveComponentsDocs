'use client'
// O que está escolhido na linha do tempo, e o que os botões e as teclas fazem com isso.
import { useCallback, useMemo, useRef, useState } from 'react'
import {
  apagar,
  colar,
  type Copia,
  copiar,
  criar,
  dividir,
  duplicar,
  independente,
  nomesDosPadroes,
  novos,
  vazia,
} from '@shared/estudio/arranjo'
import type { Bloco, Mudanca, Musica } from '@shared/estudio/musica'
import type { Traduzir } from './pecas'
import { useAtual } from './useAtual'
import type { Sala } from './useSala'

/** O pedaço do padrão que o editor mostra, em compassos. */
export interface Janela {
  compasso: number
  quantos: number
}
/** Um lugar na linha do tempo: onde se cola, se cria e se anda com as setas. */
export interface Lugar {
  faixa: string
  compasso: number
}

const NENHUM: ReadonlySet<string> = new Set()
const distancia = ({ em, c }: Bloco, compasso: number) => Math.max(em - compasso, compasso - (em + c - 1), 0)

export function useArranjo(sala: Sala, t: Traduzir) {
  const { dados, faixas, padroes, blocos, secoes, notas } = sala
  const musica = useMemo(
    (): Musica => ({ ...dados, faixas, padroes, blocos, secoes, notas }),
    [dados, faixas, padroes, blocos, secoes, notas],
  )
  const nomes = useMemo(() => nomesDosPadroes({ padroes }), [padroes])
  const porPadrao = useMemo(() => new Map(padroes.map((padrao) => [padrao.id, padrao])), [padroes])

  const [lugar, setLugar] = useState<Lugar>({ faixa: '', compasso: 0 })
  const [marcados, setMarcados] = useState(NENHUM)
  const [aberto, setAberto] = useState('')
  const [pedida, setJanela] = useState<Janela>({ compasso: 0, quantos: 1 })
  const [secaoPedida, setSecao] = useState('')
  const copia = useRef<Copia>(undefined)
  const [temCopia, setTemCopia] = useState(false)

  // Outra pessoa pode ter tirado o que estava escolhido aqui: vale o que ainda existe.
  const faixa = faixas.find(({ id }) => id === lugar.faixa) ?? faixas[0]
  const daFaixa = blocos.filter(({ p }) => porPadrao.get(p)?.f === faixa?.id)
  const bloco =
    daFaixa.find(({ id }) => id === aberto) ??
    daFaixa.reduce<Bloco | undefined>(
      (perto, este) => (perto && distancia(perto, lugar.compasso) <= distancia(este, lugar.compasso) ? perto : este),
      undefined,
    )
  const padrao = bloco && porPadrao.get(bloco.p)
  const secao = secoes.find(({ id }) => id === secaoPedida)
  const quantos = Math.min(pedida.quantos, padrao?.c ?? 1)
  const janela: Janela = { quantos, compasso: Math.min(pedida.compasso, Math.max(0, (padrao?.c ?? 1) - quantos)) }

  const agora = useAtual({
    musica,
    porPadrao,
    marcados,
    bloco,
    faixa,
    lugar,
    editar: sala.editar,
    avisar: sala.setAviso,
  })

  const acoes = useMemo(() => {
    const irPara = (faixa: string, compasso: number) => setLugar({ faixa, compasso })
    /** Mostra o bloco no editor, na parte do padrão que soa neste compasso da música. */
    const abrir = (id: string, compasso?: number) => {
      // biome-ignore lint/nursery/useReactCompiler: `agora` é uma ref, a mesma sempre
      const { musica, porPadrao } = agora.current
      const alvo = musica.blocos.find((este) => este.id === id)
      const padrao = alvo && porPadrao.get(alvo.p)
      if (!padrao) return
      const onde = compasso ?? alvo.em
      const dele = (alvo.de + Math.max(0, onde - alvo.em)) % padrao.c
      setAberto(id)
      irPara(padrao.f, onde)
      setJanela(({ quantos }) => ({ quantos, compasso: Math.floor(dele / quantos) * quantos }))
    }
    /** Faz a mudança. Uma vazia, aqui, é a que não coube na música. */
    const mudar = (mudanca: Mudanca): boolean => {
      if (!vazia(mudanca)) return agora.current.editar(mudanca)
      agora.current.avisar(t('naoCabe'))
      return false
    }
    const por = (mudanca: Mudanca, { faixa, compasso }: Lugar) => {
      const { musica } = agora.current
      if (!mudar(mudanca)) return
      const ids = novos(musica, mudanca)
      setMarcados(new Set(ids))
      setSecao('')
      setAberto(ids[0] ?? '')
      setJanela(({ quantos }) => ({ quantos, compasso: 0 }))
      irPara(faixa, compasso)
    }
    const escolhidos = () => {
      const { marcados, musica } = agora.current
      return musica.blocos.filter(({ id }) => marcados.has(id))
    }
    const copiarEstes = (): Copia | undefined => {
      const ids = escolhidos().map(({ id }) => id)
      return ids.length > 0 ? copiar(agora.current.musica, ids, agora.current.faixa?.id ?? '') : undefined
    }
    return {
      abrir,
      mudar,
      escolher(id: string, { compasso, somar = false }: { compasso?: number; somar?: boolean } = {}) {
        const juntos = new Set(somar ? agora.current.marcados : [])
        setSecao('')
        if (somar && juntos.delete(id)) return setMarcados(juntos)
        setMarcados(juntos.add(id))
        abrir(id, compasso)
      },
      marcar: (ids: ReadonlySet<string>) => {
        setSecao('')
        setMarcados(ids)
        const [primeiro] = ids
        if (primeiro) abrir(primeiro)
      },
      irPara(faixa: string, compasso: number, { somar = false } = {}) {
        setSecao('')
        if (!somar) setMarcados(NENHUM)
        setAberto('')
        irPara(faixa, compasso)
      },
      escolherFaixa(id: string) {
        setMarcados(NENHUM)
        setSecao('')
        setAberto('')
        irPara(id, agora.current.lugar.compasso)
      },
      escolherSecao(id: string) {
        setMarcados(NENHUM)
        setSecao(id)
      },
      soltar() {
        setMarcados(NENHUM)
        setSecao('')
      },
      /** Move ou estica, e o lugar escolhido acompanha o bloco. */
      levar(mudanca: Mudanca, id: string) {
        const { musica, porPadrao } = agora.current
        if (vazia(mudanca) || !mudar(mudanca)) return
        const ficou =
          mudanca.blocos?.por?.find((este) => este.id === id) ?? musica.blocos.find((este) => este.id === id)
        const padrao = mudanca.padroes?.por?.find((este) => este.id === ficou?.p) ?? porPadrao.get(ficou?.p ?? '')
        if (!ficou || !padrao) return
        setAberto(id)
        irPara(padrao.f, ficou.em)
      },
      criar(onde: Lugar) {
        const { musica, porPadrao } = agora.current
        const ocupado = musica.blocos.find(
          (este) => porPadrao.get(este.p)?.f === onde.faixa && distancia(este, onde.compasso) === 0,
        )
        if (ocupado) return abrir(ocupado.id, onde.compasso)
        por(criar(musica, onde.faixa, onde.compasso), onde)
      },
      copiar() {
        const nova = copiarEstes()
        if (!nova) return
        copia.current = nova
        setTemCopia(true)
        // Colar em seguida põe logo depois do que foi copiado.
        setLugar({ faixa: nova.f, compasso: nova.em + nova.c })
      },
      colar() {
        const { musica, faixa, lugar } = agora.current
        if (!copia.current || !faixa) return
        const { compasso } = lugar
        por(colar(musica, copia.current, faixa.id, compasso), { faixa: faixa.id, compasso: compasso + copia.current.c })
      },
      duplicar() {
        const original = copiarEstes()
        if (!original) return
        const em = original.em + original.c
        por(duplicar(agora.current.musica, agora.current.marcados), { faixa: original.f, compasso: em })
      },
      dividir(ponto: number) {
        const { musica } = agora.current
        const ids = escolhidos().flatMap(({ id, c }) => (c > 1 ? [id] : []))
        if (ids.length > 0) mudar(dividir(musica, ids, ponto))
      },
      apagar() {
        const ids = escolhidos().map(({ id }) => id)
        if (ids.length > 0 && mudar(apagar(ids))) setMarcados(NENHUM)
      },
      separar(id: string) {
        mudar(independente(agora.current.musica, [id]))
      },
    }
  }, [t])

  const recomecar = useCallback(() => {
    setLugar({ faixa: '', compasso: 0 })
    setMarcados(NENHUM)
    setAberto('')
    setSecao('')
    setJanela({ compasso: 0, quantos: 1 })
    copia.current = undefined
    setTemCopia(false)
  }, [])

  return {
    ...{ musica, nomes, porPadrao, faixa, daFaixa, bloco, padrao, secao, marcados, lugar, janela, setJanela, temCopia },
    ...acoes,
    recomecar,
  }
}
export type Arranjo = ReturnType<typeof useArranjo>
