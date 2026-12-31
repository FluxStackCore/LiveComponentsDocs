---
titulo: Atualizar o FluxStack
descricao: Um comando que junta a versão nova com as suas mudanças, num branch separado.
---

O framework fica copiado no seu projeto, então atualizar é um merge. Um comando faz isso, a partir da versão 1.20.

Com tudo commitado:

```bash sozinho
bunx create-fluxstack@latest upgrade --dry-run
bunx create-fluxstack@latest upgrade
```

O primeiro só mostra o que mudaria. O segundo atualiza **num branch novo**, instala, confere os tipos, roda os testes e o build, e diz como aceitar ou desistir.

## O que ele preserva

- Seus arquivos, suas mudanças, suas dependências e o `bun.lock`.
- Os exemplos que você apagou continuam apagados.
- O `.env` não é tocado. O comando lista as variáveis novas.

## O que você decide

Quando os dois lados mudaram as mesmas linhas, ele para e lista os arquivos. Resolva como num merge comum, faça `git add` e rode o `--continue` que ele mostra.

Leia também a lista do que pede atenção entre as duas versões. Ela vem do [histórico de mudanças](https://github.com/FluxStackCore/FluxStack/blob/main/CHANGELOG.md).

## Se ele não acertar a versão

Ele lê a versão em `core/utils/version.ts`. Em projetos antigos esse arquivo pode trazer a versão **do seu app**, e o comando recusa. Diga de qual partiu:

```bash sozinho
bunx create-fluxstack@latest upgrade --from 1.20.1 --dry-run
```

Não sabe qual foi? Tente as próximas da data de criação do projeto e fique com a que der menos conflitos.

## De SPA para páginas no servidor

O comando mantém o modo do projeto. Para mudar de SPA para RSC depois de atualizar, ponha `RSC_ENABLED=true` no `.env`, crie as páginas em `app/client/src/pages/` e apague `App.tsx`, `main.tsx` e `index.html`. Foi o que fizemos com este site.

## Falhas de segurança

Uma vez por dia, `bun run dev` e `bun run build` perguntam ao npm se há falha conhecida nas dependências, e dizem o que atualizar. Saem da sua máquina só nome e versão dos pacotes públicos. `SECURITY_CHECK=false` desliga.
