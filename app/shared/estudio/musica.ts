// O que é uma música do estúdio. O servidor confere com isto o que chega, e a tela usa os mesmos limites e tipos.

/** Tiques por tempo: cabe semicolcheia (12), fusa (6) e tercina de colcheia (16) sem quebrar. */
export const TEMPO = 48
export const COMPASSO = TEMPO * 4
export const LIMITES = {
  ...{ faixas: 24, notas: 8000, compassos: 160, padroes: 200, blocos: 800, secoes: 24 },
  /** O maior padrão, em compassos. */
  padrao: 32,
  /** Notas num envio. */
  porVez: 600,
  nome: 28,
} as const
export const BPM = { min: 50, max: 200 } as const

/** Na ordem do menu, por família. */
export const SONS = [
  { id: 'bateria', familia: 'batidas', kit: true },
  { id: 'eletronica', familia: 'batidas', kit: true },
  { id: 'percussao', familia: 'batidas', kit: true },
  { id: 'piano', familia: 'teclas', kit: false },
  { id: 'eletrico', familia: 'teclas', kit: false },
  { id: 'orgao', familia: 'teclas', kit: false },
  { id: 'cravo', familia: 'teclas', kit: false },
  { id: 'sanfona', familia: 'teclas', kit: false },
  { id: 'violao', familia: 'dedilhadas', kit: false },
  { id: 'guitarra', familia: 'dedilhadas', kit: false },
  { id: 'distorcida', familia: 'dedilhadas', kit: false },
  { id: 'cavaquinho', familia: 'dedilhadas', kit: false },
  { id: 'harpa', familia: 'dedilhadas', kit: false },
  { id: 'baixo', familia: 'graves', kit: false },
  { id: 'contrabaixo', familia: 'graves', kit: false },
  { id: 'grave', familia: 'graves', kit: false },
  { id: 'acido', familia: 'graves', kit: false },
  { id: 'cordas', familia: 'arcos', kit: false },
  { id: 'violino', familia: 'arcos', kit: false },
  { id: 'violoncelo', familia: 'arcos', kit: false },
  { id: 'pizzicato', familia: 'arcos', kit: false },
  { id: 'flauta', familia: 'sopros', kit: false },
  { id: 'clarinete', familia: 'sopros', kit: false },
  { id: 'saxofone', familia: 'sopros', kit: false },
  { id: 'trompete', familia: 'sopros', kit: false },
  { id: 'metais', familia: 'sopros', kit: false },
  { id: 'gaita', familia: 'sopros', kit: false },
  { id: 'vibrafone', familia: 'sinos', kit: false },
  { id: 'marimba', familia: 'sinos', kit: false },
  { id: 'kalimba', familia: 'sinos', kit: false },
  { id: 'caixinha', familia: 'sinos', kit: false },
  { id: 'solo', familia: 'sintetizadores', kit: false },
  { id: 'almofada', familia: 'sintetizadores', kit: false },
  { id: 'gotas', familia: 'sintetizadores', kit: false },
  { id: 'coral', familia: 'sintetizadores', kit: false },
] as const
export type Som = (typeof SONS)[number]['id']
export type Familia = (typeof SONS)[number]['familia']

const BATERIA = [
  { n: 49, nome: 'prato' },
  { n: 51, nome: 'conducao' },
  { n: 46, nome: 'chimbalAberto' },
  { n: 42, nome: 'chimbal' },
  { n: 50, nome: 'tomAgudo' },
  { n: 45, nome: 'tomMedio' },
  { n: 41, nome: 'tomGrave' },
  { n: 39, nome: 'palmas' },
  { n: 38, nome: 'caixa' },
  { n: 36, nome: 'bumbo' },
] as const

/** As peças de cada kit, de cima para baixo na grade. O número é o do padrão General MIDI, para o .mid abrir em todo lugar. */
export const PECAS = {
  bateria: BATERIA,
  eletronica: BATERIA,
  percussao: [
    { n: 67, nome: 'agogoAgudo' },
    { n: 68, nome: 'agogoGrave' },
    { n: 75, nome: 'clave' },
    { n: 65, nome: 'tamborim' },
    { n: 54, nome: 'pandeiro' },
    { n: 70, nome: 'ganza' },
    { n: 73, nome: 'recoReco' },
    { n: 78, nome: 'cuica' },
    { n: 63, nome: 'conga' },
    { n: 86, nome: 'surdoAbafado' },
    { n: 87, nome: 'surdo' },
  ],
} as const
export type Peca = (typeof PECAS)[keyof typeof PECAS][number]['nome']

