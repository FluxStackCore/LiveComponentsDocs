---
titulo: Limites conhecidos
descricao: O que o FluxStack não faz, ou ainda não foi testado. Leia antes de escolher.
---

Todo framework tem limites. Estes são os nossos na versão 1.25.0.

## Um servidor

**O suportado é um processo.** Os componentes de tempo real, as salas e a fila de tarefas moram na memória dele.

- **Salas não atravessam servidores.** Duas pessoas em réplicas diferentes não se veem.
- **O pacote do Redis (`@fluxstack/live-redis`) é experimental.** Ele divide componentes `singleton`, mas não salas, e não foi testado em produção. Não conte com ele.
- **Um deploy derruba as conexões por alguns segundos.** O navegador volta sozinho, mas o que só estava na memória se perde.

Um processo aguenta muita coisa, e dá para crescer trocando por uma máquina maior. Se você já sabe que vai precisar de várias, escolha outra ferramenta para o tempo real.

## O que se perde ao reiniciar

| O quê | Sem banco | Com `--db sqlite` |
| --- | --- | --- |
| Contas e sessões | Perde | Fica |
| Tarefas na fila | Perde | Fica |
| Estado de um componente comum | Volta do navegador, se houver `LIVE_STATE_SECRET` | Igual |
| Estado de `singleton` e de sala | Perde | Perde: grave você o que importa |

## Só Bun

O servidor não roda no Node.js. Se for o seu caso, os Live Components [funcionam sozinhos](/docs/guias/outros-servidores) com Express ou Fastify.

## Páginas

- **O cabeçalho do site fica dentro de `framework/`.** Para trocar a barra de navegação, você edita `app/client/src/framework/RscNav.tsx`. Funciona, mas esse arquivo também muda nas atualizações.
- **Só modo RSC ou SPA para o projeto inteiro.** Não dá para misturar por página.
- **As imagens são convertidas no build.** Uma foto enviada por alguém sai como chegou.

## Tempo real

- **`defaultState` precisa ser escrito por extenso.** Ele é copiado para o navegador, e uma constante importada para o build.
- **Mudar por dentro não avisa.** `this.state.lista.push(x)` não chega às telas; `this.state.lista = [...this.state.lista, x]` chega.
- **`emit` numa sala avisa os outros, e não quem chamou.** Use `{ includeSelf: true }` para incluir.

## Maturidade

O FluxStack é mantido por uma equipe pequena, tem poucos apps em produção e ainda muda entre versões. O que pede atenção em cada uma está no [histórico de mudanças](https://github.com/FluxStackCore/FluxStack/blob/main/CHANGELOG.md). Falha de segurança ou bug: [abra uma issue](https://github.com/FluxStackCore/FluxStack/issues).
