---
titulo: Live Components no servidor
descricao: Tudo o que a classe pode declarar, os momentos em que é chamada, e a sala.
---

Guias com exemplos: [Tempo real](/docs/guias/tempo-real) e [Salas](/docs/guias/salas).

Um arquivo em `app/server/live/` com uma classe que estende `LiveComponent`, de `@core/types/types` ou `@fluxstack/live`.

## Campos estáticos

| Campo | O que é |
| --- | --- |
| `componentName` | Obrigatório. O nome da classe |
| `defaultState` | Obrigatório. Escrito por extenso: é copiado para o navegador |
| `publicActions` | O que o navegador pode chamar. Use `as const` |
| `updatableFields` | Campos que o navegador pode gravar, com `$field` e `$set`. **Sem ela, nenhum**. `'*'` libera todos |
| `mountFields` | Campos aceitos só ao montar, em `initialState` |
| `singleton` | `true`: uma instância só, para todos |
| `stateVersion` | Aumente quando um campo muda de tipo: [o estado antigo é descartado](/docs/guias/trocar-de-versao#quando-o-estado-muda-de-formato) |
| `auth` | Quem pode abrir: `{ required, roles, permissions, authorize }` |
| `actionAuth` | O mesmo, por ação |
| `actionSchemas` | Confere o que cada ação recebe. Aceita schemas do Zod |
| `actionRateLimit` | `{ maxCalls, windowMs, perAction }` |
| `upload` | `true`, ou `{ maxSize, types }` |
| `persistent` | Dados que sobrevivem ao recarregar durante o desenvolvimento |

Em `roles` basta ter um; em `permissions`, é preciso ter todas.

## Dentro da classe

| Membro | O que é |
| --- | --- |
| `this.state` | O estado. Atribuir avisa as telas |
| `this.setState({ ... })` | Vários campos num aviso só. Aceita função |
| `this.$private` | Dados que não saem do servidor |
| `this.$auth` | `authenticated`, `session`, `hasRole()`, `hasPermission()` |
| `this.$room(Sala, id)` | Uma sala |
| `this.id` | Id desta instância |

Numa lista cujos itens têm `id`, [só a diferença viaja](/docs/guias/tempo-real#listas).

Só a atribuição avisa. `this.state.lista.push(x)` não chega às telas, a menos que você declare `static $options = { recursiveProxy: true }`.

## Ações

Um método listado em `publicActions` recebe até dois parâmetros:

1. O que o navegador mandou. O tipo é só uma promessa: **confira o valor**.
2. `{ connectionId, auth }` de quem chamou. É o que vale num `singleton`.

O que ele devolve chega a quem chamou. Para um erro esperado, lance `new LiveError('CODIGO', 'texto')`.

## Momentos

| Método | Quando |
| --- | --- |
| `onConnect()` | A instância foi criada |
| `onMount()` | Pronto para usar. Pode ser `async` |
| `onRehydrate(anterior)` | O estado voltou do navegador, depois de uma queda ou de recarregar |
| `onStateChange(mudancas)` | O estado mudou |
| `onAction(nome, dados)` | Antes de uma ação. `false` cancela |
| `onAuthChange()` | Alguém entrou ou saiu com a tela aberta. `this.$auth` já é o novo |
| `onClientJoin(id, quantos)`, `onClientLeave` | Num `singleton`, alguém chegou ou saiu |
| `onDisconnect()` | A conexão caiu |
| `onDestroy()` | Antes de sumir. Desligue relógios aqui |

Declare-os como `protected`. O navegador não consegue chamá-los.

Um `singleton` é destruído quando a última pessoa sai.

## Sala

Um arquivo em `app/server/live/rooms/` com uma classe que estende `LiveRoom<Estado, Meta, Eventos, Pessoa>`.

| Na classe | O que é |
| --- | --- |
| `static roomName` | Nome único do tipo de sala |
| `static defaultState`, `defaultMeta` | O começo de cada sala |
| `static $options` | `{ maxMembers, clientEvents }` |
| `static presence` | `true`, ou `{ graceMs }`: guarda [quem está na sala](/docs/guias/salas#quem-esta-na-sala) |
| `this.state`, `this.setState()` | O estado, visto por todos os membros |
| `this.meta` | Dados que não saem do servidor |
| `this.emit(evento, dado)` | Avisa todos os membros |
| `this.memberCount` | Quantos estão nela |
| `onJoin({ payload, session })` | Alguém quer entrar. `false` recusa |
| `onLeave({ reason })` | Alguém saiu |
| `onCreate()`, `onDestroy()` | A sala começou, ou vai sumir |

No componente, `this.$room(Sala, id)` devolve:

| Membro | O que faz |
| --- | --- |
| `await join(dado?)` | Entra. Devolve `{ rejected, reason }` |
| `await leave()` | Sai |
| `on(evento, fn)` | Escuta. Devolve uma função que para |
| `emit(evento, dado, { includeSelf? })` | Avisa os outros membros |
| `state`, `memberCount` | O estado e quantos estão nela |
| `presence.set({ ... })` | O que esta pessoa mostra às outras. Junta com o que já havia; `null` tira um campo |
| `presence.list` | Quem está na sala |
| Seus métodos | `sala.dizer(...)`, com tipos |

## De fora do componente

`getLiveServer()`, de `@core/server/live`, alcança o servidor de tempo real em qualquer parte do código. Outro sistema pode avisar uma sala pela API, em `/api/rooms/*`, com o `LIVE_API_TOKEN`.
