---
titulo: Live Components no navegador
descricao: As opções de Live.use e tudo o que ele devolve.
---

`Live.use(Classe, opcoes)`, de `@/core/client`, num arquivo `'use client'` dentro de `<LivePage>`.

## Opções

| Opção | Padrão | O que é |
| --- | --- | --- |
| `initialState` | | Valores ao montar. O servidor só aceita os de `updatableFields` e `mountFields` |
| `room` | | Separa componentes da mesma classe |
| `persistState` | `true` | Guarda o estado no navegador, para voltar depois de recarregar |
| `persistKey` | | Nome do que é guardado, se o estado inicial muda a cada visita |
| `autoMount` | `true` | `false`: só monta com `$mount()` |
| `onMount`, `onDisconnect`, `onError` | | Funções chamadas nesses momentos |

## O que volta

| Membro | O que é |
| --- | --- |
| `$state` | O estado, com os tipos da classe |
| `suaAcao(dado)` | Cada item de `publicActions` vira uma função que devolve uma Promise |
| `$ready` | O componente existe no servidor: pode chamar ações. **Use este nos botões**. Uma recusa não o desliga |
| `$connected` | A linha está aberta, mas o componente pode ainda não existir |
| `$status` | `connecting`, `disconnected`, `reconnecting`, `loading`, `mounting`, `synced` ou `error` |
| `$loading` | Há uma ação em andamento |
| `$error`, `$errorCode` | A última falha, em texto e em código |
| `$authenticated`, `$auth.session` | Quem entrou |
| `$field(nome, opcoes)` | Prende um campo de formulário |
| `$set(nome, valor)` | Grava um campo, se ele está em `updatableFields` |
| `$room<Sala>('sala:id').presence` | Quem está na sala: `[{ id, me, tabs, ... }]` |
| `$sync()` | Manda agora o que os campos têm pendente |
| `$mount()`, `$unmount()` | Monta e desmonta à mão |

## $field

`{ syncOn: 'change' | 'blur' | 'manual', debounce, transform }`

Devolve `value`, `onChange`, `onBlur` e `name`, para espalhar no `<input>`. O campo precisa estar em `updatableFields`, e mais nada.

O que está pendente é enviado antes de qualquer ação. Se a conexão cair, é reenviado na volta.

## Erros

Uma ação que falha rejeita a Promise com um `LiveError`. Decida pelo código, com `isLiveError(erro, 'CODIGO')`, de `@fluxstack/live-react`.

| Código | Motivo |
| --- | --- |
| `NOT_CONNECTED`, `NOT_MOUNTED` | Chamou antes de `$ready` |
| `AUTH_DENIED` | `static auth` ou `actionAuth` recusou |
| `ACTION_FAILED` | O método lançou um `Error` comum |
| `PROPERTY_REJECTED` | O campo não está em `updatableFields` |

O Live escreve os textos dele em inglês. `liveErrorOf(erro)`, de `lib/live-errors`, dá a frase em português, e mantém a dos seus `LiveError`.

## Conexão

`VITE_LIVE_TRANSPORT` escolhe o caminho, e vale na hora do build:

| Valor | Ordem |
| --- | --- |
| `sse` | SSE, depois HTTP. É o padrão |
| `websocket` ou `auto` | WebSocket, depois SSE, depois HTTP. O de menor atraso |
| `http` | Só HTTP |

Ela volta sozinha depois de uma queda, sem limite de tentativas.

Sem HTTP/2 no proxy, o navegador aceita só 6 conexões por site. Por isso, só 4 abas ficam em SSE, e as outras usam WebSocket.

## Sem o HTML do servidor

Se a tela usa `window` já ao montar, `<LivePage ssr={false}>` a deixa só para o navegador.
