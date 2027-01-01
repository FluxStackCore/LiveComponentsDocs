// As operações sobre os blocos da linha do tempo. Cada uma recebe a música e devolve a mudança, vazia se não há o que fazer.
import {
  type Bloco,
  ehKit,
  type Faixa,
  LIMITES,
  type Mudanca,
  type Musica,
  type Nota,
  novoId,
  type Padrao,
  PECAS,
  type Secao,
  type Som,
} from './musica'

/** O tamanho de um bloco criado do nada, em compassos. */
const NOVO = 4

export const vazia = (mudanca: Mudanca) => Object.keys(mudanca).length === 0
/** Os blocos postos por `criar`, `duplicar` e `colar`, para a tela os deixar escolhidos. */
export function novos({ blocos }: Musica, mudanca: Mudanca): string[] {
  const antes = new Set(blocos.map(({ id }) => id))
  const ids = (mudanca.blocos?.por ?? []).map(({ id }) => id)
  // Eles vêm primeiro. Um id novo mais adiante é a sobra de um bloco cortado, que vem depois da outra metade dele.
  const fim = ids.findIndex((id) => antes.has(id))
  return fim < 0 ? ids : ids.slice(0, fim)
}

const limitar = (valor: number, min: number, max: number) => Math.max(min, Math.min(max, valor))
const fimDe = ({ em, c }: Bloco) => em + c
const porId = <T extends { id: string }>(itens: readonly T[]) => new Map(itens.map((item) => [item.id, item]))

/** O mesmo bloco, tocando só `[de, ate)`. O que soa em cada compasso continua igual, também esticando para trás. */
function trecho(bloco: Bloco, de: number, ate: number, tamanho: number): Bloco {
  const partida = (bloco.de + de - bloco.em) % tamanho
  return { ...bloco, em: de, c: ate - de, de: partida < 0 ? partida + tamanho : partida }
}
/** O que sobra do bloco fora de `[de, ate)`: nada, um pedaço ou dois. */
function fora(bloco: Bloco, de: number, ate: number, tamanho: number): Bloco[] {
  const fim = fimDe(bloco)
  if (ate <= bloco.em || de >= fim) return [bloco]
  const antes = bloco.em < de ? [trecho(bloco, bloco.em, de, tamanho)] : []
  if (fim <= ate) return antes
  return [...antes, { ...trecho(bloco, ate, fim, tamanho), id: antes.length > 0 ? novoId() : bloco.id }]
}

type Depois = Partial<Pick<Musica, 'compassos' | 'padroes' | 'blocos' | 'secoes'>> & { notas?: Nota[] }
/** A mudança que leva a música até as listas dadas. `notas` são só as novas. */
function ate(musica: Musica, { compassos, notas, ...listas }: Depois): Mudanca {
  const mudanca: Mudanca = {}
  const trocar = <T extends { id: string }>(de: readonly T[], para: readonly T[] | undefined) => {
    if (!para) return undefined
    const antes = porId(de)
    const depois = porId(para)
    const por = para.filter((item) => {
      const velho = antes.get(item.id)
      return !velho || (Object.keys(item) as (keyof T)[]).some((campo) => velho[campo] !== item[campo])
    })
    const tirar = de.flatMap(({ id }) => (depois.has(id) ? [] : [id]))
    return por.length + tirar.length > 0 ? { por, tirar } : undefined
  }
  if (compassos !== undefined && compassos !== musica.compassos) mudanca.compassos = compassos
  const padroes = trocar(musica.padroes, listas.padroes)
  const blocos = trocar(musica.blocos, listas.blocos)
  const secoes = trocar(musica.secoes, listas.secoes)
  if (padroes) mudanca.padroes = padroes
  if (blocos) mudanca.blocos = blocos
  if (secoes) mudanca.secoes = secoes
  if (notas && notas.length > 0) mudanca.notas = { por: notas }
  return mudanca
}

