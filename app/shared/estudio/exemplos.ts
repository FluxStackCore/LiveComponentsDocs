// As músicas prontas, escritas em texto curto e transformadas em padrões, blocos e notas.
import { COMPASSO, criarFaixa, DADOS, type Dados, type Faixa, type Musica, type Som } from './musica'

const SEMI = 12

/** A nota do baixo e as de cima. */
type Acorde = [raiz: number, notas: number[]]

class Rascunho {
  private readonly musica: Musica

  constructor(dados: Partial<Dados>) {
    this.musica = { ...DADOS, ...dados, faixas: [], padroes: [], blocos: [], secoes: [], notas: [] }
  }

  faixa(som: Som, mais: Partial<Faixa> = {}): string {
    const { faixas } = this.musica
    const id = `f${faixas.length + 1}`
    faixas.push(criarFaixa(som, id, faixas.length + 1, mais))
    return id
  }

  /** Cria o padrão e já o põe na música: cada lugar é `[começo, compassos, de que compasso do padrão ele parte]`. */
  padrao(f: string, nome: string, c: number, ...lugares: [em: number, c: number, de?: number][]): string {
    const { padroes, blocos } = this.musica
    const id = `p${padroes.length + 1}`
    padroes.push({ id, f, nome, c })
    for (const [em, quanto, de = 0] of lugares) blocos.push({ id: `b${blocos.length + 1}`, p: id, em, c: quanto, de })
    return id
  }

  secoes(lista: [nome: string, em: number][]) {
    for (const [nome, em] of lista) {
      this.musica.secoes.push({ id: `s${this.musica.secoes.length + 1}`, nome, em })
    }
  }

  nota(p: string, compasso: number, passo: number, passos: number, n: number, v = 96) {
    const i = Math.round(compasso * COMPASSO + passo * SEMI)
    this.musica.notas.push({
      id: `n${this.musica.notas.length}`,
      p,
      i,
      d: Math.max(1, Math.round(passos * SEMI)),
      n,
      v,
    })
  }

  /** `x` toca, `X` toca forte, `o` toca fraco. Um caractere por semicolcheia, repetido nos compassos pedidos. */
  batida(p: string, n: number, desenho: string, compassos: readonly number[]) {
    for (const compasso of compassos) {
      for (const [passo, letra] of [...desenho.replaceAll(' ', '')].entries()) {
        const v = { x: 92, X: 118, o: 54 }[letra]
        if (v) this.nota(p, compasso, passo, 1, n, v)
      }
    }
  }

  /** O mesmo acorde nos passos marcados. Cada marca dura até a próxima, ou `corte` passos. */
  acorde(p: string, compasso: number, desenho: string, notas: readonly number[], v = 78, corte = 16) {
    const marcas = [...desenho.replaceAll(' ', '')].flatMap((letra, passo) => (letra === '.' ? [] : [passo]))
    for (const [ordem, passo] of marcas.entries()) {
      const dura = Math.min(corte, (marcas[ordem + 1] ?? 16) - passo)
      for (const n of notas) this.nota(p, compasso, passo, dura, n, v)
    }
  }

  /** Um texto por compasso. `69:2` é a nota 69 por duas semicolcheias; `-:4` é pausa. */
  melodia(p: string, linhas: readonly string[], v = 92) {
    for (const [compasso, linha] of linhas.entries()) {
      let passo = 0
      for (const parte of linha.trim().split(/\s+/)) {
        const [nota = '-', dura = '1'] = parte.split(':')
        if (nota !== '-') this.nota(p, compasso, passo, Number(dura) * 0.95, Number(nota), v)
        passo += Number(dura)
      }
    }
  }

  pronta(): Musica {
    return this.musica
  }
}

const ate = (compassos: number) => Array.from({ length: compassos }, (_, compasso) => compasso)
const PAUSA = '-:16'

