import { describe, expect, it } from 'bun:test'
import { EXEMPLOS } from '@shared/estudio/exemplos'
import { deMidi, MidiInvalido, paraMidi } from '@shared/estudio/midi'
import {
  COMPASSO,
  corrido,
  criarFaixa,
  DADOS,
  dobrar,
  LIMITES,
  limparFaixa,
  limparMusica,
  limparNota,
  type Musica,
} from '@shared/estudio/musica'

const semIds = ({ notas }: Musica) =>
  notas.map(({ i, d, n, v }) => [i, d, n, v].join()).sort()

describe('o que chega de fora', () => {
  const faixas = new Set(['f1'])
  it('nota fora da música ou de faixa que não existe fica de fora', () => {
    const boa = { id: 'a', f: 'f1', i: 0, d: 12, n: 60, v: 100 }
    expect(limparNota(boa, faixas, 1)).toEqual(boa)
    for (const ruim of [{ f: 'outra' }, { i: COMPASSO }, { i: -5 }, { i: Number.NaN }, { id: '<b>' }, { id: 7 }]) {
      expect(limparNota({ ...boa, ...ruim }, faixas, 1)).toBeNull()
    }
    expect(limparNota(null, faixas, 1)).toBeNull()
  })
  it('valores fora do limite voltam para dentro', () => {
    const nota = limparNota({ id: 'a', f: 'f1', i: 180.4, d: 9e9, n: 900, v: 0 }, faixas, 1)
    expect(nota).toEqual({ id: 'a', f: 'f1', i: 180, d: 12, n: 127, v: 1 })
    const faixa = limparFaixa({ id: 'x', volume: 7, lado: -3, som: 'nada', nome: `a${'b'.repeat(90)}` }, criarFaixa('piano', 'f1'))
    expect(faixa).toMatchObject({ id: 'f1', volume: 1, lado: -1, som: 'piano' })
    expect(faixa.nome).toHaveLength(LIMITES.nome)
  })
  it('música inteira: limites, ids repetidos e lixo', () => {
    const faixasDemais = Array.from({ length: 40 }, (_, i) => criarFaixa('piano', `f${i}`))
    const notasDemais = Array.from({ length: 5000 }, (_, i) => ({ id: `n${i}`, f: 'f1', i: 0, d: 1, n: 60, v: 90 }))
    const limpa = limparMusica({ compassos: 999, bpm: 'x', escala: '__proto__', faixas: faixasDemais, notas: notasDemais })
    expect(limpa.faixas).toHaveLength(LIMITES.faixas)
    expect(limpa.notas).toHaveLength(LIMITES.notas)
    expect(limpa).toMatchObject({ compassos: LIMITES.compassos, bpm: DADOS.bpm, escala: 'todas' })
    expect(limparMusica([1, 2])).toEqual({ ...DADOS, faixas: [], notas: [] })
  })
})

describe('tempo', () => {
  it('dá a volta no trecho, e a contagem vem antes do começo', () => {
    const trecho = { de: 100, ate: 300 }
    expect([dobrar(50, trecho), dobrar(299, trecho), dobrar(300, trecho), dobrar(750, trecho)]).toEqual([50, 299, 100, 150])
    const transporte = { tocando: true, inicio: 1000, de: 48 }
    expect(corrido(transporte, 60, 2000)).toBe(96)
    expect(corrido(transporte, 60, 500)).toBe(24)
  })
})

describe('exemplos', () => {
  it.each(Object.entries(EXEMPLOS))('%s cabe nos limites e não perde nada na conferência', (_nome, criar) => {
    const musica = criar()
    expect(limparMusica(JSON.parse(JSON.stringify(musica)))).toEqual(musica)
  })
})

describe('.mid', () => {
  it.each(['samba', 'calma', 'pista'] as const)('%s volta com as mesmas notas', (nome) => {
    const musica = EXEMPLOS[nome]()
    const volta = deMidi(paraMidi(musica))
    expect(semIds(volta)).toEqual(semIds(musica))
    expect(volta.faixas.map(({ som }) => som)).toEqual(musica.faixas.map(({ som }) => som))
    expect(volta).toMatchObject({ nome: musica.nome, bpm: musica.bpm, compassos: musica.compassos })
  })
  it('guarda os compassos vazios do final', () => {
    const musica = { ...EXEMPLOS.vazia(), compassos: 6, notas: [{ id: 'a', f: 'f3', i: 0, d: 12, n: 60, v: 90 }] }
    expect(deMidi(paraMidi(musica)).compassos).toBe(6)
  })
  it('lê o que outros programas escrevem: status corrente, volume 0 para soltar e outra resolução', () => {
    const trilha = [0, 0xc0, 33, 0, 0x90, 40, 100, 0x83, 0x60, 40, 0, 0, 43, 80, 0x83, 0x60, 43, 0, 0, 0xff, 0x2f, 0]
    const bytes = [0x4d, 0x54, 0x68, 0x64, 0, 0, 0, 6, 0, 0, 0, 1, 1, 0xe0, 0x4d, 0x54, 0x72, 0x6b, 0, 0, 0, trilha.length, ...trilha]
    const musica = deMidi(Uint8Array.from(bytes))
    expect(musica.faixas[0]?.som).toBe('baixo')
    expect(musica.notas.map(({ i, d, n, v }) => [i, d, n, v])).toEqual([[0, 48, 40, 100], [48, 48, 43, 80]])
  })
  it('arquivo cortado ou que não é .mid: um erro só, sem travar', () => {
    const inteiro = paraMidi(EXEMPLOS.samba())
    expect(() => deMidi(new Uint8Array())).toThrow(MidiInvalido)
    expect(() => deMidi(new TextEncoder().encode('isto não é uma música, é um texto'))).toThrow(MidiInvalido)
    for (let corte = 14; corte < 400; corte += 7) {
      try {
        deMidi(inteiro.slice(0, corte))
      } catch (erro) {
        expect(erro).toBeInstanceOf(MidiInvalido)
      }
    }
  })
})
