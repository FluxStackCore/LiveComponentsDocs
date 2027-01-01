---
titulo: Trocar de versão sem cair
descricao: Publicar com gente no site: nenhum pedido perdido, e a aba aberta não quebra.
---

Parar a versão antiga e ligar a nova leva um ou dois segundos. Dá para ninguém perceber.

## O proxy espera

O caminho que recomendamos é o [Caddy](https://caddyserver.com) segurar os pedidos até o servidor voltar:

```text
meusite.com {
	reverse_proxy localhost:3000 {
		lb_try_duration 30s
		lb_try_interval 100ms
	}
}
```

`lb_try_duration` precisa ser maior que a troca inteira, de parar o contêiner até o novo responder em `/api/ready`.

Medimos com 8 visitantes e a troca de um contêiner: com 30 s, nenhum pedido perdido em três trocas. Sem as duas linhas, a troca sempre perde alguns. Só o Caddy foi medido.

Quem já tinha um pedido em andamento também termina: ao parar, o servidor espera por ele até 8 segundos (`SHUTDOWN_TIMEOUT_MS`).

## As duas chaves

Gere uma vez, guarde com os segredos do servidor e use as mesmas em todas as versões:

```bash sozinho
openssl rand -base64 32
```

| Variável | Sem ela |
| --- | --- |
| `LIVE_STATE_SECRET` | As telas de tempo real abertas recomeçam do zero a cada deploy |
| `RSC_ACTIONS_KEY` | Um formulário que já estava aberto pode falhar ao ser enviado |

Em produção, o servidor avisa ao ligar quando falta uma.

## O que vê quem está com o site aberto

| A pessoa | O que acontece |
| --- | --- |
| Clica num link | A página abre inteira, já na versão nova |
| Está numa tela de tempo real | Reconecta sozinha, e um aviso oferece recarregar |
| Envia um formulário já aberto | Funciona, com `RSC_ACTIONS_KEY` |
| Abre algo carregado só na hora | A página recarrega uma vez, na versão nova |
| Está logada | Continua, se o projeto tem banco |

## Quando o estado muda de formato

A aba aberta guarda o estado antigo de cada Live Component. Se a versão nova muda o **tipo** de um campo, aumente `stateVersion`:

```ts app/server/live/LiveFiltro.ts
import { LiveComponent } from '@core/types/types'

export class LiveFiltro extends LiveComponent<typeof LiveFiltro.defaultState> {
  static componentName = 'LiveFiltro'
  static stateVersion = 2 // filtro era um texto, e virou uma lista
  static publicActions = ['escolher'] as const
  static updatableFields = [] as const
  static defaultState = { filtro: [] as string[] }

  escolher({ nome }: { nome: string }) {
    this.state.filtro = [...this.state.filtro, String(nome).slice(0, 40)]
  }
}
```

O estado de outra versão é descartado, e o componente começa do `defaultState`. Melhor ainda é não precisar disso: acrescente um campo com outro nome e tire o antigo no deploy seguinte.

## Mudanças no banco

As [migrações](/docs/guias/banco#mudar-uma-tabela) rodam quando a versão nova liga. Com um contêiner só, a antiga já parou, e não há conflito. Recriar uma tabela de milhões de linhas pode demorar mais que os 30 segundos do proxy: faça em passos.

## Sem proxy, no Linux

Com `SERVER_REUSE_PORT=true`, a versão nova liga na mesma porta antes de a antiga parar. Funciona, mas tem mais cuidados: por alguns segundos as duas atendem, cada uma com as suas salas. A receita, com o que medimos, está no [guia do repositório](https://github.com/FluxStackCore/FluxStack/blob/main/LLMD/resources/deploy.md#sem-proxy-em-linux-uma-versão-liga-antes-de-a-outra-parar).