function samba(): Musica {
  const m = new Rascunho({
    ...{ nome: 'Samba de domingo', bpm: 98, suingue: 18, compassos: 48, tom: 0, escala: 'maior' },
  })
  const percussao = m.faixa('percussao', { volume: 0.85 })
  const violao = m.faixa('violao', { volume: 0.8, lado: -0.25, sala: 0.2 })
  const baixo = m.faixa('baixo', { volume: 0.75, sala: 0 })
  const flauta = m.faixa('flauta', { volume: 0.6, lado: 0.25, sala: 0.35, eco: 0.1 })
  m.secoes([
    ['Introdução', 0],
    ['Parte A', 4],
    ['Parte B', 12],
    ['Batucada', 20],
    ['Parte A', 24],
    ['Parte B', 32],
    ['Final', 40],
  ])

  const base = (p: string, compassos: readonly number[]) => {
    m.batida(p, 86, 'x... .... x... ....', compassos)
    m.batida(p, 87, '.... X... .... X..o', compassos)
    m.batida(p, 54, 'Xoox xoox Xoox xoox', compassos)
  }
  const agogo = (p: string, compassos: readonly number[]) => {
    m.batida(p, 67, 'x... ..x. ..x. ....', compassos)
    m.batida(p, 68, '..x. x... .... x.x.', compassos)
  }
  const TAMBORIM = 'x.x. xx.x .x.x .xx.'
  const entrada = m.padrao(percussao, 'Entrada', 1, [0, 3])
  base(entrada, [0])
  const chamada = m.padrao(percussao, 'Chamada', 1, [3, 1], [23, 1])
  m.batida(chamada, 65, 'x.xx .xx. x.xx xxxx', [0])
  m.batida(chamada, 87, 'X... .... X... X.X.', [0])
  const levada = m.padrao(percussao, 'Levada', 4, [4, 8], [40, 4])
  base(levada, ate(4))
  m.batida(levada, 65, TAMBORIM, ate(4))
  m.batida(levada, 78, '.... .... ..x. x.x.', [3])
  const cheia = m.padrao(percussao, 'Levada cheia', 4, [12, 8], [24, 16])
  base(cheia, ate(4))
  m.batida(cheia, 65, TAMBORIM, ate(4))
  agogo(cheia, ate(4))
  m.batida(cheia, 70, 'o.x. o.x. o.x. o.x.', ate(4))
  m.batida(cheia, 78, '.... .... ..x. x.x.', [3])
  const batucada = m.padrao(percussao, 'Batucada', 3, [20, 3])
  m.batida(batucada, 87, 'X..o X... X..o X.x.', ate(3))
  m.batida(batucada, 54, 'XooX ooXo XooX ooXo', ate(3))
  m.batida(batucada, 65, TAMBORIM, [1, 2])
  m.batida(batucada, 73, 'x.xx x.xx x.xx x.xx', ate(3))
  m.batida(batucada, 78, 'x..x ..x. x.x. ..x.', ate(3))
  agogo(batucada, [2])
  const fimDaPercussao = m.padrao(percussao, 'Final', 4, [44, 4])
  base(fimDaPercussao, [0, 1])
  m.batida(fimDaPercussao, 65, TAMBORIM, [0])
  m.batida(fimDaPercussao, 65, 'x.xx .xx. x.xx xxxx', [1])
  m.batida(fimDaPercussao, 87, 'X..X ..X. .... ....', [2])
  m.batida(fimDaPercussao, 54, 'X..X ..X. .... ....', [2])
  m.batida(fimDaPercussao, 87, 'X... .... .... ....', [3])

  const volta: Acorde[] = [
    [36, [55, 59, 64, 67]],
    [33, [55, 61, 64, 69]],
    [38, [53, 57, 60, 65]],
    [31, [53, 59, 62, 67]],
  ]
  const parteB: Acorde[] = [
    [41, [53, 57, 60, 64]],
    [41, [53, 56, 60, 62]],
    [40, [55, 59, 62, 67]],
    [33, [55, 61, 64, 69]],
    [38, [53, 57, 60, 65]],
    [31, [53, 59, 62, 67]],
    [36, [55, 60, 64, 69]],
    [31, [53, 59, 62, 67]],
  ]
  const noViolao = (p: string, acordes: readonly Acorde[]) => {
    for (const [compasso, [, notas]] of acordes.entries())
      m.acorde(p, compasso, compasso % 2 ? 'x..x ..x. x..x ..x.' : 'x.x. .x.x ..x. x.x.', notas, 74, 2)
  }
  /** A última nota do compasso leva ao acorde seguinte. */
  const noBaixo = (p: string, acordes: readonly Acorde[], passagem: readonly number[]) =>
    m.melodia(
      p,
      acordes.map(
        ([raiz], k) =>
          `${raiz}:3 ${raiz}:1 ${raiz + 7}:3 ${raiz + 7}:1 ${raiz}:3 ${raiz}:1 ${raiz + 7}:2 ${passagem[k] ?? raiz}:2`,
      ),
      100,
    )
  noViolao(m.padrao(violao, 'Parte A', 4, [0, 12], [24, 8], [40, 4]), volta)
  noViolao(m.padrao(violao, 'Parte B', 8, [12, 8], [32, 8]), parteB)
  noBaixo(m.padrao(baixo, 'Parte A', 4, [4, 8], [24, 8], [40, 4]), volta, [40, 37, 42, 35])
  noBaixo(m.padrao(baixo, 'Parte B', 8, [12, 8], [32, 8]), parteB, [43, 42, 38, 37, 42, 35, 33, 35])
  const fimDoViolao = m.padrao(violao, 'Final', 4, [44, 4])
  noViolao(fimDoViolao, volta.slice(2))
  m.acorde(fimDoViolao, 2, 'x..x ..x. .... ....', [55, 60, 64, 69], 86, 2)
  m.acorde(fimDoViolao, 3, 'x... .... .... ....', [48, 55, 59, 64, 69], 80, 14)
  const fimDoBaixo = m.padrao(baixo, 'Final', 4, [44, 4])
  noBaixo(fimDoBaixo, volta.slice(2), [42, 35])
  m.acorde(fimDoBaixo, 2, 'x..x ..x. .... ....', [36], 108, 2)
  m.acorde(fimDoBaixo, 3, 'x... .... .... ....', [36], 104, 14)

  const tema = [
    '-:2 67:2 72:2 74:2 76:4 72:4',
    '73:6 69:2 64:4 -:4',
    '-:2 77:2 76:2 74:2 72:3 74:1 77:4',
    '74:6 71:2 67:4 -:4',
    '76:3 79:1 76:2 74:2 72:4 67:4',
    '73:3 76:1 73:2 69:2 67:4 -:4',
    '-:2 69:2 72:2 74:2 77:3 76:1 74:4',
    '74:2 76:2 74:2 71:2 72:8',
  ]
  // O fim da parte A, sozinho, abre a parte final.
  m.melodia(m.padrao(flauta, 'Parte A', 8, [4, 8], [40, 4, 4]), tema, 88)
  m.melodia(
    m.padrao(flauta, 'Parte A, variação', 8, [24, 8]),
    [
      '79:2 76:2 72:2 74:2 76:3 79:1 84:4',
      '81:3 79:1 76:2 73:2 69:4 -:4',
      '77:2 81:2 77:2 74:2 72:3 74:1 77:4',
      '79:2 77:2 74:2 71:2 67:4 -:4',
      ...tema.slice(4, 6),
      '-:1 69:1 72:1 74:1 77:2 81:2 79:2 77:2 74:4',
      '74:2 77:2 76:2 74:2 72:8',
    ],
    90,
  )
  m.melodia(
    m.padrao(flauta, 'Parte B', 8, [12, 8], [32, 8]),
    [
      '81:4 79:2 77:2 76:4 72:4',
      '80:4 77:2 74:2 72:4 -:4',
      '79:4 76:2 74:2 71:4 67:4',
      '73:2 76:2 79:2 76:2 73:4 -:4',
      '77:3 76:1 74:2 72:2 74:4 69:4',
      '71:2 74:2 77:2 74:2 79:4 -:4',
      '76:6 74:2 72:4 67:4',
      '-:2 67:2 71:2 74:2 77:4 74:4',
    ],
    88,
  )
  m.melodia(
    m.padrao(flauta, 'Final', 4, [44, 4]),
    ['-:2 69:2 72:2 74:2 77:3 76:1 74:4', '74:2 76:2 77:2 79:2 83:4 79:4', '84:3 79:3 84:4 -:6', '76:14 -:2'],
    90,
  )
  return m.pronta()
}

