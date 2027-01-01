// Lê e escreve arquivos .mid (Standard MIDI File), sem biblioteca.
import {
  COMPASSO,
  criarFaixa,
  DADOS,
  ehKit,
  LIMITES,
  limparMusica,
  limparNome,
  type Musica,
  partitura,
  PECAS,
  type Som,
  TEMPO,
} from './musica'

/** O instrumento do General MIDI que mais se parece com cada som. O cavaquinho vai como banjo, o de toque mais próximo. */
const PROGRAMA: Record<Som, number> = {
  // No canal da bateria o número escolhe o kit, e 25 é o das caixas de ritmo.
  ...{ bateria: 0, percussao: 0, eletronica: 25 },
  ...{ piano: 0, eletrico: 4, cravo: 6, orgao: 19, sanfona: 21, gaita: 22 },
  ...{ caixinha: 10, vibrafone: 11, marimba: 12, kalimba: 108 },
  ...{ violao: 24, guitarra: 27, distorcida: 30, cavaquinho: 105, harpa: 46 },
  ...{ contrabaixo: 32, baixo: 33, grave: 38, acido: 39 },
  ...{ violino: 40, violoncelo: 42, pizzicato: 45, cordas: 48 },
  ...{ trompete: 56, metais: 61, saxofone: 65, clarinete: 71, flauta: 73 },
  ...{ solo: 81, almofada: 89, gotas: 98, coral: 52 },
}
/** Os 128 instrumentos do padrão, em trechos: até que número vai cada um, e o som daqui que o toca. */
const FAMILIAS: [ate: number, som: Som][] = [
  // Teclas e sinos
  [3, 'piano'],
  [5, 'eletrico'],
  [7, 'cravo'],
  [10, 'caixinha'],
  [11, 'vibrafone'],
  [13, 'marimba'],
  [14, 'vibrafone'],
  [15, 'cravo'],
  // Órgãos, sanfona e gaita
  [19, 'orgao'],
  [21, 'sanfona'],
  [22, 'gaita'],
  [23, 'sanfona'],
  // Violões, guitarras e baixos
  [25, 'violao'],
  [28, 'guitarra'],
  [30, 'distorcida'],
  [31, 'guitarra'],
  [32, 'contrabaixo'],
  [37, 'baixo'],
  [38, 'grave'],
  [39, 'acido'],
  // Orquestra e vozes
  [41, 'violino'],
  [43, 'violoncelo'],
  [44, 'cordas'],
  [45, 'pizzicato'],
  [46, 'harpa'],
  [47, 'grave'],
  [51, 'cordas'],
  [54, 'coral'],
  // Sopros
  [55, 'metais'],
  [56, 'trompete'],
  [58, 'metais'],
  [59, 'trompete'],
  [63, 'metais'],
  [67, 'saxofone'],
  [71, 'clarinete'],
  [79, 'flauta'],
  // Sintetizadores
  [87, 'solo'],
  [90, 'almofada'],
  [91, 'coral'],
  [95, 'almofada'],
  [96, 'gotas'],
  [97, 'almofada'],
  [100, 'gotas'],
  [103, 'almofada'],
  // Do mundo, tambores afinados e efeitos
  [104, 'violao'],
  [107, 'cavaquinho'],
  [108, 'kalimba'],
  [109, 'sanfona'],
  [110, 'violino'],
  [111, 'clarinete'],
  [112, 'caixinha'],
  [113, 'vibrafone'],
  [115, 'marimba'],
  [118, 'grave'],
  [127, 'almofada'],
]
/** Os kits eletrônicos do padrão: o de sintetizador e o da caixa de ritmo. */
const KITS_ELETRONICOS = [24, 25]
/** Peças que outros programas usam e que não temos: a mais parecida. */
const PARECIDA: Record<number, number> = {
  ...{ 35: 36, 37: 75, 40: 38, 43: 41, 44: 42, 47: 45, 48: 50, 52: 49, 53: 51, 55: 49, 57: 49, 59: 51, 56: 68 },
  ...{ 60: 63, 61: 63, 62: 63, 64: 63, 66: 65, 69: 70, 74: 73, 76: 75, 77: 75, 79: 78, 82: 70 },
}

