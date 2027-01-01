import { expect, test } from 'bun:test'
import {
  COMPASSO,
  criarFaixa,
  DADOS,
  LIMITES,
  limparMusica,
  mudarMusica,
  type Musica,
  partitura,
} from '@shared/estudio/musica'

const musica = (mais: Partial<Musica> = {}): Musica => ({
  ...DADOS,
  compassos: 8,
  faixas: [criarFaixa('piano', 'f1')],
  padroes: [{ id: 'p1', f: 'f1', nome: '', c: 2 }],
  blocos: [{ id: 'b1', p: 'p1', em: 0, c: 2, de: 0 }],
  secoes: [],
  notas: [
    { id: 'n1', p: 'p1', i: 0, d: 12, n: 60, v: 100 },
    { id: 'n2', p: 'p1', i: COMPASSO, d: COMPASSO, n: 62, v: 100 },
  ],
  ...mais,
})
const ouve = (m: Musica) =>
  partitura(m)
    .todas()
    .map(({ n, i, d }) => [n, i / COMPASSO, d / COMPASSO])

test('bloco maior que o padrão repete, menor corta, e dividido parte do meio', () => {
  const um = 12 / COMPASSO
  expect(ouve(musica({ blocos: [{ id: 'b1', p: 'p1', em: 1, c: 5, de: 0 }] }))).toEqual([
    [60, 1, um],
    [62, 2, 1],
    [60, 3, um],
    [62, 4, 1],
    [60, 5, um],
  ])
  expect(ouve(musica({ blocos: [{ id: 'b1', p: 'p1', em: 3, c: 2, de: 1 }] }))).toEqual([
    [62, 3, 1],
    [60, 4, um],
  ])
})

test('perguntar aos pedaços dá o mesmo que perguntar de uma vez', () => {
  const m = musica({ blocos: [{ id: 'b1', p: 'p1', em: 0, c: 8, de: 1 }] })
  const { entre, todas } = partitura(m)
  const pedacos = Array.from({ length: 100 }, (_, k) => entre((k * 8 * COMPASSO) / 100, ((k + 1) * 8 * COMPASSO) / 100))
  expect(pedacos.flat()).toEqual(todas())
})

test('toda mudança devolve a que a desfaz, também o que saiu por tabela', () => {
  const antes = musica({ secoes: [{ id: 's1', nome: 'Final', em: 6 }] })
  const mudancas = [
    { compassos: 1 },
    { blocos: { tirar: ['b1'] } },
    { padroes: { por: [{ id: 'p1', f: 'f1', nome: 'A', c: 1 }] } },
    { notas: { por: [{ id: 'n3', p: 'p1', i: 24, d: 12, n: 64, v: 90 }], tirar: ['n1'] } },
  ]
  for (const mudanca of mudancas) {
    const feita = mudarMusica(antes, mudanca)
    if (!feita) throw new Error('recusou')
    expect(feita.musica).not.toEqual(antes)
    const desfeita = mudarMusica(feita.musica, feita.volta)?.musica
    const ordenar = (m?: Musica) => ({ ...m, notas: m?.notas.toSorted((a, b) => a.id.localeCompare(b.id)) })
    expect(ordenar(desfeita)).toEqual(ordenar(antes))
  }
})

test('padrão sem bloco some com as notas, e o que passa do limite é recusado inteiro', () => {
  expect(mudarMusica(musica(), { blocos: { tirar: ['b1'] } })?.musica).toMatchObject({
    padroes: [],
    blocos: [],
    notas: [],
  })
  const demais = Array.from({ length: LIMITES.notas + 1 }, (_, k) => ({
    id: `x${k}`,
    p: 'p1',
    i: 0,
    d: 1,
    n: 60,
    v: 1,
  }))
  expect(mudarMusica(musica(), { notas: { por: demais } })).toBeNull()
})

test('o que não mudou continua sendo o mesmo objeto: é o que faz só a mudança viajar', () => {
  const antes = musica()
  const depois = mudarMusica(antes, { notas: { por: [{ id: 'n9', p: 'p1', i: 24, d: 12, n: 64, v: 90 }] } })?.musica
  expect(depois?.blocos).toBe(antes.blocos)
  expect(depois?.notas[0]).toBe(antes.notas[0] as never)
})

test('lixo de fora não entra', () => {
  const ruim = {
    blocos: { por: [null, { id: 'b2', p: 'nada', em: 0 }, { id: '<x>', p: 'p1', em: 0 }], tirar: 7 },
    notas: 'x',
  }
  expect(mudarMusica(musica(), ruim as never)?.musica).toEqual(musica())
})

test('arquivo do formato antigo abre igual: cada faixa vira um bloco', () => {
  const antiga = {
    ...{ ...DADOS, compassos: 8, faixas: [criarFaixa('piano', 'f1')] },
    notas: [{ id: 'n1', f: 'f1', i: 5 * COMPASSO, d: 48, n: 60, v: 100 }],
  }
  const nova = limparMusica(antiga)
  expect(nova.blocos).toEqual([{ id: 'f1', p: 'f1', em: 0, c: 8, de: 0 }])
  expect(ouve(nova)).toEqual([[60, 5, 0.25]])
  expect(limparMusica(JSON.parse(JSON.stringify(nova)))).toEqual(nova)
})