export const ehKit = (som: Som): som is keyof typeof PECAS => Object.hasOwn(PECAS, som)

export const ESCALAS = {
  todas: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
  maior: [0, 2, 4, 5, 7, 9, 11],
  menor: [0, 2, 3, 5, 7, 8, 10],
  pentaMaior: [0, 2, 4, 7, 9],
  pentaMenor: [0, 3, 5, 7, 10],
  blues: [0, 3, 5, 6, 7, 10],
} as const
export type Escala = keyof typeof ESCALAS

export interface Faixa {
  id: string
  nome: string
  som: Som
  /** 1 a 8: a cor da faixa na tela. */
  cor: number
  volume: number
  /** -1 é tudo à esquerda, 1 à direita. */
  lado: number
  mudo: boolean
  brilho: number
  sala: number
  eco: number
}

/**
 * Um desenho de notas de uma faixa. Ele aparece na música pelos blocos: mudar uma nota aqui muda todas as repetições.
 * Padrão sem nenhum bloco some, com as notas dele.
 */
export interface Padrao {
  id: string
  /** A faixa. */
  f: string
  nome: string
  /** Tamanho, em compassos. */
  c: number
}

/** Um pedaço da linha do tempo que toca um padrão. Maior que ele, repete; menor, corta. Tudo em compassos. */
export interface Bloco {
  id: string
  /** O padrão. */
  p: string
  /** Onde começa na música. */
  em: number
  c: number
  /** De que compasso do padrão ele parte: é o que sobra ao dividir um bloco em dois. */
  de: number
}

/** Introdução, verso, refrão. Vai até a próxima seção, ou até o fim da música. */
export interface Secao {
  id: string
  nome: string
  em: number
}

/** Uma nota. Os nomes são de uma letra porque são milhares delas viajando: padrão, início dentro dele, duração, nota e volume. */
export interface Nota {
  id: string
  p: string
  i: number
  d: number
  n: number
  v: number
}

export interface Dados {
  nome: string
  bpm: number
  suingue: number
  compassos: number
  /** 0 é dó, 11 é si. */
  tom: number
  escala: Escala
}

export interface Musica extends Dados {
  faixas: Faixa[]
  padroes: Padrao[]
  blocos: Bloco[]
  secoes: Secao[]
  notas: Nota[]
}

export const DADOS: Dados = { nome: '', bpm: 100, suingue: 0, compassos: 8, tom: 0, escala: 'todas' }

const ID = /^[a-z0-9]{1,16}$/i
export const novoId = () => Math.random().toString(36).slice(2, 10).padEnd(8, '0')

type Cru = Record<string, unknown>
const objeto = (valor: unknown): Cru => (typeof valor === 'object' && valor !== null ? (valor as Cru) : {})

export function entre(valor: unknown, min: number, max: number, padrao: number): number {
  const numero = typeof valor === 'number' ? valor : Number.NaN
  return Number.isFinite(numero) ? Math.min(max, Math.max(min, numero)) : padrao
}
const inteiro = (valor: unknown, min: number, max: number, padrao: number) => Math.round(entre(valor, min, max, padrao))
/** Duas casas bastam para um botão de volume, e a mudança viaja menor. */
const fracao = (valor: unknown, min: number, max: number, padrao: number) =>
  Math.round(entre(valor, min, max, padrao) * 100) / 100

export function limparNome(valor: unknown, padrao = ''): string {
  if (typeof valor !== 'string') return padrao
  return valor.replace(/\p{C}/gu, '').replace(/\s+/g, ' ').trimStart().slice(0, LIMITES.nome)
}

/** Só os campos que vieram, cada um dentro do limite. */
export function limparDados(valor: unknown, atual: Dados): Dados {
  const cru = objeto(valor)
  return {
    nome: limparNome(cru.nome, atual.nome),
    bpm: inteiro(cru.bpm, BPM.min, BPM.max, atual.bpm),
    suingue: inteiro(cru.suingue, 0, 100, atual.suingue),
    compassos: inteiro(cru.compassos, 1, LIMITES.compassos, atual.compassos),
    tom: inteiro(cru.tom, 0, 11, atual.tom),
    escala:
      typeof cru.escala === 'string' && Object.hasOwn(ESCALAS, cru.escala) ? (cru.escala as Escala) : atual.escala,
  }
}

export function criarFaixa(som: Som, id = novoId(), cor = 1, mais: Partial<Faixa> = {}): Faixa {
  return { id, nome: '', som, cor, volume: 0.8, lado: 0, mudo: false, brilho: 1, sala: 0.15, eco: 0, ...mais }
}