const MARCADOR = 6

// ─── Escrever ────────────────────────────────────────────────────────────────

function variavel(valor: number): number[] {
  const bytes = [valor & 0x7f]
  for (let resto = valor >> 7; resto > 0; resto >>= 7) bytes.unshift((resto & 0x7f) | 0x80)
  return bytes
}
const grande = (valor: number, bytes: number) =>
  Array.from({ length: bytes }, (_, i) => (valor >> (8 * (bytes - 1 - i))) & 0xff)
const letras = (texto: string) => [...new TextEncoder().encode(texto)]

interface Evento {
  em: number
  /** Soltar vem antes de tocar no mesmo instante, para a nota repetida não se cortar. */
  ordem: number
  bytes: number[]
}

/** `fim` é o tamanho da música: sem ele, os compassos vazios do final se perdem em outro programa. */
function trilha(eventos: Evento[], fim: number): number[] {
  let antes = 0
  const corpo = eventos
    .sort((a, b) => a.em - b.em || a.ordem - b.ordem)
    .flatMap(({ em, bytes }) => {
      const espera = em - antes
      antes = em
      return [...variavel(espera), ...bytes]
    })
  corpo.push(...variavel(Math.max(0, fim - antes)), 0xff, 0x2f, 0)
  return [...letras('MTrk'), ...grande(corpo.length, 4), ...corpo]
}
const texto = (tipo: number, conteudo: string, em = 0): Evento => {
  const bytes = letras(conteudo)
  return { em, ordem: 0, bytes: [0xff, tipo, ...variavel(bytes.length), ...bytes] }
}

/** A música desdobrada, como ela soa. As seções vão como marcadores, que os outros programas mostram na linha do tempo. */
export function paraMidi(musica: Musica, nomeDaFaixa: (som: Som) => string = (som) => som): Uint8Array<ArrayBuffer> {
  const fim = musica.compassos * COMPASSO
  const comeco = trilha(
    [
      texto(3, musica.nome || 'FluxStack'),
      { em: 0, ordem: 0, bytes: [0xff, 0x51, 3, ...grande(Math.round(60_000_000 / musica.bpm), 3)] },
      { em: 0, ordem: 0, bytes: [0xff, 0x58, 4, 4, 2, 24, 8] },
      ...musica.secoes.map(({ nome, em }) => texto(MARCADOR, nome, em * COMPASSO)),
    ],
    fim,
  )
  const tocadas = Map.groupBy(partitura(musica).todas(), ({ f }) => f)
  const melodicos = [0, 1, 2, 3, 4, 5, 6, 7, 8, 10, 11, 12, 13, 14, 15]
  let proximo = 0
  const trilhas = musica.faixas.map((faixa) => {
    const canal = ehKit(faixa.som) ? 9 : (melodicos[proximo++ % melodicos.length] ?? 0)
    const eventos: Evento[] = [
      texto(3, faixa.nome || nomeDaFaixa(faixa.som)),
      { em: 0, ordem: 1, bytes: [0xb0 | canal, 7, Math.round(faixa.volume * 127)] },
      { em: 0, ordem: 1, bytes: [0xb0 | canal, 10, Math.round(64 + faixa.lado * 63)] },
    ]
    // Os kits dividem um canal só: sem o eletrônico, não há o que escolher.
    if (canal !== 9 || faixa.som === 'eletronica')
      eventos.push({ em: 0, ordem: 1, bytes: [0xc0 | canal, PROGRAMA[faixa.som]] })
    for (const { i, d, n, v } of tocadas.get(faixa.id) ?? []) {
      eventos.push(
        { em: i, ordem: 3, bytes: [0x90 | canal, n, v] },
        { em: i + d, ordem: 2, bytes: [0x80 | canal, n, 0] },
      )
    }
    return trilha(eventos, fim)
  })
  const cabeca = [
    ...letras('MThd'),
    ...grande(6, 4),
    ...grande(1, 2),
    ...grande(trilhas.length + 1, 2),
    ...grande(TEMPO, 2),
  ]
  return Uint8Array.from([...cabeca, ...comeco, ...trilhas.flat()])
}

