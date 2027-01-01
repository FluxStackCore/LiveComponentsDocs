// As músicas prontas, escritas em texto curto e transformadas em notas.
import { COMPASSO, criarFaixa, DADOS, type Dados, type Faixa, type Musica, type Nota, type Som } from './musica'

const SEMI = 12

class Partitura {
  private notas: Nota[] = []
  private faixas: Faixa[] = []
  private readonly dados: Dados

  constructor(dados: Partial<Dados>) {
    this.dados = { ...DADOS, ...dados }
  }

  faixa(som: Som, mais: Partial<Faixa> = {}): string {
    const id = `f${this.faixas.length + 1}`
    this.faixas.push(criarFaixa(som, id, this.faixas.length + 1, mais))
    return id
  }

  nota(f: string, compasso: number, passo: number, passos: number, n: number, v = 96) {
    const i = Math.round(compasso * COMPASSO + passo * SEMI)
    this.notas.push({ id: `n${this.notas.length}`, f, i, d: Math.max(1, Math.round(passos * SEMI)), n, v })
  }

  /** `x` toca, `X` toca forte, `o` toca fraco. Um caractere por semicolcheia, repetido nos compassos pedidos. */
  batida(f: string, n: number, desenho: string, compassos: readonly number[]) {
    for (const compasso of compassos) {
      for (const [passo, letra] of [...desenho.replaceAll(' ', '')].entries()) {
        const v = { x: 92, X: 118, o: 54 }[letra]
        if (v) this.nota(f, compasso, passo, 1, n, v)
      }
    }
  }

  /** O mesmo acorde nos passos marcados. Cada marca dura até a próxima, ou `corte` passos. */
  acorde(f: string, compasso: number, desenho: string, notas: readonly number[], v = 78, corte = 16) {
    const marcas = [...desenho.replaceAll(' ', '')].flatMap((letra, passo) => (letra === '.' ? [] : [passo]))
    for (const [ordem, passo] of marcas.entries()) {
      const dura = Math.min(corte, (marcas[ordem + 1] ?? 16) - passo)
      for (const n of notas) this.nota(f, compasso, passo, dura, n, v)
    }
  }

  /** `69:2` é a nota 69 por duas semicolcheias; `-:4` é pausa. */
  melodia(f: string, compasso: number, linha: string, v = 92) {
    let passo = 0
    for (const parte of linha.trim().split(/\s+/)) {
      const [nota = '-', dura = '1'] = parte.split(':')
      if (nota !== '-') this.nota(f, compasso, passo, Number(dura) * 0.95, Number(nota), v)
      passo += Number(dura)
    }
  }

  pronta(): Musica {
    return { ...this.dados, faixas: this.faixas, notas: this.notas }
  }
}

const todos = [0, 1, 2, 3, 4, 5, 6, 7] as const

function samba(): Musica {
  const p = new Partitura({ nome: 'Samba de domingo', bpm: 98, suingue: 18, tom: 0, escala: 'maior' })
  const percussao = p.faixa('percussao', { volume: 0.85 })
  const violao = p.faixa('violao', { volume: 0.8, lado: -0.25, sala: 0.2 })
  const baixo = p.faixa('baixo', { volume: 0.75, sala: 0 })
  const flauta = p.faixa('flauta', { volume: 0.6, lado: 0.25, sala: 0.35, eco: 0.1 })
  p.batida(percussao, 86, 'x... .... x... ....', todos)
  p.batida(percussao, 87, '.... X... .... X..o', todos)
  p.batida(percussao, 54, 'Xoox xoox Xoox xoox', todos)
  p.batida(percussao, 65, 'x.x. xx.x .x.x .xx.', [2, 3, 4, 5, 6, 7])
  p.batida(percussao, 67, 'x... ..x. ..x. ....', [4, 5, 6, 7])
  p.batida(percussao, 68, '..x. x... .... x.x.', [4, 5, 6, 7])
  p.batida(percussao, 78, '.... .... ..x. x.x.', [3, 7])
  const acordes: [number, number[]][] = [
    [36, [55, 59, 64, 67]],
    [33, [55, 61, 64, 69]],
    [38, [53, 57, 60, 65]],
    [31, [53, 59, 62, 67]],
  ]
  for (const compasso of todos) {
    const [raiz, notas] = acordes[compasso % 4] ?? acordes[0]!
    p.acorde(violao, compasso, compasso % 2 ? 'x..x ..x. x..x ..x.' : 'x.x. .x.x ..x. x.x.', notas, 74, 2)
    p.melodia(
      baixo,
      compasso,
      `${raiz}:3 ${raiz}:1 ${raiz + 7}:3 ${raiz + 7}:1 ${raiz}:3 ${raiz}:1 ${raiz + 7}:2 ${raiz + 4}:2`,
      100,
    )
  }
  p.melodia(flauta, 2, '-:2 77:2 76:2 74:2 72:3 74:1 77:4', 84)
  p.melodia(flauta, 3, '74:6 71:2 67:4 -:4', 84)
  p.melodia(flauta, 4, '76:3 79:1 76:2 74:2 72:4 67:4', 88)
  p.melodia(flauta, 5, '73:3 76:1 73:2 69:2 67:4 -:4', 88)
  p.melodia(flauta, 6, '-:2 69:2 72:2 74:2 77:3 76:1 74:4', 88)
  p.melodia(flauta, 7, '74:2 76:2 74:2 71:2 72:8', 88)
  return p.pronta()
}

