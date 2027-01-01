---
titulo: Receber arquivos
descricao: Um arquivo num formulário comum, ou em pedaços, com barra de progresso.
---

Há dois jeitos. Para uma foto de perfil ou um documento, um formulário comum basta. Para arquivo grande, com progresso na tela, use o envio em pedaços.

## Num formulário

O arquivo chega na Server Action como qualquer campo. `t.File` confere tipo e tamanho, e `saveUpload` grava:

```ts app/client/src/pages/perfil/actions.ts
'use server'
import { actionRequest, parseInput, saveUpload, t } from '@server/action'
import { getRateLimiter } from '@server/auth'

export interface Estado {
  erro?: string
  foto?: string
}

const Perfil = t.Object({
  foto: t.File({ type: 'image', maxSize: '900k', error: 'Envie uma imagem de até 900 KB.' }),
})

export async function guardarFoto(_estado: Estado, formulario: FormData): Promise<Estado> {
  const vezes = await getRateLimiter().hit(`foto:${actionRequest().ip}`, 3600)
  if (vezes > 20) return { erro: 'Muitos envios. Tente mais tarde.' }
  const entrada = parseInput(Perfil, formulario)
  if (!entrada.ok) return { erro: entrada.errors.foto ?? 'Arquivo inválido.' }
  return { foto: await saveUpload(entrada.data.foto, { folder: 'fotos' }) } // grave o endereço no banco
}
```

```tsx app/client/src/pages/perfil/Formulario.tsx
'use client'
import { useActionState } from 'react'
import { guardarFoto } from './actions'

export function Formulario() {
  const [estado, acao, enviando] = useActionState(guardarFoto, {})
  return (
    <form action={acao}>
      <input name="foto" type="file" accept="image/*" aria-label="Foto" />
      <button disabled={enviando}>Guardar</button>
      {estado.erro && <p role="alert">{estado.erro}</p>}
      {estado.foto && <img src={estado.foto} alt="A sua foto" width={96} />}
    </form>
  )
}
```

```tsx app/client/src/pages/perfil/index.tsx
import { Formulario } from './Formulario'

export const title = 'Perfil'

export default function Perfil() {
  return <Formulario />
}
```

- O nome do arquivo é sorteado, e o que veio do navegador nunca é usado.
- O envio inteiro cabe em 1 MB. Para mais, aumente `RSC_ACTIONS_MAX_BODY_BYTES`, com uma folga acima do `maxSize`.
- O tipo é o que o navegador declarou, e pode ser mentira. Se o conteúdo importa, abra a imagem com uma biblioteca antes de aceitar.

## Em pedaços, com progresso

Experimente com uma imagem. Ela é apagada deste servidor em dez minutos:

[demo:envio]

### No servidor

Nenhum componente aceita arquivos até declarar `static upload`:

```ts app/server/live/LiveEnvio.ts
import { LiveComponent } from '@core/types/types'

export class LiveEnvio extends LiveComponent<typeof LiveEnvio.defaultState> {
  static componentName = 'LiveEnvio'
  static upload = { maxSize: 2 * 1024 * 1024, types: ['image/png', 'image/jpeg', 'image/webp'] }
  static updatableFields = [] as const
  static defaultState = { progresso: 0, endereco: '', erro: '' }

  // O cliente de upload chama estas cinco, nesta ordem.
  static publicActions = ['startUpload', 'updateProgress', 'completeUpload', 'failUpload', 'reset'] as const

  async startUpload(_arquivo: { fileName: string; fileSize: number; fileType: string }) {
    this.setState({ progresso: 0, endereco: '', erro: '' })
  }

  async updateProgress({ progress }: { progress: number; bytesUploaded: number; totalBytes: number }) {
    this.state.progresso = Math.min(100, Math.max(0, Number(progress) || 0))
  }

  async completeUpload({ fileUrl }: { fileUrl: string }) {
    this.setState({ progresso: 100, endereco: fileUrl })
  }

  async failUpload({ error }: { error: string }) {
    this.state.erro = error
  }

  async reset() {
    this.setState({ progresso: 0, endereco: '', erro: '' })
  }
}
```