/** Põe os blocos onde eles pedem, abrindo espaço: corta ou tira o que fica embaixo, e a música cresce se for preciso. */
function assentar(musica: Musica, postos: readonly Bloco[], copias: { padroes: Padrao[]; notas: Nota[] } = NADA) {
  const padroes = porId([...musica.padroes, ...copias.padroes])
  const faixaDe = ({ p }: Bloco) => padroes.get(p)?.f ?? ''
  const movidos = new Set(postos.map(({ id }) => id))
  const faixas = Map.groupBy(
    musica.blocos.filter(({ id }) => !movidos.has(id)),
    faixaDe,
  )
  for (const posto of postos) {
    const f = faixaDe(posto)
    const ficam = (faixas.get(f) ?? []).flatMap((bloco) =>
      fora(bloco, posto.em, fimDe(posto), padroes.get(bloco.p)?.c ?? 1),
    )
    faixas.set(f, [...ficam, posto])
  }
  return ate(musica, {
    compassos: Math.max(musica.compassos, ...postos.map(fimDe)),
    padroes: [...padroes.values()],
    blocos: [...faixas.values()].flat().sort((a, b) => Number(movidos.has(b.id)) - Number(movidos.has(a.id))),
    notas: copias.notas,
  })
}
const NADA = { padroes: [], notas: [] }

// ─── Padrões ─────────────────────────────────────────────────────────────────

const letra = (n: number): string => (n < 26 ? '' : letra(Math.floor(n / 26) - 1)) + String.fromCharCode(65 + (n % 26))
function letraLivre(usados: ReadonlySet<string>) {
  let n = 0
  while (usados.has(letra(n))) n++
  return letra(n)
}

/** O nome de cada padrão na tela. Quem não tem um ganha a primeira letra livre da faixa: A, B, C. */
export function nomesDosPadroes({ padroes }: Pick<Musica, 'padroes'>): Map<string, string> {
  const nomes = new Map<string, string>()
  for (const daFaixa of Map.groupBy(padroes, ({ f }) => f).values()) {
    const usados = new Set(daFaixa.map(({ nome }) => nome))
    for (const { id, nome } of daFaixa) {
      const mostra = nome || letraLivre(usados)
      usados.add(mostra)
      nomes.set(id, mostra)
    }
  }
  return new Map(padroes.map(({ id }) => [id, nomes.get(id) ?? '']))
}
/** Um nome que a faixa ainda não usa. Letra vira a próxima letra, e "Solo" vira "Solo 2". */
function nomeLivre(musica: Musica, f: string, base = ''): string {
  const nomes = nomesDosPadroes(musica)
  const usados = new Set(musica.padroes.flatMap(({ id, f: dele }) => (dele === f ? (nomes.get(id) ?? []) : [])))
  if (base && !usados.has(base)) return base
  if (/^[A-Z]{0,2}$/.test(base)) return letraLivre(usados)
  const raiz = base.replace(/ \d+$/, '').slice(0, LIMITES.nome - 4)
  let n = 2
  while (usados.has(`${raiz} ${n}`)) n++
  return `${raiz} ${n}`
}

function copiaDoPadrao(musica: Musica, padrao: Padrao, notas: readonly Nota[], f = padrao.f) {
  const base = nomesDosPadroes(musica).get(padrao.id) ?? padrao.nome
  const copia: Padrao = { ...padrao, id: novoId(), f, nome: nomeLivre(musica, f, base) }
  return { padrao: copia, notas: notas.map((nota): Nota => ({ ...nota, id: novoId(), p: copia.id })) }
}

/** As notas de um som servem no outro: os dois são melódicos, ou são kits com as mesmas peças. */
export const combinam = (um: Som, outro: Som) =>
  ehKit(um) || ehKit(outro) ? ehKit(um) && ehKit(outro) && PECAS[um] === PECAS[outro] : true
const servem = (uma?: Faixa, outra?: Faixa) => uma !== undefined && outra !== undefined && combinam(uma.som, outra.som)