// ─── Ler ─────────────────────────────────────────────────────────────────────

export class MidiInvalido extends Error {}

interface Ouvida {
  i: number
  d: number
  n: number
  v: number
}
interface Lida {
  canal: number
  programa: number
  nome: string
  notas: Ouvida[]
}
/** Notas lidas de um arquivo: o resto nem é considerado. */
const LIDAS = 50_000
/** A mesma nota batida de novo sem soltar, mais vezes que isto, é arquivo estragado. */
const JUNTAS = 32

/** Abre um .mid de qualquer programa. Junta por trilha e canal; o que passa dos limites do estúdio fica de fora. */
export function deMidi(bytes: Uint8Array): Musica {
  const dados = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  let p = 0
  const byte = () => {
    if (p >= bytes.length) throw new MidiInvalido('fim inesperado')
    return bytes[p++] ?? 0
  }
  const tamanho = () => {
    let valor = 0
    for (let volta = 0; volta < 4; volta++) {
      const parte = byte()
      valor = (valor << 7) | (parte & 0x7f)
      if (!(parte & 0x80)) return valor
    }
    return valor
  }
  const sigla = (em: number) => String.fromCharCode(...bytes.subarray(em, em + 4))
  if (bytes.length < 14 || sigla(0) !== 'MThd') throw new MidiInvalido('não é um arquivo .mid')
  const divisao = dados.getUint16(12)
  if (divisao & 0x8000 || divisao === 0) throw new MidiInvalido('tempo em SMPTE')
  const escala = TEMPO / divisao
  p = 8 + dados.getUint32(4)

  let bpm = 0
  let titulo = ''
  let ultimo = 0
  const lidas = new Map<string, Lida>()
  const marcas: { nome: string; em: number }[] = []
  for (let indice = 0; p + 8 <= bytes.length; indice++) {
    const tipo = sigla(p)
    const fim = Math.min(bytes.length, p + 8 + dados.getUint32(p + 4))
    p += 8
    if (tipo !== 'MTrk') {
      p = fim
      continue
    }
    let agora = 0
    let corrente = 0
    let nome = ''
    const programas = new Map<number, number>()
    const abertas = new Map<number, { i: number; v: number }[]>()
    const faixaDe = (canal: number) => {
      const chave = `${indice}-${canal}`
      let lida = lidas.get(chave)
      if (!lida) lidas.set(chave, (lida = { canal, programa: programas.get(canal) ?? 0, nome, notas: [] }))
      return lida
    }
    while (p < fim) {
      agora += tamanho()
      let estado = byte()
      if (estado < 0x80) {
        if (!corrente) throw new MidiInvalido('evento sem tipo')
        p--
        estado = corrente
      } else if (estado < 0xf0) corrente = estado
      if (estado === 0xff) {
        const meta = byte()
        const quanto = tamanho()
        const conteudo = bytes.subarray(p, p + quanto)
        if (meta === 0x51 && quanto === 3 && !bpm)
          bpm = 60_000_000 / (((conteudo[0] ?? 0) << 16) | ((conteudo[1] ?? 0) << 8) | (conteudo[2] ?? 1))
        if (meta === 3) {
          nome = new TextDecoder().decode(conteudo)
          if (indice === 0) titulo = nome
        }
        if (meta === MARCADOR) marcas.push({ nome: new TextDecoder().decode(conteudo), em: agora })
        p += quanto
      } else if (estado >= 0xf0) {
        p += tamanho()
      } else {
        const canal = estado & 0xf
        const comando = estado >> 4
        const a = byte()
        const b = comando === 0xc || comando === 0xd ? 0 : byte()
        const chave = canal * 128 + a
        if (comando === 0xc) programas.set(canal, a)
        else if (comando === 9 && b > 0) {
          const outras = abertas.get(chave) ?? []
          if (outras.length < JUNTAS) outras.push({ i: agora, v: b })
          abertas.set(chave, outras)
        } else if (comando === 8 || comando === 9) {
          const aberta = abertas.get(chave)?.shift()
          if (aberta) faixaDe(canal).notas.push({ i: aberta.i, d: agora - aberta.i, n: a, v: aberta.v })
        }
      }
    }
    ultimo = Math.max(ultimo, agora)
    p = fim
  }

  const comNotas = [...lidas.values()].filter(({ notas }) => notas.length > 0).slice(0, LIMITES.faixas)
  if (comNotas.length === 0) throw new MidiInvalido('sem notas')
  const compassos = Math.min(LIMITES.compassos, Math.max(1, Math.ceil((ultimo * escala) / COMPASSO - 0.05)))
  const naMusica = (em: number) => Math.round((em * escala) / COMPASSO)
  const porCompasso = new Map(marcas.toReversed().map(({ nome, em }) => [naMusica(em), limparNome(nome)]))
  const secoes = [...porCompasso]
    .filter(([em]) => em < compassos)
    .sort(([a], [b]) => a - b)
    .slice(0, LIMITES.secoes)
    .map(([em, nome], k) => ({ id: `s${k + 1}`, nome, em }))

  const faixas = comNotas.map(({ canal, programa, nome, notas }, k) => {
    const som = canal === 9 ? kitDe(notas, programa) : (FAMILIAS.find(([ate]) => programa <= ate)?.[1] ?? 'piano')
    return criarFaixa(som, `m${k}`, (k % 8) + 1, { nome: limparNome(nome) })
  })
  const notas = comNotas
    .flatMap(({ notas }, faixa) => {
      const som = faixas[faixa]?.som ?? 'piano'
      return notas.map(({ i, d, n, v }) => ({
        ...{ faixa, i: Math.round(i * escala), d: Math.max(1, Math.round(d * escala)) },
        ...{ n: ehKit(som) ? pecaDe(som, n) : n, v },
      }))
    })
    .filter(({ i }) => i < compassos * COMPASSO)
    .sort((a, b) => a.i - b.i)
    .slice(0, LIDAS)
  const porFaixa = faixas.map(() => [] as Ouvida[])
  for (const { faixa, ...nota } of notas) porFaixa[faixa]?.push(nota)

  const resto = { ...DADOS, nome: limparNome(titulo), bpm: Math.round(bpm || 120), compassos, faixas, secoes }
  return limparMusica({ ...resto, ...emBlocos(porFaixa, secoes, compassos) })
}