### Na tela

```tsx app/client/src/live/Envio.tsx
'use client'
import { Live, useLiveChunkedUpload } from '@/core/client'
import { LiveEnvio } from '@server/live/LiveEnvio'

export function Envio() {
  const live = Live.use(LiveEnvio, { persistState: false })
  const { uploading, uploadFile } = useLiveChunkedUpload(live)
  const { progresso, endereco, erro } = live.$state
  return (
    <div>
      <input
        type="file"
        aria-label="Imagem"
        accept="image/png,image/jpeg,image/webp"
        disabled={!live.$ready || uploading}
        onChange={({ target }) => {
          const arquivo = target.files?.[0]
          if (arquivo) void uploadFile(arquivo).catch(() => {})
        }}
      />
      <progress value={progresso} max={100} />
      {endereco && <img src={endereco} alt="A imagem enviada" width={96} />}
      {erro && <p role="alert">Não deu certo. Envie PNG, JPEG ou WebP de até 2 MB.</p>}
    </div>
  )
}
```

O motivo que chega em `erro` vem do framework, em inglês. Serve para você investigar; na tela, escreva a sua frase.

Os arquivos vão para a pasta `uploads/`, com um nome sorteado, e abrem em `/api/uploads/...`.

### O que é conferido

- Tamanho e tipo, contra `static upload`.
- O conteúdo: um programa com nome de `foto.png` é recusado pelos primeiros bytes.
- Extensões perigosas, mesmo escondidas, como `nota.exe.jpg`.
- Uma cota por dia: 500 MB por pessoa, ou por IP de quem não entrou.

Os limites do servidor ficam no `.env`: `LIVE_UPLOAD_MAX_FILE_MB` (50), `LIVE_UPLOAD_USER_MB_PER_DAY` e `LIVE_UPLOAD_IP_MB_PER_DAY` (500 cada). Com o último em `0`, só envia quem entrou.

> [!ATENCAO]
> Os arquivos são **públicos** para quem tiver o endereço. E, sem `static auth = { required: true }`, qualquer visitante pode enviar. Para um arquivo particular, ponha uma [regra de pedido](/docs/guias/regras-de-pedido) em `/api/uploads/`, ou guarde-o em outra pasta e entregue por uma rota que confere quem pede.

### Endereço que vem do navegador

`completeUpload` recebe o endereço por meio do navegador, que pode mentir. Para mostrar só na tela da própria pessoa, como aqui, não faz mal. Antes de gravar no banco, confira que ele começa com `/api/uploads/`.

## Apagar os antigos

Nada apaga `uploads/` por você. Uma [tarefa agendada](/docs/guias/segundo-plano) resolve. Esta é a deste site:

```ts app/server/jobs/limparUploads.ts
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
    const itens = await readdir(PASTA, { withFileTypes: true }).catch(() => [])
    const nomes = itens.flatMap((item) => (item.isFile() ? [item.name] : [])) // as subpastas ficam
    const arquivos = await Promise.all(
      nomes.map(async (nome) => ({ caminho: join(PASTA, nome), criado: (await stat(join(PASTA, nome))).mtimeMs })),
    )
    const novosPrimeiro = arquivos.sort((a, b) => b.criado - a.criado)
    const sai = novosPrimeiro.filter(({ criado }, i) => i >= MAXIMO || Date.now() - criado > VALE_MS)
    await Promise.all(sai.map(({ caminho }) => unlink(caminho)))
  },
})
```

```ts app/server/jobs/index.ts mudar
-export {}
+export { limparUploads } from './limparUploads'
```

> [!ATENCAO]
> Ela apaga **todo** arquivo solto em `uploads/`, porque aqui eles só servem à demonstração. O que foi para uma subpasta, como `fotos/`, fica. Se os seus envios valem mais que dez minutos, apague só os que nenhuma linha do banco usa.
