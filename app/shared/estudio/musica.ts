// O que é uma música do estúdio. O servidor confere com isto o que chega, e a tela usa os mesmos limites e tipos.

/** Tiques por tempo: cabe semicolcheia (12), fusa (6) e tercina de colcheia (16) sem quebrar. */
export const TEMPO = 48
export const COMPASSO = TEMPO * 4
export const LIMITES = { faixas: 12, notas: 3000, compassos: 32, porVez: 600, nome: 28 } as const
export const BPM = { min: 50, max: 200 } as const

export const SONS = [
  { id: 'bateria', kit: true },
  { id: 'percussao', kit: true },
  { id: 'piano', kit: false },
  { id: 'eletrico', kit: false },
  { id: 'orgao', kit: false },
  { id: 'violao', kit: false },
  { id: 'baixo', kit: false },
  { id: 'grave', kit: false },
  { id: 'cordas', kit: false },
  { id: 'solo', kit: false },
  { id: 'vibrafone', kit: false },
  { id: 'flauta', kit: false },
] as const
export type Som = (typeof SONS)[number]['id']

/** As peças de cada kit, de cima para baixo na grade. O número é o do padrão General MIDI, para o .mid abrir em todo lugar. */
export const PECAS = {
  bateria: [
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
  ],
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

export const ehKit = (som: Som): som is keyof typeof PECAS => som === 'bateria' || som === 'percussao'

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

/** Uma nota. Os nomes são de uma letra porque são milhares delas viajando: faixa, início, duração, nota e volume. */
export interface Nota {
  id: string
  f: string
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

/** A nota dentro da música, ou `null` se ela não cabe: faixa que não existe, ou começo depois do fim. */
export function limparNota(valor: unknown, faixas: ReadonlySet<string>, compassos: number): Nota | null {
  const { id, f, i, d, n, v } = objeto(valor)
  if (typeof id !== 'string' || !ID.test(id) || typeof f !== 'string' || !faixas.has(f)) return null
  const fim = compassos * COMPASSO
  const inicio = inteiro(i, -1, fim, -1)
  if (inicio < 0 || inicio >= fim) return null
  return { id, f, i: inicio, d: inteiro(d, 1, fim - inicio, 12), n: inteiro(n, 0, 127, 60), v: inteiro(v, 1, 127, 100) }
}

/** Uma música inteira vinda de fora: arquivo aberto, cópia do navegador ou exemplo. */
export function limparMusica(valor: unknown): Musica {
  const cru = objeto(valor)
  const dados = limparDados(cru, DADOS)
  const ids = new Set<string>()
  const faixas: Faixa[] = []
  for (const item of Array.isArray(cru.faixas) ? cru.faixas : []) {
    const { id, som } = objeto(item)
    if (typeof id !== 'string' || !ID.test(id) || ids.has(id) || faixas.length >= LIMITES.faixas) continue
    if (!SONS.some((conhecido) => conhecido.id === som)) continue
    ids.add(id)
    faixas.push(limparFaixa(item, criarFaixa('piano', id, (faixas.length % 8) + 1)))
  }
  const notas = new Map<string, Nota>()
  for (const item of Array.isArray(cru.notas) ? cru.notas : []) {
    if (notas.size >= LIMITES.notas) break
    const nota = limparNota(item, ids, dados.compassos)
    if (nota) notas.set(nota.id, nota)
  }
  return { ...dados, faixas, notas: [...notas.values()] }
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