function calma(): Musica {
  const m = new Rascunho({ nome: 'Chuva na janela', bpm: 76, suingue: 45, compassos: 40, tom: 9, escala: 'menor' })
  const bateria = m.faixa('bateria', { volume: 0.7, brilho: 0.62, sala: 0.12 })
  const eletrico = m.faixa('eletrico', { volume: 0.8, lado: -0.15, sala: 0.35, brilho: 0.75 })
  const baixo = m.faixa('baixo', { volume: 0.8, sala: 0, brilho: 0.6 })
  const cordas = m.faixa('cordas', { volume: 0.35, sala: 0.6, brilho: 0.55 })
  const vibrafone = m.faixa('vibrafone', { volume: 0.55, lado: 0.3, sala: 0.45, eco: 0.35 })
  m.secoes([
    ['Introdução', 0],
    ['Verso', 4],
    ['Refrão', 12],
    ['Ponte', 20],
    ['Verso', 24],
    ['Refrão', 28],
    ['Final', 36],
  ])

  const chimbal = m.padrao(bateria, 'Só o chimbal', 1, [2, 2], [22, 2])
  m.batida(chimbal, 42, 'x.o. x.o. x.o. x.ox', [0])
  const levada = m.padrao(bateria, 'Levada', 4, [4, 8], [24, 4])
  m.batida(levada, 36, 'X... ...x ..x. ....', ate(4))
  m.batida(levada, 38, '.... X... .... X..o', ate(4))
  m.batida(levada, 42, 'x.o. x.o. x.o. x.ox', ate(4))
  m.batida(levada, 46, '.... .... .... ..x.', [3])
  const refrao = m.padrao(bateria, 'Refrão', 4, [12, 8], [28, 8])
  m.batida(refrao, 36, 'X..x ...x ..x. ...o', ate(4))
  m.batida(refrao, 38, '.... X... .o.. X...', [0, 1, 2])
  m.batida(refrao, 38, '.... X... .o.. X.ox', [3])
  m.batida(refrao, 51, 'x.o. x.o. x.o. x.o.', ate(4))
  m.batida(refrao, 42, '.... o... .... o...', ate(4))
  const fimDaBateria = m.padrao(bateria, 'Final', 3, [36, 3])
  m.batida(fimDaBateria, 42, 'x.o. x.o. x.o. x.o.', [0, 1])
  m.batida(fimDaBateria, 36, 'X... .... ..x. ....', [0, 1])
  m.batida(fimDaBateria, 38, '.... x... .... x...', [0])
  m.batida(fimDaBateria, 36, 'x... .... .... ....', [2])
  m.batida(fimDaBateria, 51, 'x... .... .... ....', [2])

  const verso: Acorde[] = [
    [41, [57, 60, 64, 67]],
    [40, [55, 59, 62, 67]],
    [38, [53, 57, 60, 64]],
    [33, [55, 60, 64, 71]],
  ]
  const noRefrao: Acorde[] = [
    [38, [53, 57, 60, 64]],
    [31, [53, 59, 62, 69]],
    [36, [55, 59, 64, 67]],
    [33, [55, 60, 64, 71]],
  ]
  const ponte: Acorde[] = [
    [41, [57, 60, 64, 67]],
    [41, [57, 60, 64, 69]],
    [40, [55, 59, 62, 67]],
    [40, [56, 59, 62, 64]],
  ]
  const noTeclado = (p: string, acordes: readonly Acorde[], desenho: string) => {
    for (const [compasso, [, notas]] of acordes.entries()) m.acorde(p, compasso, desenho, notas, 70)
  }
  const noBaixo = (p: string, acordes: readonly Acorde[]) =>
    m.melodia(
      p,
      acordes.map(([raiz]) => `${raiz}:6 ${raiz}:2 -:2 ${raiz + 7}:2 ${raiz + 12}:2 ${raiz + 7}:2`),
      98,
    )
  const nasCordas = (p: string, acordes: readonly Acorde[]) => {
    for (const [compasso, [, [primeira = 60, ...resto]]] of acordes.entries())
      m.acorde(p, compasso, 'x... .... .... ....', [...resto, primeira + 12], 60)
  }
  noTeclado(m.padrao(eletrico, 'Verso', 4, [0, 12], [24, 4], [36, 2]), verso, 'x... ...x .... x...')
  noTeclado(m.padrao(eletrico, 'Refrão', 4, [12, 8], [28, 8]), noRefrao, 'x..x ..x. ..x. x...')
  noTeclado(m.padrao(eletrico, 'Ponte', 4, [20, 4]), ponte, 'x... .... .... ....')
  const fimDoTeclado = m.padrao(eletrico, 'Final', 2, [38, 2])
  m.acorde(fimDoTeclado, 0, 'x... .... x... ....', [53, 57, 60, 64], 64)
  m.acorde(fimDoTeclado, 1, 'x... .... .... ....', [45, 52, 55, 60, 64, 71], 60)
  noBaixo(m.padrao(baixo, 'Verso', 4, [4, 8], [24, 4], [36, 2]), verso)
  noBaixo(m.padrao(baixo, 'Refrão', 4, [12, 8], [28, 8]), noRefrao)
  m.melodia(m.padrao(baixo, 'Final', 2, [38, 2]), ['38:8 40:8', '33:16'], 90)
  nasCordas(m.padrao(cordas, 'Refrão', 4, [12, 8], [28, 8]), noRefrao)
  nasCordas(m.padrao(cordas, 'Ponte', 4, [20, 4]), ponte)
  nasCordas(m.padrao(cordas, 'Final', 4, [36, 4]), verso)

  m.melodia(
    m.padrao(vibrafone, 'Verso', 8, [4, 8], [24, 4, 4]),
    [
      ...[PAUSA, PAUSA, '-:4 76:2 74:2 72:2 69:2 72:4', '71:6 67:2 64:8'],
      ...['72:3 74:1 76:4 79:2 76:2 74:4', '74:3 76:1 74:4 71:4 67:4'],
      ...['-:2 69:2 72:2 76:2 81:4 79:4', '76:8 72:4 71:4'],
    ],
    80,
  )
  const melodiaDoRefrao = [
    '77:4 76:2 74:2 72:4 69:4',
    '71:3 74:1 79:6 77:2 74:4',
    '76:4 74:2 71:2 67:4 -:4',
    '-:2 64:2 69:2 71:2 72:4 76:4',
    '77:4 76:2 74:2 72:4 81:4',
    '79:3 77:1 74:6 71:2 74:4',
    '76:2 79:2 83:4 79:2 76:2 74:4',
  ]
  m.melodia(m.padrao(vibrafone, 'Refrão', 8, [12, 8]), [...melodiaDoRefrao, '72:4 71:4 69:8'], 84)
  m.melodia(
    m.padrao(vibrafone, 'Refrão, variação', 8, [28, 8]),
    [
      '77:2 81:2 84:2 81:2 77:4 76:4',
      '74:3 77:1 79:4 83:2 79:2 77:4',
      ...melodiaDoRefrao.slice(2, 6),
      '76:2 79:2 83:2 88:2 86:2 83:2 79:4',
      '84:4 83:4 81:8',
    ],
    86,
  )
  m.melodia(m.padrao(vibrafone, 'Ponte', 4, [20, 4]), ['-:8 72:4 76:4', '81:12 -:4', '-:8 71:4 74:4', '76:8 80:8'], 70)
  m.melodia(m.padrao(vibrafone, 'Final', 4, [36, 4]), [PAUSA, '-:8 74:4 71:4', '72:4 69:4 76:8', '81:16'], 66)
  return m.pronta()
}