// ─── Cortar em blocos ────────────────────────────────────────────────────────

interface Pedaco {
  faixa: number
  em: number
  c: number
  notas: Ouvida[]
}

/** Blocos curtos são os melhores de mexer. Se não couberem todos, fica com o tamanho em que menos notas faltam. */
function emBlocos(porFaixa: Ouvida[][], secoes: readonly { em: number }[], compassos: number) {
  const comeca = new Set(secoes.map(({ em }) => em))
  let melhor = montar(porFaixa, 4, comeca, compassos)
  for (const passo of [8, 16, LIMITES.padrao]) {
    if (melhor.faltam === 0) break
    const outro = montar(porFaixa, passo, passo === LIMITES.padrao ? new Set() : comeca, compassos)
    if (outro.faltam < melhor.faltam) melhor = outro
  }
  return melhor
}

/** Corta sempre entre dois compassos em que nenhuma nota está soando. */
function cortar(
  notas: readonly Ouvida[],
  faixa: number,
  passo: number,
  secoes: ReadonlySet<number>,
  compassos: number,
) {
  const doCompasso = Map.groupBy(notas, ({ i }) => Math.floor(i / COMPASSO))
  const trechos: Pedaco[] = []
  for (let em = 0; em < compassos; ) {
    const maior = Math.min(compassos, em + LIMITES.padrao)
    let alvo = Math.min(maior, em - (em % passo) + passo)
    for (let k = em + 1; k < alvo; k++) if (secoes.has(k)) alvo = k
    let soaAte = 0
    let ate = 0
    for (let fim = em + 1; fim <= maior && ate < alvo; fim++) {
      for (const { i, d } of doCompasso.get(fim - 1) ?? []) soaAte = Math.max(soaAte, i + d)
      if (soaAte <= fim * COMPASSO) ate = fim
    }
    // Uma nota maior que o maior padrão: não há onde cortar.
    if (ate === 0) ate = maior
    const dele = Array.from({ length: ate - em }, (_, k) => doCompasso.get(em + k) ?? []).flat()
    if (dele.length > 0) trechos.push({ faixa, em, c: ate - em, notas: dele })
    em = ate
  }
  return trechos
}