/** Um padrão novo só para estes blocos. Os outros que tocavam o mesmo ficam como estão. */
export function independente(musica: Musica, ids: Iterable<string>): Mudanca {
  const escolhidos = new Set(ids)
  const usos = Map.groupBy(musica.blocos, ({ p }) => p)
  let atual = musica
  const notas: Nota[] = []
  const novosPadroes = new Map<string, string>()
  for (const padrao of musica.padroes) {
    const blocos = usos.get(padrao.id) ?? []
    const meus = blocos.filter(({ id }) => escolhidos.has(id))
    if (meus.length === 0 || meus.length === blocos.length) continue
    const delas = musica.notas.filter(({ p }) => p === padrao.id)
    const copia = copiaDoPadrao(atual, padrao, delas)
    atual = { ...atual, padroes: [...atual.padroes, copia.padrao] }
    notas.push(...copia.notas)
    novosPadroes.set(padrao.id, copia.padrao.id)
  }
  const blocos = musica.blocos.map((bloco) => {
    const p = escolhidos.has(bloco.id) ? novosPadroes.get(bloco.p) : undefined
    return p ? { ...bloco, p } : bloco
  })
  return ate(musica, { padroes: atual.padroes, blocos, notas })
}

/** Muda o tamanho do padrão do bloco. O bloco que o mostrava inteiro cresce junto, se houver lugar. */
export function tamanhoDoPadrao(musica: Musica, id: string, compassos: number): Mudanca {
  const bloco = musica.blocos.find((este) => este.id === id)
  const padrao = musica.padroes.find((este) => este.id === bloco?.p)
  if (!bloco || !padrao) return {}
  const c = limitar(compassos, 1, LIMITES.padrao)
  const cresce = c > padrao.c && bloco.c === padrao.c && bloco.de === 0
  const blocos = musica.blocos.map((este) => {
    if (este.id === id && cresce) return { ...este, c: Math.min(c, livreEm(musica, padrao.f, este.em, id)) }
    return este.p === padrao.id ? { ...este, de: este.de % c } : este
  })
  return ate(musica, {
    compassos: Math.max(musica.compassos, ...blocos.map(fimDe)),
    padroes: musica.padroes.map((este) => (este === padrao ? { ...padrao, c } : este)),
    blocos,
  })
}

// ─── Blocos ──────────────────────────────────────────────────────────────────

/** Quantos compassos livres há na faixa a partir deste ponto. Zero em cima de um bloco. */
function livreEm(musica: Musica, f: string, em: number, menos = ''): number {
  const padroes = porId(musica.padroes)
  let livre = LIMITES.compassos - em
  for (const bloco of musica.blocos) {
    if (bloco.id === menos || padroes.get(bloco.p)?.f !== f || fimDe(bloco) <= em) continue
    livre = Math.min(livre, Math.max(0, bloco.em - em))
  }
  return livre
}

/** Um bloco novo, com um padrão vazio, num lugar sem nenhum. */
export function criar(musica: Musica, f: string, em: number): Mudanca {
  if (!musica.faixas.some(({ id }) => id === f)) return {}
  const ateOFim = em < musica.compassos ? musica.compassos - em : NOVO
  const c = Math.min(NOVO, ateOFim, livreEm(musica, f, em))
  if (c < 1) return {}
  const padrao: Padrao = { id: novoId(), f, nome: nomeLivre(musica, f), c }
  return assentar(musica, [{ id: novoId(), p: padrao.id, em, c, de: 0 }], { padroes: [padrao], notas: [] })
}

export const apagar = (ids: Iterable<string>): Mudanca => {
  const tirar = [...ids]
  return tirar.length > 0 ? { blocos: { tirar } } : {}
}

/**
 * Anda no tempo e troca de faixa. Em outra faixa vai uma cópia do padrão; se todos os blocos dele vão juntos, é o próprio
 * padrão que muda. Se algum bloco não combina com a faixa em que cairia, todos ficam nas suas.
 */
