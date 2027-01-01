---
titulo: Pastas do projeto
descricao: O que há em cada pasta do projeto. O framework não está nelas: é um pacote.
---

```text
meu-app/
├── app/
│   ├── client/
│   │   ├── public/          arquivos que abrem na raiz do site
│   │   └── src/
│   │       ├── pages/       uma página por arquivo
│   │       ├── live/        telas de tempo real
│   │       ├── components/  cabeçalho do site e seus componentes
│   │       ├── hooks/       useSessionUser e os seus
│   │       ├── lib/         eden-api, o cliente tipado da API
│   │       ├── framework/   a moldura das páginas ao vivo, e atalhos para o pacote
│   │       └── index.css    Tailwind e o seu CSS
│   ├── server/
│   │   ├── index.ts         liga os plugins e o servidor
│   │   ├── routes/          rotas da API
│   │   ├── live/            Live Components, e salas em live/rooms/
│   │   ├── jobs/            tarefas em segundo plano
│   │   ├── auth/            login e contas
│   │   ├── cache/           cache
│   │   ├── db/              banco, com --db; as tabelas em db/migrations/
│   │   ├── ready.ts         o que /api/ready confere
│   │   └── proxy.ts         regras de pedido, se você criar
│   └── shared/              o que os dois lados usam
├── config/                  configurações, lidas do .env
├── plugins/                 plugins seus
├── tests/                   testes
├── package.json             dependências, com o pacote fluxstack
├── vite.config.ts           opções do build
└── Dockerfile               a imagem de produção
```

## O que é seu

Tudo o que está aí em cima, inclusive o cabeçalho, em `components/SiteHeader.tsx`, e as telas de login.

Em duas pastas, a maior parte dos arquivos tem uma linha só, que aponta para o framework. Eles existem para os seus imports ficarem curtos, e não há o que mudar neles:

- **`app/client/src/framework/`.** As exceções são `LivePage.tsx` e `LiveShell.tsx`, a moldura das páginas com tempo real: são suas, mude à vontade.
- **`config/system/`.** A exceção é `swagger.config.ts`, com os textos de `/swagger`. As configurações do seu projeto vão [em `config/`](/docs/referencia/configuracao#a-sua-configuracao).

## O que é do framework

O pacote `fluxstack`, em `node_modules/fluxstack/`. É TypeScript legível, sem compilar: "ir para a definição", no editor, abre o arquivo certo. Leia para entender, mas não edite: a próxima instalação desfaz a mudança. Precisa de outro comportamento? Veja [para onde levar](/docs/guias/atualizar#se-voce-mudou-o-framework).

## Atalhos de importação

| Atalho | Pasta |
| --- | --- |
| `@server/` | `app/server/` |
| `@client/` | `app/client/` |
| `@shared/` | `app/shared/` |
| `@config` | `config/` |
| `@core/` | `node_modules/fluxstack/` |
| `@/` | A raiz do projeto |

## Fora do Git

Todo `.env`, menos o `.env.example`; `data/` (o banco), `uploads/`, `dist/`, `logs/` e `.fluxstack/`, com o que o framework gera: a lista dos componentes e a dos endereços.