/** Trecho igual a outro da mesma faixa toca o mesmo padrão, e dois seguidos viram um bloco só. */
function montar(porFaixa: Ouvida[][], passo: number, secoes: ReadonlySet<number>, compassos: number) {
  const trechos = porFaixa.flatMap((notas, faixa) => cortar(notas, faixa, passo, secoes, compassos))
  const conhecidos = new Map<string, Musica['padroes'][number]>()
  const ultimos = new Map<string, Musica['blocos'][number]>()
  const partes: Pick<Musica, 'padroes' | 'blocos' | 'notas'> = { padroes: [], blocos: [], notas: [] }
  let faltam = 0
  // Na ordem da música: se ela não couber, o que falta é o final, e não uma faixa inteira.
  for (const { faixa, em, c, notas } of trechos.sort((a, b) => a.em - b.em)) {
    const dele = notas.map(({ i, d, n, v }) => [i - em * COMPASSO, d, n, v] as const)
    const chave = `${faixa}:${c}:${dele
      .map((nota) => nota.join())
      .sort()
      .join(';')}`
    let padrao = conhecidos.get(chave)
    if (!padrao) {
      const livres = partes.padroes.length < LIMITES.padroes ? LIMITES.notas - partes.notas.length : 0
      faltam += Math.max(0, dele.length - livres)
      if (livres === 0) continue
      padrao = { id: `p${partes.padroes.length + 1}`, f: `m${faixa}`, nome: '', c }
      conhecidos.set(chave, padrao)
      partes.padroes.push(padrao)
      for (const [i, d, n, v] of dele.slice(0, livres))
        partes.notas.push({ id: `n${partes.notas.length + 1}`, p: padrao.id, i, d, n, v })
    }
    const antes = ultimos.get(padrao.f)
    if (antes?.p === padrao.id && antes.em + antes.c === em && !secoes.has(em)) {
      antes.c += c
      continue
    }
    if (partes.blocos.length >= LIMITES.blocos) {
      faltam += dele.length
      continue
    }
    const bloco = { id: `b${partes.blocos.length + 1}`, p: padrao.id, em, c, de: 0 }
    ultimos.set(padrao.f, bloco)
    partes.blocos.push(bloco)
  }
  return { ...partes, faltam }
}

const temPeca = (kit: keyof typeof PECAS, n: number) => PECAS[kit].some((peca) => peca.n === n)

function kitDe(notas: { n: number }[], programa: number): keyof typeof PECAS {
  const daPercussao = notas.filter(({ n }) => temPeca('percussao', PARECIDA[n] ?? n)).length
  if (daPercussao > notas.length / 2) return 'percussao'
  return KITS_ELETRONICOS.includes(programa) ? 'eletronica' : 'bateria'
}

function pecaDe(kit: keyof typeof PECAS, n: number): number {
  if (temPeca(kit, n)) return n
  const parecida = PARECIDA[n] ?? n
  if (temPeca(kit, parecida)) return parecida
  return kit === 'percussao' ? 70 : 42
}