export function mover(
  musica: Musica,
  ids: Iterable<string>,
  { compassos, faixas = 0 }: { compassos: number; faixas?: number },
): Mudanca {
  const escolhidos = new Set(ids)
  const blocos = musica.blocos.filter(({ id }) => escolhidos.has(id))
  if (blocos.length === 0) return {}
  const anda = limitar(
    compassos,
    -Math.min(...blocos.map(({ em }) => em)),
    LIMITES.compassos - Math.max(...blocos.map(fimDe)),
  )
  const padroes = porId(musica.padroes)
  const ordem = new Map(musica.faixas.map(({ id }, lugar) => [id, lugar]))
  const faixaPara = (p: string, desce: number) => musica.faixas[(ordem.get(padroes.get(p)?.f ?? '') ?? -99) + desce]
  const usados = new Set(blocos.map(({ p }) => p))
  const desce = [...usados].every((p) => servem(faixaPara(p, 0), faixaPara(p, faixas))) ? faixas : 0
  if (anda === 0 && desce === 0) return {}

  const copias = { padroes: [] as Padrao[], notas: [] as Nota[] }
  const novo = new Map<string, string>()
  for (const p of desce === 0 ? [] : usados) {
    const padrao = padroes.get(p)
    const alvo = faixaPara(p, desce)
    if (!padrao || !alvo) continue
    const atual = { ...musica, padroes: [...musica.padroes, ...copias.padroes] }
    const sozinho = musica.blocos.every((bloco) => bloco.p !== p || escolhidos.has(bloco.id))
    const notas = sozinho ? [] : musica.notas.filter((nota) => nota.p === p)
    const copia = copiaDoPadrao(atual, padrao, notas, alvo.id)
    copias.padroes.push(sozinho ? { ...copia.padrao, id: p } : copia.padrao)
    copias.notas.push(...copia.notas)
    if (!sozinho) novo.set(p, copia.padrao.id)
  }
  const postos = blocos.map((bloco) => ({ ...bloco, em: bloco.em + anda, p: novo.get(bloco.p) ?? bloco.p }))
  return assentar(musica, postos, copias)
}

export function esticar(musica: Musica, id: string, ponta: 'inicio' | 'fim', anda: number): Mudanca {
  const bloco = musica.blocos.find((este) => este.id === id)
  const tamanho = musica.padroes.find((padrao) => padrao.id === bloco?.p)?.c
  if (!bloco || !tamanho) return {}
  const fim = fimDe(bloco)
  const novo =
    ponta === 'inicio'
      ? trecho(bloco, limitar(bloco.em + anda, 0, fim - 1), fim, tamanho)
      : trecho(bloco, bloco.em, limitar(fim + anda, bloco.em + 1, LIMITES.compassos), tamanho)
  return assentar(musica, [novo])
}

/** Parte em dois os blocos por onde o ponto passa. Se ele não passa por nenhum, cada bloco é partido ao meio. */
export function dividir(musica: Musica, ids: Iterable<string>, ponto: number): Mudanca {
  const escolhidos = new Set(ids)
  const padroes = porId(musica.padroes)
  const corta = (bloco: Bloco) => bloco.em < ponto && ponto < fimDe(bloco)
  const noPonto = musica.blocos.some((bloco) => escolhidos.has(bloco.id) && corta(bloco))
  const blocos = musica.blocos.flatMap((bloco) => {
    if (!escolhidos.has(bloco.id) || bloco.c < 2 || (noPonto && !corta(bloco))) return [bloco]
    const em = noPonto ? ponto : bloco.em + Math.floor(bloco.c / 2)
    return fora(bloco, em, em, padroes.get(bloco.p)?.c ?? 1)
  })
  return ate(musica, { blocos })
}