export function limparFaixa(valor: unknown, atual: Faixa): Faixa {
  const cru = objeto(valor)
  return {
    id: atual.id,
    nome: limparNome(cru.nome, atual.nome),
    som: SONS.find(({ id }) => id === cru.som)?.id ?? atual.som,
    cor: inteiro(cru.cor, 1, 8, atual.cor),
    volume: fracao(cru.volume, 0, 1, atual.volume),
    lado: fracao(cru.lado, -1, 1, atual.lado),
    mudo: typeof cru.mudo === 'boolean' ? cru.mudo : atual.mudo,
    brilho: fracao(cru.brilho, 0, 1, atual.brilho),
    sala: fracao(cru.sala, 0, 1, atual.sala),
    eco: fracao(cru.eco, 0, 1, atual.eco),
  }
}

const idCerto = (id: unknown): id is string => typeof id === 'string' && ID.test(id)
type Por<T> = ReadonlyMap<string, T>

/** `null` se não cabe: faixa que não existe. */
export function limparPadrao(valor: unknown, faixas: Por<unknown>): Padrao | null {
  const { id, f, nome, c } = objeto(valor)
  if (!idCerto(id) || typeof f !== 'string' || !faixas.has(f)) return null
  return { id, f, nome: limparNome(nome), c: inteiro(c, 1, LIMITES.padrao, 1) }
}
export function limparBloco(valor: unknown, padroes: Por<Padrao>, compassos: number): Bloco | null {
  const { id, p, em, c, de } = objeto(valor)
  const padrao = typeof p === 'string' ? padroes.get(p) : undefined
  const inicio = inteiro(em, -1, compassos, -1)
  if (!idCerto(id) || !padrao || inicio < 0 || inicio >= compassos) return null
  return {
    ...{ id, p: padrao.id, em: inicio },
    c: inteiro(c, 1, compassos - inicio, Math.min(padrao.c, compassos - inicio)),
    de: inteiro(de, 0, padrao.c - 1, 0),
  }
}
export function limparSecao(valor: unknown, compassos: number): Secao | null {
  const { id, nome, em } = objeto(valor)
  const inicio = inteiro(em, -1, compassos, -1)
  return idCerto(id) && inicio >= 0 && inicio < compassos ? { id, nome: limparNome(nome), em: inicio } : null
}
/** A nota dentro do padrão dela, ou `null` se ela não cabe. */
export function limparNota(valor: unknown, padroes: Por<Padrao>): Nota | null {
  const { id, p, i, d, n, v } = objeto(valor)
  const padrao = typeof p === 'string' ? padroes.get(p) : undefined
  if (!idCerto(id) || !padrao) return null
  const fim = padrao.c * COMPASSO
  const inicio = inteiro(i, -1, fim, -1)
  if (inicio < 0 || inicio >= fim) return null
  const dura = inteiro(d, 1, fim - inicio, Math.min(12, fim - inicio))
  return { id, p: padrao.id, i: inicio, d: dura, n: inteiro(n, 0, 127, 60), v: inteiro(v, 1, 127, 100) }
}

/** Uma música inteira vinda de fora: arquivo aberto, cópia do navegador ou exemplo. Lê também o formato sem blocos. */
export function limparMusica(valor: unknown): Musica {
  const cru = objeto(valor)
  const dados = limparDados(cru, DADOS)
  const ids = new Set<string>()
  const faixas: Faixa[] = []
  for (const item of Array.isArray(cru.faixas) ? cru.faixas : []) {
    const { id, som } = objeto(item)
    if (!idCerto(id) || ids.has(id) || faixas.length >= LIMITES.faixas) continue
    if (!SONS.some((conhecido) => conhecido.id === som)) continue
    ids.add(id)
    faixas.push(limparFaixa(item, criarFaixa('piano', id, (faixas.length % 8) + 1)))
  }
  const vazia: Musica = { ...dados, faixas, padroes: [], blocos: [], secoes: [], notas: [] }
  const lista = (nome: string, limite: number): unknown[] => {
    const itens = cru[nome]
    return Array.isArray(itens) ? itens.slice(0, limite) : []
  }
  const partes = Array.isArray(cru.padroes)
    ? {
        padroes: { por: lista('padroes', LIMITES.padroes) },
        blocos: { por: lista('blocos', LIMITES.blocos) },
        secoes: { por: lista('secoes', LIMITES.secoes) },
        notas: { por: lista('notas', LIMITES.notas) },
      }
    : semBlocos(faixas, lista('notas', LIMITES.notas), dados.compassos)
  return mudarMusica(vazia, partes as Mudanca)?.musica ?? vazia
}

