---
titulo: Receber arquivos
descricao: Envio em pedaços, com progresso, tipos aceitos e limite de tamanho.
---

Experimente com uma imagem. Ela é apagada deste servidor em dez minutos:

[demo:envio]

## No servidor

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

## Na tela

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
      {erro && <p role="alert">{erro}</p>}
    </div>
  )
}
```

Os arquivos vão para a pasta `uploads/`, com um nome sorteado, e abrem em `/api/uploads/...`.

## O que é conferido

- Tamanho e tipo, contra `static upload`.
- O conteúdo: um programa com nome de `foto.png` é recusado pelos primeiros bytes.
- Extensões perigosas, mesmo escondidas, como `nota.exe.jpg`.
- Uma cota por dia: 500 MB por pessoa, ou por IP de quem não entrou.

> [!ATENCAO]
> Os arquivos são **públicos** para quem tiver o endereço. E, sem `static auth = { required: true }`, qualquer visitante pode enviar. Para um arquivo particular, guarde-o fora de `uploads/` e entregue por uma rota que confere quem pede.

## Endereço que vem do navegador

`completeUpload` recebe o endereço por meio do navegador, que pode mentir. Para mostrar só na tela da própria pessoa, como aqui, não faz mal. Antes de gravar no banco, confira que ele começa com `/api/uploads/`.

## Apagar os antigos

Nada apaga `uploads/` por você. Uma [tarefa agendada](/docs/guias/segundo-plano) resolve; a deste site está [no repositório](https://github.com/FluxStackCore/LiveComponentsDocs/blob/main/app/server/jobs/limparUploads.ts).
