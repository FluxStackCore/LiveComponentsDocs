---
titulo: Trabalho em segundo plano
descricao: O que a pessoa não precisa esperar, com novas tentativas e hora marcada.
---

São dois jeitos, os dois de `@server/background`:

| | `after(fn)` | `defineJob({ ... })` |
| --- | --- | --- |
| Quando roda | Logo depois da resposta | Quando houver vaga, na hora marcada ou repetindo |
| Se der erro | Vai para o log | Tenta de novo, esperando cada vez mais |
| Se o servidor cair | Perde | Volta, se houver [SQLite](/docs/guias/banco) |
| Bom para | Registrar um acesso | E-mail, cobrança, relatório, limpeza |

## Uma tarefa

```ts app/server/jobs/boasVindas.ts
import { defineJob } from '@server/background'

export const boasVindas = defineJob({
  name: 'boas-vindas',
  run: async ({ contaId }: { contaId: number }, { signal }) => {
    signal.throwIfAborted()
    console.log('Mandando boas-vindas para a conta', contaId) // aqui, o seu serviço de e-mail
  },
})
```

Exporte-a no `index.ts` da pasta. É assim que o servidor a conhece ao ligar:

```ts app/server/jobs/index.ts mudar
-export {}
+export { boasVindas } from './boasVindas'
+export { limpeza } from './limpeza'
```

E ponha na fila, de uma ação, rota, página ou Live Component:

```ts app/server/cadastro.ts
import { after } from '@server/background'
import { boasVindas } from '@server/jobs'

export async function aoCriarConta(contaId: number) {
  await boasVindas.enqueue({ contaId })
  await boasVindas.enqueue({ contaId }, { delay: 3600 }) // de novo, daqui a uma hora
  after(() => console.log('A resposta já saiu'))
}
```

## Repetir

```ts app/server/jobs/limpeza.ts
import { defineJob } from '@server/background'

export const limpeza = defineJob({
  name: 'limpeza',
  every: '0 3 * * *', // todo dia às 3h, na hora do servidor
  single: true, // uma de cada vez
  run: () => console.log('Apagando o que venceu'),
})
```

`every` usa os cinco campos do cron: minuto, hora, dia, mês e dia da semana. Se o servidor estava desligado na hora, ela roda uma vez ao ligar (com SQLite).

## Dois cuidados

- **A tarefa pode rodar duas vezes.** Se o servidor cai depois de mandar o e-mail e antes de anotar, ela volta. Anote o que já foi feito, ou use a chave de idempotência do serviço.
- **Mande ids, e não dados.** O conteúdo fica no banco até a tarefa terminar. Nada de senha ou token.

## Ver o que falhou

`GET /api/jobs` mostra quantas esperam, rodam e falharam, com o motivo. `POST /api/jobs/:id/retry` manda uma de novo. Em produção, os dois pedem `Authorization: Bearer` com o `MONITORING_TOKEN`.

Tudo roda no processo do site, até cinco de cada vez (`JOBS_CONCURRENCY`). Uma conta pesada trava as páginas; para ela, abra um `Worker` do Bun.