/** O formato antigo: a nota dizia a faixa, e não o padrão. Cada faixa vira um bloco do tamanho da música. */
function semBlocos(faixas: readonly Faixa[], notas: readonly unknown[], compassos: number) {
  const tamanho = Math.min(compassos, LIMITES.padrao)
  return {
    padroes: { por: faixas.map(({ id }) => ({ id, f: id, nome: '', c: tamanho })) },
    blocos: { por: faixas.map(({ id }) => ({ id, p: id, em: 0, c: tamanho, de: 0 })) },
    notas: { por: notas.map((nota) => ({ ...objeto(nota), p: objeto(nota).f })) },
  }
}

// ─── Mudar ───────────────────────────────────────────────────────────────────

export interface Troca<T> {
  /** Entra, ou toma o lugar do que tem o mesmo `id`. */
  por?: readonly T[]
  tirar?: readonly string[]
}
/** Uma mudança na música, inteira ou nada. O servidor e a tela a aplicam com a mesma função. */
export interface Mudanca {
  compassos?: number
  padroes?: Troca<Padrao>
  blocos?: Troca<Bloco>
  secoes?: Troca<Secao>
  notas?: Troca<Nota>
}
export const LISTAS = ['padroes', 'blocos', 'secoes', 'notas'] as const

/** Limpa o que entra, e tira o que ficou sem dono. O item que não mudou continua sendo o mesmo objeto. */
function trocar<T extends { id: string }>(
  antes: readonly T[],
  troca: unknown,
  limpar: (valor: unknown) => T | null,
  donosIguais = false,
): T[] {
  const { por, tirar } = objeto(troca)
  const saem = new Set<unknown>(Array.isArray(tirar) ? tirar : [])
  const entram = new Map<string, T>()
  for (const valor of Array.isArray(por) ? por : []) {
    const item = limpar(valor)
    if (item) entram.set(item.id, item)
  }
  if (donosIguais && saem.size + entram.size === 0) return antes as T[]
  const igual = (a: T, b: T) => (Object.keys(a) as (keyof T)[]).every((campo) => a[campo] === b[campo])
  const ficam: T[] = []
  for (const item of antes) {
    const novo = entram.get(item.id)
    if (!novo && saem.has(item.id)) continue
    entram.delete(item.id)
    // Com os donos iguais, o que já estava na música continua valendo.
    const limpo = novo ?? (donosIguais ? item : limpar(item))
    if (limpo) ficam.push(limpo === item || igual(limpo, item) ? item : limpo)
  }
  ficam.push(...entram.values())
  return ficam.length === antes.length && ficam.every((item, ordem) => item === antes[ordem]) ? (antes as T[]) : ficam
}

export function diferenca<T extends { id: string }>(de: readonly T[], para: readonly T[]): Troca<T> | undefined {
  if (de === para) return undefined
  // Quase sempre muda um item no meio de milhares: só se compara o pedaço entre o começo e o fim iguais.
  const menor = Math.min(de.length, para.length)
  let comeco = 0
  while (comeco < menor && de[comeco] === para[comeco]) comeco++
  let fim = 0
  while (fim < menor - comeco && de.at(-1 - fim) === para.at(-1 - fim)) fim++
  const [saem, entram] = [de, para].map((lista) => lista.slice(comeco, lista.length - fim)) as [T[], T[]]
  const antes = new Map(saem.map((item) => [item.id, item]))
  const depois = new Set(entram.map(({ id }) => id))
  const por = entram.filter((item) => antes.get(item.id) !== item)
  const tirar = saem.flatMap(({ id }) => (depois.has(id) ? [] : [id]))
  return por.length + tirar.length > 0 ? { por, tirar } : undefined
}

/**
 * A música depois da mudança e a mudança que a desfaz, ou `null` se passa de algum limite. Encurtar a música ou um padrão
 * corta o que sobra; tirar um padrão tira os blocos e as notas dele; padrão que fica sem bloco some.
 */
