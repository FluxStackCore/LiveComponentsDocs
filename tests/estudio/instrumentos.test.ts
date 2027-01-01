import { describe, expect, it } from 'bun:test'
import { existsSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { ehKit, PECAS, type Som, SONS } from '@shared/estudio/musica'
import { escolher, type Trecho } from '@client/src/estudio/gravados'
import { ELETRONICA } from '@client/src/estudio/maisInstrumentos'
import mapa from '@client/src/estudio/sons/mapa.json'

const pasta = join(import.meta.dir, '../../app/client/src/estudio/sons')
const FEITOS: readonly Som[] = ['eletronica', 'grave', 'acido', 'solo', 'almofada', 'gotas', 'kalimba']
const gravados = Object.entries(mapa) as [Som, { volume: number; notas: number[][] }][]

describe('instrumentos gravados', () => {
  it('todo som é gravado ou feito pelo navegador, e nenhum é os dois', () => {
    expect([...gravados.map(([som]) => som), ...FEITOS].sort()).toEqual(SONS.map(({ id }) => id).sort())
  })
  it.each(gravados)('%s: o arquivo existe, é leve, e cada nota cabe no seu lugar', (som, { volume, notas }) => {
    const arquivo = join(pasta, `${som}.mp3`)
    expect(existsSync(arquivo)).toBe(true)
    expect(statSync(arquivo).size).toBeLessThan(400 * 1024)
    expect(volume).toBeGreaterThan(0)
    let antes = 0
    for (const [n = 0, , altura = 0, inicio = 0, tamanho = 0, volta = 0, some = 0] of notas) {
      // O pulso de acerto fica antes de 0,1 s, e as notas não se encostam.
      expect(inicio).toBeGreaterThan(Math.max(0.1, antes))
      antes = inicio + tamanho
      if (!ehKit(som)) expect(Math.abs(altura - n)).toBeLessThan(1.1)
      expect(volta).toBeLessThan(tamanho)
      expect(some).toBeGreaterThanOrEqual(0)
    }
  })
  it('todos juntos cabem em 12 MB', () => {
    const total = gravados.reduce((soma, [som]) => soma + statSync(join(pasta, `${som}.mp3`)).size, 0)
    expect(total).toBeLessThan(12e6)
  })
  it('os kits têm todas as peças', () => {
    for (const som of ['bateria', 'percussao'] as const)
      expect(new Set(mapa[som].notas.map(([n]) => n))).toEqual(new Set(PECAS[som].map(({ n }) => n)))
    for (const { n } of PECAS.eletronica) expect(ELETRONICA[n]).toBeFunction()
  })
  it('os créditos citam de onde veio cada acervo', async () => {
    const texto = await Bun.file(join(import.meta.dir, '../../app/client/public/sons/LICENCAS.txt')).text()
    for (const nome of ['VCSL', 'VSCO 2', 'Virtuosity Drums', 'FreePats', 'jRhodes3d', 'Frank Wen', 'CC BY 4.0'])
      expect(texto).toContain(nome)
  })
})

describe('qual gravação toca', () => {
  const trecho = (n: number, camada: number, inicio = 0): Trecho => ({
    ...{ n, camada, inicio, altura: n, tamanho: 1, volta: 0, some: 0 },
  })
  const duas = [trecho(60, 0), trecho(60, 1), trecho(66, 0), trecho(66, 1)]
  it('a mais perto, na camada da força', () => {
    expect(escolher(duas, 62, 0.1, 1, 0)).toBe(duas[0])
    expect(escolher(duas, 62, 1, 1, 0)).toBe(duas[1])
    expect(escolher(duas, 90, 1, 1, 0)).toBe(duas[3])
  })
  it('sem a camada ali perto, troca de camada em vez de esticar a nota', () => {
    expect(escolher([trecho(60, 0), trecho(84, 1)], 82, 0.1, 1, 0)).toMatchObject({ n: 84, camada: 1 })
  })
  it('batidas iguais se revezam', () => {
    const iguais = [trecho(42, 0, 1), trecho(42, 0, 2), trecho(46, 0, 3)]
    expect([0, 1, 2].map((vez) => escolher(iguais, 42, 0.5, 0, vez)?.inicio)).toEqual([1, 2, 1])
  })
})