function pista(): Musica {
  const m = new Rascunho({ nome: 'Luz de pista', bpm: 124, suingue: 0, compassos: 64, tom: 9, escala: 'menor' })
  const bateria = m.faixa('bateria', { volume: 0.85, sala: 0.05 })
  const grave = m.faixa('grave', { volume: 0.8, sala: 0 })
  const cordas = m.faixa('cordas', { volume: 0.5, sala: 0.5, brilho: 0.7 })
  const solo = m.faixa('solo', { volume: 0.45, lado: 0.2, sala: 0.3, eco: 0.4, brilho: 0.8 })
  const piano = m.faixa('piano', { volume: 0.55, lado: -0.2, sala: 0.3 })
  m.secoes([
    ['Introdução', 0],
    ['Parte A', 8],
    ['Subida', 16],
    ['Refrão', 20],
    ['Pausa', 36],
    ['Subida', 40],
    ['Refrão', 44],
    ['Final', 60],
  ])

  const BUMBO = 'X... X... X... X...'
  const bumbo = m.padrao(bateria, 'Bumbo', 1, [0, 8], [60, 3])
  m.batida(bumbo, 36, BUMBO, [0])
  m.batida(bumbo, 42, 'o.o. o.o. o.o. o.oo', [0])
  const dancante = (p: string) => {
    m.batida(p, 36, BUMBO, ate(4))
    m.batida(p, 39, '.... X... .... X...', ate(4))
    m.batida(p, 42, 'o.o. o.o. o.o. o.oo', ate(4))
    m.batida(p, 46, '..x. ..x. ..x. ..x.', ate(4))
    m.batida(p, 50, '.... .... .... xx..', [3])
    m.batida(p, 41, '.... .... .... ..xx', [3])
  }
  dancante(m.padrao(bateria, 'Levada', 4, [8, 8]))
  const refrao = m.padrao(bateria, 'Refrão', 4, [20, 16], [44, 16])
  dancante(refrao)
  m.batida(refrao, 49, 'X... .... .... ....', [0])
  m.batida(refrao, 51, 'x... x... x... x...', ate(4))
  const subida = m.padrao(bateria, 'Subida', 4, [16, 4], [40, 4])
  m.batida(subida, 36, BUMBO, [0, 1])
  for (const [compasso, cada] of [4, 2, 1, 1].entries()) {
    for (let passo = 0; passo < 16; passo += cada)
      m.nota(subida, compasso, passo, 1, 38, 44 + compasso * 18 + Math.round(passo / 2))
  }
  const fimDaBateria = m.padrao(bateria, 'Final', 1, [63, 1])
  m.batida(fimDaBateria, 36, 'X... .... .... ....', [0])
  m.batida(fimDaBateria, 49, 'X... .... .... ....', [0])

  const acordes: Acorde[] = [
    [33, [57, 60, 64]],
    [29, [57, 60, 65]],
    [36, [55, 60, 64]],
    [31, [55, 59, 62]],
  ]
  const naSubida: Acorde[] = [
    [29, [57, 60, 65]],
    [29, [57, 60, 65]],
    [31, [55, 59, 62]],
    [28, [56, 59, 64]],
  ]
  m.melodia(
    m.padrao(grave, 'Pulo', 4, [4, 12], [20, 16], [44, 16], [60, 3]),
    acordes.map(([raiz]) => `-:2 ${raiz}:2 -:2 ${raiz}:2 -:2 ${raiz}:2 ${raiz + 12}:1 -:1 ${raiz}:2`),
    108,
  )
  m.melodia(
    m.padrao(grave, 'Subida', 4, [16, 4], [40, 4]),
    naSubida.map(([raiz]) => `${raiz}:16`),
    96,
  )
  m.melodia(m.padrao(grave, 'Final', 1, [63, 1]), ['33:12 -:4'], 108)

  const nasCordas = (p: string, lista: readonly Acorde[]) => {
    for (const [compasso, [, notas]] of lista.entries())
      m.acorde(p, compasso, 'x... .... .... ....', [(notas[0] ?? 57) - 12, ...notas], 66)
  }
  nasCordas(m.padrao(cordas, 'Base', 4, [8, 8], [20, 20], [44, 19]), acordes)
  nasCordas(m.padrao(cordas, 'Subida', 4, [16, 4], [40, 4]), naSubida)
  nasCordas(m.padrao(cordas, 'Final', 1, [63, 1]), [[33, [57, 60, 64, 69]]])

  const noPiano = m.padrao(piano, 'Acordes', 4, [10, 6, 2], [20, 16], [44, 16])
  for (const [compasso, [, notas]] of acordes.entries()) {
    const agudas = notas.map((n) => n + 12)
    m.acorde(noPiano, compasso, 'x..x ..x. ..x. .x..', agudas, 84, 2)
  }
  const calmo = m.padrao(piano, 'Pausa', 4, [36, 4])
  m.melodia(calmo, ['69:6 72:2 76:8', '77:6 76:2 72:8', '76:6 72:2 67:8', '74:6 71:2 67:8'], 74)
  m.melodia(m.padrao(piano, 'Final', 1, [63, 1]), ['81:12 -:4'], 84)

  m.melodia(
    m.padrao(solo, 'Arpejo', 4, [20, 8], [44, 8]),
    acordes.map(([, [a = 60, b = 64, c = 67]]) =>
      [a, b, c, a + 12, c, b, c, a + 12].map((n) => `${n + 12}:1 -:1`).join(' '),
    ),
    80,
  )
  const tema = [
    '76:3 76:3 74:2 72:4 69:4',
    '72:3 72:3 74:2 77:4 76:4',
    '79:3 79:3 76:2 74:4 72:4',
    '74:3 74:3 71:2 67:4 71:4',
    '76:3 76:3 79:2 81:4 76:4',
    '77:3 77:3 76:2 72:4 77:4',
    '79:3 79:3 84:2 83:4 79:4',
  ]
  m.melodia(m.padrao(solo, 'Tema', 8, [28, 8]), [...tema, '83:3 79:3 74:2 71:8'], 88)
  m.melodia(
    m.padrao(solo, 'Tema, variação', 8, [52, 8]),
    [
      ...tema.slice(0, 4),
      '88:3 88:3 86:2 84:4 81:4',
      '84:3 84:3 81:2 77:4 81:4',
      ...tema.slice(6),
      '83:3 86:3 83:2 79:8',
    ],
    90,
  )
  m.melodia(m.padrao(solo, 'Subida', 4, [40, 4]), ['81:16', '84:16', '83:16', '80:8 83:4 88:4'], 64)
  m.melodia(m.padrao(solo, 'Final', 1, [63, 1]), ['81:12 -:4'], 84)
  return m.pronta()
}

/** Um bloco vazio em cada faixa: é só abrir e escrever. */
function vazia(): Musica {
  const m = new Rascunho({ bpm: 100, compassos: 4 })
  for (const som of ['bateria', 'baixo', 'piano'] as const) m.padrao(m.faixa(som), '', 4, [0, 4])
  return m.pronta()
}

export const EXEMPLOS = { samba, calma, pista, vazia } as const
export type Exemplo = keyof typeof EXEMPLOS
