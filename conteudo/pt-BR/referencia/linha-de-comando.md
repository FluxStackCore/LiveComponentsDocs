---
titulo: Linha de comando
descricao: Os comandos do dia a dia, os geradores e suas opções.
---

## No projeto

| Comando | O que faz |
| --- | --- |
| `bun run dev` | Tudo em `http://localhost:3000`, recarregando ao salvar |
| `bun run dev:backend` | Só o servidor |
| `bun run dev:frontend` | Só o Vite, na porta 5173 |
| `bun run build` | Build de produção, em `dist/` |
| `bun run start` | Liga o build |
| `bun test` | Testes |
| `bunx tsc --noEmit` | Confere os tipos |
| `bun run lint` | Procura problemas no código |
| `bun run format` | Arruma a formatação |
| `bun run cli help` | Lista os outros comandos |

`bun run dev --port 4000` muda a porta. Depois de qualquer comando da CLI, `--help` mostra as opções.

## Criar um projeto

```bash sozinho
bunx create-fluxstack meu-app
```

| Opção | O que faz |
| --- | --- |
| `--mode ssr` ou `--mode spa` | Páginas no servidor (padrão) ou SPA. Sem ela, o terminal pergunta |
| `--db sqlite` | Guarda contas, sessões e tarefas [num arquivo](/docs/guias/banco) |
| `--db postgres` | Guarda no [Postgres](/docs/guias/postgres) de `DATABASE_URL` |
| `--empty` | Sem os exemplos: a página inicial, a API de login e as rotas de saúde |
| `--no-install` | Não instala as dependências |
| `--no-git` | Não cria o repositório |

As opções se combinam: `--empty --db sqlite`. Use `.` como nome para criar na pasta atual.

## Gerar código

```bash
bun run make:live Placar --type=counter
bun run cli generate route pedido
bun run cli generate component Cartao
bun run cli generate component SobreNos --template page
bun run cli generate controller pagamento --dry-run
```

| Comando | O que cria |
| --- | --- |
| `make:live Nome` | Live Component: a classe e a tela. `--type` é `basic`, `counter`, `form` ou `chat`. O nome antigo, `make:component`, saiu na 1.27 |
| `cli generate route nome` | Uma rota em `app/server/routes/`. Falta registrar com `.use()` |
| `cli generate component Nome` | Um componente React comum. Com `--template page`, uma página |
| `cli generate controller nome` | As regras, em quatro arquivos: controller, serviço, repositório e schema |
| `cli generate service nome` | O mesmo, sem o controller: serviço, repositório e schema |
| `cli make:plugin nome` | Um plugin em `plugins/` |

`--force` escreve por cima, em todos. `--dry-run` mostra os arquivos sem gravar, e só existe no `cli generate`.

## Contas e banco

| Comando | O que faz |
| --- | --- |
| `bun run cli make:admin email` | Cria o [primeiro administrador](/docs/guias/contas#o-primeiro-administrador), ou dá o papel a uma conta |
| `bun run db:up` | Liga o Postgres do desenvolvimento, num projeto `--db postgres` |

As migrações não têm comando: rodam quando o servidor liga.

## Plugins

| Comando | O que faz |
| --- | --- |
| `bun run cli plugin:add nome` | Confere, instala e libera um plugin do npm |
| `bun run cli plugin:list` | Lista os plugins |
| `bun run cli plugin:remove nome` | Tira da lista e desinstala |

## Atualizar

| Comando | O que faz |
| --- | --- |
| `bun update fluxstack` | Traz uma correção, como a 1.27.1. Não mexe nos seus arquivos |
| `bun run cli upgrade --dry-run` | Mostra o que uma versão nova, como a 1.28, mudaria |
| `bun run cli upgrade` | Passa para ela, num branch novo |
| `bun run cli upgrade --continue` | Segue depois de resolver conflitos |

Num projeto da 1.24 ou de antes, use `bunx create-fluxstack@latest upgrade`. Veja [Atualizar o FluxStack](/docs/guias/atualizar).