/** Repete os blocos logo depois deles, com os mesmos padrões. */
export function duplicar(musica: Musica, ids: Iterable<string>): Mudanca {
  const copia = copiar(musica, ids, '')
  return colar(musica, copia, '', copia.em + copia.c)
}

export interface Copia {
  em: number
  c: number
  /** A faixa que estava escolhida ao copiar. Colar com outra escolhida desloca tudo pela mesma distância. */
  f: string
  blocos: Bloco[]
  padroes: Padrao[]
  notas: Nota[]
}

/** Leva também os padrões e as notas: dá para colar depois de apagar o original. */
export function copiar(musica: Musica, ids: Iterable<string>, f: string): Copia {
  const escolhidos = new Set(ids)
  const blocos = musica.blocos.filter(({ id }) => escolhidos.has(id))
  const usados = new Set(blocos.map(({ p }) => p))
  const em = Math.min(...blocos.map((bloco) => bloco.em), LIMITES.compassos)
  return {
    ...{ em, c: Math.max(em, ...blocos.map(fimDe)) - em, f, blocos },
    padroes: musica.padroes.filter(({ id }) => usados.has(id)),
    notas: musica.notas.filter(({ p }) => usados.has(p)),
  }
}

const desenho = (notas: readonly Nota[] = []) =>
  notas
    .map(({ i, d, n, v }) => `${i}.${d}.${n}.${v}`)
    .sort()
    .join()

/** Cola no compasso dado. Usa o padrão que já existe na faixa; só quando não há um igual é que ele entra de novo. */
export function colar(musica: Musica, copia: Copia, f: string, em: number): Mudanca {
  const ordem = new Map(musica.faixas.map(({ id }, lugar) => [id, lugar]))
  const anda = (ordem.get(f) ?? 0) - (ordem.get(copia.f) ?? ordem.get(f) ?? 0)
  const faixaPara = (padrao: Padrao, desce: number) => musica.faixas[(ordem.get(padrao.f) ?? -99) + desce]
  const cabe = copia.padroes.every((padrao) => servem(faixaPara(padrao, 0), faixaPara(padrao, anda)))
  const porDesenho = new Map<string, string>()
  const notasDe = Map.groupBy(musica.notas, ({ p }) => p)
  for (const { id, f: dele, c } of musica.padroes) porDesenho.set(`${dele} ${c} ${desenho(notasDe.get(id))}`, id)
  const copiadas = Map.groupBy(copia.notas, ({ p }) => p)
  const copias = { padroes: [] as Padrao[], notas: [] as Nota[] }
  const padraoNovo = new Map<string, string>()
  for (const padrao of copia.padroes) {
    const alvo = faixaPara(padrao, cabe ? anda : 0)
    if (!alvo) continue
    const notas = copiadas.get(padrao.id) ?? []
    const jaTem =
      musica.padroes.find(({ id, f: dele }) => id === padrao.id && dele === alvo.id)?.id ??
      porDesenho.get(`${alvo.id} ${padrao.c} ${desenho(notas)}`)
    if (jaTem) {
      padraoNovo.set(padrao.id, jaTem)
      continue
    }
    const nova = copiaDoPadrao({ ...musica, padroes: [...musica.padroes, ...copias.padroes] }, padrao, notas, alvo.id)
    copias.padroes.push(nova.padrao)
    copias.notas.push(...nova.notas)
    padraoNovo.set(padrao.id, nova.padrao.id)
  }
  const tamanhos = porId([...musica.padroes, ...copias.padroes])
  const postos = copia.blocos.flatMap((bloco): Bloco[] => {
    const p = padraoNovo.get(bloco.p)
    const inicio = bloco.em - copia.em + em
    if (!p || inicio >= LIMITES.compassos) return []
    const c = Math.min(bloco.c, LIMITES.compassos - inicio)
    return [{ id: novoId(), p, em: inicio, c, de: bloco.de % (tamanhos.get(p)?.c ?? 1) }]
  })
  return postos.length > 0 ? assentar(musica, postos, copias) : {}
}

