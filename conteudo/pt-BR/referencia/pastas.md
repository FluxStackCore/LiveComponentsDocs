---
titulo: Pastas do projeto
descricao: O que há em cada pasta, o que é seu e o que é do framework.
---

```text
meu-app/
├── app/
│   ├── client/
│   │   ├── public/          arquivos que abrem na raiz do site
│   │   └── src/
│   │       ├── pages/       uma página por arquivo
│   │       ├── live/        telas de tempo real
│   │       ├── components/  seus componentes
│   │       ├── hooks/       useSessionUser e os seus
│   │       ├── lib/         eden-api, o cliente tipado da API
│   │       ├── framework/   links, imagens, navegação, cabeçalho
│   │       └── index.css    Tailwind e o seu CSS
│   ├── server/
│   │   ├── index.ts         liga os plugins e o servidor
│   │   ├── routes/          rotas da API
│   │   ├── live/            Live Components, e salas em live/rooms/
│   │   ├── jobs/            tarefas em segundo plano
│   │   ├── auth/            login e contas
│   │   ├── cache/           cache
│   │   └── db/              banco, com --db sqlite
│   └── shared/              o que os dois lados usam
├── config/                  configurações, lidas do .env
├── core/                    o framework
├── plugins/                 plugins seus
└── tests/                   testes
```

## O que é seu

Tudo em `app/`, `config/`, `plugins/` e `tests/`. A pasta `app/client/src/framework/` também pode ser editada, por exemplo para trocar o cabeçalho. Só saiba que ela muda nas atualizações, e as suas mudanças entram num merge.

## O que é do framework

`core/`. Leia para entender, mas não edite: uma mudança ali complica cada atualização.

## Atalhos de importação

| Atalho | Pasta |
| --- | --- |
| `@server/` | `app/server/` |
| `@client/` | `app/client/` |
| `@shared/` | `app/shared/` |
| `@config` | `config/` |
| `@core/` | `core/` |
| `@/` | A raiz do projeto |

## Fora do Git

`.env`, `data/` (o banco), `uploads/`, `dist/`, `logs/` e o que o framework gera ao ligar.
