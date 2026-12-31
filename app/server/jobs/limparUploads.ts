import { readdir, stat, unlink } from 'node:fs/promises'
import { join } from 'node:path'
import { defineJob } from '@server/background'

const PASTA = 'uploads'
const VALE_MS = 10 * 60_000
const MAXIMO = 40

/** Os arquivos da demonstração são públicos: saem em dez minutos, ou antes se passarem de quarenta. */
export const limparUploads = defineJob({
  name: 'limpar-uploads',
  every: '* * * * *',
  single: true,
  run: async () => {
    const nomes = await readdir(PASTA).catch(() => [])
    const arquivos = await Promise.all(
      nomes.map(async (nome) => ({ caminho: join(PASTA, nome), criado: (await stat(join(PASTA, nome))).mtimeMs })),
    )
    const novosPrimeiro = arquivos.sort((a, b) => b.criado - a.criado)
    const sai = novosPrimeiro.filter(({ criado }, i) => i >= MAXIMO || Date.now() - criado > VALE_MS)
    await Promise.all(sai.map(({ caminho }) => unlink(caminho)))
  },
})
