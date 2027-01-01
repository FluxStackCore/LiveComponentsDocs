---
titulo: Limites conhecidos
descricao: O que o FluxStack não faz, ou ainda não foi testado. Leia antes de escolher.
---

Todo framework tem limites. Estes são os nossos na versão 1.27.0.

## Um servidor

**O suportado é um processo.** Os componentes de tempo real, as salas e a fila de tarefas moram na memória dele.

- **Salas não atravessam servidores.** Duas pessoas em réplicas diferentes não se veem.
- **Com [Postgres](/docs/guias/postgres), vários servidores dividem contas, sessões e tarefas.** O tempo real e o cache na memória continuam sendo de cada um.
- **Com o Redis, só fora de um projeto FluxStack completo.** O pacote `@fluxstack/live-redis` já divide salas e componentes `singleton` entre servidores, mas as opções dele só existem quando você [monta o `LiveServer`](/docs/guias/outros-servidores#varios-servidores). É experimental, e ninguém o usa em produção ainda.
- **Um deploy derruba as conexões por alguns segundos.** O navegador volta sozinho, mas o que só estava na memória se perde. Veja [Trocar de versão](/docs/guias/trocar-de-versao).

Um processo aguenta muita coisa, e dá para crescer trocando por uma máquina maior. Se você já sabe que vai precisar de várias, escolha outra ferramenta para o tempo real.

## O que se perde ao reiniciar

| O quê | Sem banco | Com `--db sqlite` ou `--db postgres` |
| --- | --- | --- |
| Contas e sessões | Perde | Fica |
| Tarefas na fila | Perde | Fica |
| Estado de um componente comum | Volta do navegador, se houver `LIVE_STATE_SECRET` | Igual |
| Estado de `singleton` e de sala | Perde | Perde: grave você o que importa |

## Só Bun

O servidor não roda no Node.js. Se for o seu caso, os Live Components [funcionam sozinhos](/docs/guias/outros-servidores) com Express ou Fastify.

## Páginas

- **Só modo RSC ou SPA para o projeto inteiro.** Não dá para misturar por página.
- **As imagens são convertidas no build.** Uma foto enviada por alguém sai como chegou.
- **Não há rotas paralelas nem interceptadas.** Um modal é um componente de tela.
- **Bibliotecas que importam `next/*` não rodam.** Procure a versão delas para React puro.

## Contas

- **Sem dois fatores, chaves de acesso (passkeys) e SSO.** Entrar com Google e GitHub tem um guia, mas não vem ligado.
- **Com o cadastro aberto, dá para descobrir se um e-mail tem conta.** [O motivo e a saída](/docs/guias/contas#fechar-o-cadastro).

## Banco

- **Não há ORM**, nem como desfazer uma migração: o conserto é outro arquivo.
- **O banco se escolhe ao criar o projeto.** Passar de SQLite para Postgres depois é trabalho seu.

## Tempo real

- **`defaultState` precisa ser escrito por extenso.** Ele é copiado para o navegador, e uma constante importada para o build.
- **Mudar por dentro não avisa.** `this.state.lista.push(x)` não chega às telas; `this.state.lista = [...this.state.lista, x]` chega.
- **`emit` numa sala avisa os outros, e não quem chamou.** Use `{ includeSelf: true }` para incluir.

## O framework

- **Mudar o framework custa.** Ele é um pacote, e o que você altera nele com `bun patch` [vale para uma versão só](/docs/guias/atualizar#quando-nada-disso-serve). Plugins, o `.env` e as molduras das páginas cobrem o que costuma ser preciso.
- **Só a versão mais recente recebe correção.** Não há versão de suporte longo.

## Maturidade

O FluxStack é mantido por uma equipe pequena, tem poucos apps em produção e ainda muda entre versões. O que pede atenção em cada uma está no [histórico de mudanças](https://github.com/FluxStackCore/FluxStack/blob/main/CHANGELOG.md). Falha de segurança ou bug: [abra uma issue](https://github.com/FluxStackCore/FluxStack/issues).