function calma(): Musica {
  const p = new Partitura({ nome: 'Chuva na janela', bpm: 76, suingue: 45, tom: 9, escala: 'menor' })
  const bateria = p.faixa('bateria', { volume: 0.7, brilho: 0.62, sala: 0.12 })
  const eletrico = p.faixa('eletrico', { volume: 0.8, lado: -0.15, sala: 0.35, brilho: 0.75 })
  const baixo = p.faixa('baixo', { volume: 0.8, sala: 0, brilho: 0.6 })
  const cordas = p.faixa('cordas', { volume: 0.35, sala: 0.6, brilho: 0.55 })
  const vibrafone = p.faixa('vibrafone', { volume: 0.55, lado: 0.3, sala: 0.45, eco: 0.35 })
  p.batida(bateria, 36, 'X... ...x ..x. ....', todos)
  p.batida(bateria, 38, '.... X... .... X..o', todos)
  p.batida(bateria, 42, 'x.o. x.o. x.o. x.ox', todos)
  p.batida(bateria, 46, '.... .... .... ..x.', [3, 7])
  const acordes: [number, number[]][] = [
    [41, [57, 60, 64, 67]],
    [40, [55, 59, 62, 67]],
    [38, [53, 57, 60, 64]],
    [33, [55, 60, 64, 71]],
  ]
  for (const compasso of todos) {
    const [raiz, notas] = acordes[compasso % 4] ?? acordes[0]!
    p.acorde(eletrico, compasso, 'x... ...x .... x...', notas, 70)
    p.melodia(baixo, compasso, `${raiz}:6 ${raiz}:2 -:2 ${raiz + 7}:2 ${raiz + 12}:2 ${raiz + 7}:2`, 98)
    if (compasso > 3) p.acorde(cordas, compasso, 'x... .... .... ....', [...notas.slice(1), notas[0]! + 12], 60)
  }
  p.melodia(vibrafone, 2, '-:4 76:2 74:2 72:2 69:2 72:4', 76)
  p.melodia(vibrafone, 3, '71:6 67:2 64:8', 76)
  p.melodia(vibrafone, 4, '72:3 74:1 76:4 79:2 76:2 74:4', 82)
  p.melodia(vibrafone, 5, '74:3 76:1 74:4 71:4 67:4', 82)
  p.melodia(vibrafone, 6, '-:2 69:2 72:2 76:2 81:4 79:4', 84)
  p.melodia(vibrafone, 7, '76:8 72:4 71:4', 78)
  return p.pronta()
}

function pista(): Musica {
  const p = new Partitura({ nome: 'Luz de pista', bpm: 124, suingue: 0, tom: 9, escala: 'menor' })
  const bateria = p.faixa('bateria', { volume: 0.85, sala: 0.05 })
  const grave = p.faixa('grave', { volume: 0.8, sala: 0 })
  const cordas = p.faixa('cordas', { volume: 0.5, sala: 0.5, brilho: 0.7 })
  const solo = p.faixa('solo', { volume: 0.45, lado: 0.2, sala: 0.3, eco: 0.4, brilho: 0.8 })
  const piano = p.faixa('piano', { volume: 0.55, lado: -0.2, sala: 0.3 })
  p.batida(bateria, 36, 'X... X... X... X...', todos)
  p.batida(bateria, 39, '.... X... .... X...', [2, 3, 4, 5, 6, 7])
  p.batida(bateria, 42, 'o.o. o.o. o.o. o.oo', todos)
  p.batida(bateria, 46, '..x. ..x. ..x. ..x.', [2, 3, 4, 5, 6, 7])
  p.batida(bateria, 49, 'X... .... .... ....', [4])
  p.batida(bateria, 50, '.... .... .... xx..', [3, 7])
  p.batida(bateria, 41, '.... .... .... ..xx', [3, 7])
  const acordes: [number, number[]][] = [
    [33, [57, 60, 64]],
    [29, [57, 60, 65]],
    [36, [55, 60, 64]],
    [31, [55, 59, 62]],
  ]
  for (const compasso of todos) {
    const [raiz, notas] = acordes[compasso % 4] ?? acordes[0]!
    p.melodia(grave, compasso, `-:2 ${raiz}:2 -:2 ${raiz}:2 -:2 ${raiz}:2 ${raiz + 12}:1 -:1 ${raiz}:2`, 108)
    p.acorde(cordas, compasso, 'x... .... .... ....', [notas[0]! - 12, ...notas], 66)
    if (compasso > 1)
      p.acorde(
        piano,
        compasso,
        'x..x ..x. ..x. .x..',
        notas.map((n) => n + 12),
        84,
        2,
      )
    if (compasso > 3) {
      const [a = 60, b = 64, c = 67] = notas
      p.melodia(solo, compasso, [a, b, c, a + 12, c, b, c, a + 12].map((n) => `${n + 12}:1 -:1`).join(' '), 80)
    }
  }
  return p.pronta()
}

function vazia(): Musica {
  const p = new Partitura({ bpm: 100, compassos: 4 })
  p.faixa('bateria')
  p.faixa('baixo')
  p.faixa('piano')
  return p.pronta()
}

export const EXEMPLOS = { samba, calma, pista, vazia } as const
export type Exemplo = keyof typeof EXEMPLOS