// ─── A música inteira ────────────────────────────────────────────────────────

/** Onde a seção começa e acaba: na próxima, ou no fim da música. */
export function trechoDaSecao({ secoes, compassos }: Musica, id: string): { de: number; ate: number } | null {
  const secao = secoes.find((esta) => esta.id === id)
  if (!secao) return null
  const depois = secoes.flatMap(({ em }) => (em > secao.em ? [em] : []))
  return { de: secao.em, ate: Math.min(compassos, ...depois) }
}

function abrir(musica: Musica, em: number, quantos: number) {
  const padroes = porId(musica.padroes)
  const blocos = musica.blocos
    .flatMap((bloco) => fora(bloco, em, em, padroes.get(bloco.p)?.c ?? 1))
    .map((bloco) => (bloco.em >= em ? { ...bloco, em: bloco.em + quantos } : bloco))
  const secoes = musica.secoes.map((secao) => (secao.em >= em ? { ...secao, em: secao.em + quantos } : secao))
  return { compassos: musica.compassos + quantos, blocos, secoes }
}

/** Compassos vazios neste ponto. O bloco que passava por ele é partido, e o resto da música vai para a frente. */
export function inserirCompassos(musica: Musica, em: number, quantos: number): Mudanca {
  if (quantos < 1 || musica.compassos + quantos > LIMITES.compassos) return {}
  return ate(musica, abrir(musica, em, quantos))
}

/** Tira os compassos com o que toca neles, e puxa o resto. A seção que ainda tem compassos continua. */
export function tirarCompassos(musica: Musica, em: number, quantos: number): Mudanca {
  const fim = Math.min(musica.compassos, em + quantos)
  const saem = fim - em
  if (saem < 1 || saem >= musica.compassos) return {}
  const padroes = porId(musica.padroes)
  const blocos = musica.blocos.flatMap((bloco) => {
    const tamanho = padroes.get(bloco.p)?.c ?? 1
    const sobram = fora(bloco, em, fim, tamanho).map((este) =>
      este.em >= fim ? { ...este, em: este.em - saem } : este,
    )
    const [antes, depois] = sobram
    // As duas pontas se encontram no mesmo lugar do padrão: volta a ser um bloco só.
    if (antes && depois && (antes.de + antes.c) % tamanho === depois.de) return [{ ...antes, c: antes.c + depois.c }]
    return sobram
  })
  const secoes = musica.secoes.flatMap((secao): Secao[] => {
    if (secao.em < em) return [secao]
    if (secao.em >= fim) return [{ ...secao, em: secao.em - saem }]
    return (trechoDaSecao(musica, secao.id)?.ate ?? 0) > fim ? [{ ...secao, em }] : []
  })
  return ate(musica, { compassos: musica.compassos - saem, blocos, secoes })
}

/** A seção de novo, logo depois dela, com os mesmos padrões. O resto da música vai para a frente. */
export function duplicarSecao(musica: Musica, id: string): Mudanca {
  const secao = musica.secoes.find((esta) => esta.id === id)
  const onde = trechoDaSecao(musica, id)
  if (!secao || !onde) return {}
  const quantos = onde.ate - onde.de
  if (musica.compassos + quantos > LIMITES.compassos) return {}
  const padroes = porId(musica.padroes)
  const { compassos, blocos, secoes } = abrir(musica, onde.ate, quantos)
  const copias = musica.blocos.flatMap((bloco): Bloco[] => {
    const de = Math.max(onde.de, bloco.em)
    const fim = Math.min(onde.ate, fimDe(bloco))
    if (de >= fim) return []
    return [{ ...trecho(bloco, de, fim, padroes.get(bloco.p)?.c ?? 1), id: novoId(), em: de + quantos }]
  })
  return ate(musica, {
    compassos,
    blocos: [...blocos, ...copias],
    secoes: [...secoes, { ...secao, id: novoId(), em: onde.ate }],
  })
}
