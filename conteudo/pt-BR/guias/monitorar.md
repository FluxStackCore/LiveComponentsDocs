---
titulo: Acompanhar no ar
descricao: Id em cada pedido, métricas, o que está lento e para onde vão os erros.
---

## Achar o que aconteceu com alguém

Cada resposta traz um `X-Request-Id`, como `3f9a1c20b7de`. O mesmo id está em todas as linhas de log daquele pedido e no corpo do erro 500. Quem reclamar manda o id, e você acha o resto com uma busca.

`LOG_FORMAT=json` escreve um registro por linha, para um coletor. O log tem o caminho e o IP, e nunca a busca do endereço, os cookies ou o corpo.

Nas suas linhas, use `logger`, de `@core/utils/logger`, e não `console.log`.

## Mandar os erros a um serviço

Todo erro inesperado passa por `onError`:

```ts app/server/index.ts mudar
+import { onError } from '@core/server/monitoring'
 import { FluxStackFramework, staticFilesPlugin } from '@core/server'
...
 import '@server/jobs'
 
+onError((erro, { source, name, requestId }) => {
+  // aqui você chama o Sentry ou outro serviço
+  console.error('Aviso:', source, name, requestId, erro instanceof Error ? erro.message : erro)
+})
+
```

`source` diz de onde veio: `route`, `page`, `action`, `live`, `after`, `job` ou `process`. Dados inválidos, 404 e `LiveError` não contam como erro.

## Métricas

`GET /api/metrics` está no formato do Prometheus: pedidos e tempos por rota, página e ação, tarefas, erros, conexões e memória. Em produção responde 403 até você definir `MONITORING_TOKEN`:

```yaml
# prometheus.yml
scrape_configs:
  - job_name: meu-app
    metrics_path: /api/metrics
    authorization: { credentials: O_MESMO_MONITORING_TOKEN }
    static_configs: [{ targets: ["meu-app:3000"] }]
```

Os números ficam na memória e recomeçam com o servidor. O Prometheus sabe lidar com isso.

## O que está lento

Rota, página ou ação que passe de um segundo vai para o log, no máximo uma vez por minuto cada. `SLOW_REQUEST_MS` muda o limite.

## Saúde

São duas perguntas diferentes:

| Rota | Responde | Quem usa |
| --- | --- | --- |
| `/api/health` | O processo está vivo. Traz a versão e o tempo no ar | O seu monitor |
| `/api/ready` | Ele consegue atender: 503 se uma conferência falhar, se falta um pacote, ou se está desligando | A plataforma, antes de mandar visitas |

Com banco, a conferência dele já vem ligada. Para outra, em `app/server/index.ts`:

```ts app/server/index.ts mudar
 ready.check('banco', () => db().query('SELECT 1').get())
+ready.check('estoque', async () => {
+  const resposta = await fetch('https://estoque.exemplo.com/ping')
+  if (!resposta.ok) throw new Error(`estoque respondeu ${resposta.status}`)
+})
```

Registre só o indispensável. Com um servidor só, uma conferência que falha tira o site inteiro do ar. O serviço de e-mail fora do ar não impede ninguém de navegar.