export function mudarMusica<M extends Musica>(musica: M, mudanca: Mudanca): { musica: M; volta: Mudanca } | null {
  const cru = objeto(mudanca)
  const compassos = inteiro(cru.compassos, 1, LIMITES.compassos, musica.compassos)
  const faixas = new Map(musica.faixas.map((faixa) => [faixa.id, faixa]))
  const todos = trocar(musica.padroes, cru.padroes, (valor) => limparPadrao(valor, faixas))
  const porId = new Map(todos.map((padrao) => [padrao.id, padrao]))
  const blocos = trocar(
    musica.blocos,
    cru.blocos,
    (valor) => limparBloco(valor, porId, compassos),
    todos === musica.padroes && compassos === musica.compassos,
  )
  const usados = new Set(blocos.map(({ p }) => p))
  const padroes = todos.every(({ id }) => usados.has(id)) ? todos : todos.filter(({ id }) => usados.has(id))
  const vivos = new Map(padroes.map((padrao) => [padrao.id, padrao]))
  const secoes = trocar(musica.secoes, cru.secoes, (valor) => limparSecao(valor, compassos))
  const notas = trocar(musica.notas, cru.notas, (valor) => limparNota(valor, vivos), padroes === musica.padroes)
  const nova = { ...musica, compassos, padroes, blocos, secoes, notas }
  if (LISTAS.some((lista) => nova[lista].length > LIMITES[lista])) return null
  return { musica: nova, volta: mudancaEntre(nova, musica) }
}

/** A mudança que leva de uma música à outra. */
export function mudancaEntre(de: Musica, para: Musica): Mudanca {
  const mudanca: Mudanca = {}
  if (de.compassos !== para.compassos) mudanca.compassos = para.compassos
  for (const lista of LISTAS) {
    const troca = diferenca<{ id: string }>(de[lista], para[lista])
    if (troca) Object.assign(mudanca, { [lista]: troca })
  }
  return mudanca
}

// ─── Dos blocos para o que se ouve ───────────────────────────────────────────

/** Uma nota no lugar em que ela soa. `f` é a faixa, `i` é contado do começo da música, e `nota` é o id dela no padrão. */
export interface Tocada {
  f: string
  nota: string
  i: number
  d: number
  n: number
  v: number
}

/** Prepara a música para perguntar, muitas vezes por segundo, o que começa a soar num trecho. */
export function partitura({ padroes, blocos, notas, compassos }: Musica) {
  const porId = new Map(padroes.map((padrao) => [padrao.id, padrao]))
  const noCompasso = Map.groupBy(notas, ({ p, i }) => `${p}:${Math.floor(i / COMPASSO)}`)
  /** As notas que começam em `[de, ate)`, em tiques, na ordem em que soam. */
  const entre = (de: number, ate: number): Tocada[] => {
    const saem: Tocada[] = []
    for (const { p, em, c, de: partida } of blocos) {
      const padrao = porId.get(p)
      if (!padrao) continue
      const acaba = Math.min(em + c, compassos)
      const primeiro = Math.max(em, Math.floor(de / COMPASSO))
      const ultimo = Math.min(acaba, Math.ceil(ate / COMPASSO))
      for (let compasso = primeiro; compasso < ultimo; compasso++) {
        const dele = (partida + compasso - em) % padrao.c
        for (const { id, i, d, n, v } of noCompasso.get(`${p}:${dele}`) ?? []) {
          const onde = i + (compasso - dele) * COMPASSO
          if (onde < de || onde >= ate) continue
          saem.push({ f: padrao.f, nota: id, i: onde, d: Math.min(d, acaba * COMPASSO - onde), n, v })
        }
      }
    }
    return saem.sort((a, b) => a.i - b.i)
  }
  return { entre, todas: () => entre(0, compassos * COMPASSO) }
}

// ─── Tempo ───────────────────────────────────────────────────────────────────

/** Quando a música começou, no relógio do servidor, e de que tique. Com isto cada navegador sabe sozinho onde ela está. */
export interface Transporte {
  tocando: boolean
  inicio: number
  de: number
}
/** O trecho que se repete, em tiques. */
export interface Trecho {
  de: number
  ate: number
}

export const msPorTique = (bpm: number) => 60_000 / bpm / TEMPO
/** Tiques desde o começo, sem contar as voltas. Antes do início (a contagem), vem menor que `de`. */
export const corrido = (transporte: Transporte, bpm: number, agora: number) =>
  transporte.de + (agora - transporte.inicio) / msPorTique(bpm)
/** O ponto da música, contando as voltas do trecho. */
export function dobrar(tique: number, { de, ate }: Trecho): number {
  return tique < ate ? tique : de + ((tique - de) % (ate - de))
}
/** Quanto a segunda semicolcheia de cada par atrasa, em tiques. */
export const atraso = (inicio: number, suingue: number) => (inicio % 24 >= 12 ? (suingue / 100) * 8 : 0)
