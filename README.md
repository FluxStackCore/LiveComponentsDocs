# Documentação do FluxStack

O site da documentação do [FluxStack](https://github.com/FluxStackCore/FluxStack), feito com o próprio FluxStack: páginas no servidor, em português e inglês, com busca e demonstrações ao vivo.

```bash
bun install
bun run dev        # http://localhost:3000
bun run build      # confere os tipos, o conteúdo e gera as páginas
bun run start      # roda o build (precisa dos segredos no .env)
bun test           # confere o conteúdo
```

## Mudar um texto

Cada página é um arquivo em `conteudo/pt-BR/`. A tradução tem o mesmo nome em `conteudo/en/`; enquanto não existe, a página em inglês mostra o texto em português, com um aviso.

```markdown
---
titulo: Salas
descricao: Uma frase, usada nos buscadores e no topo da página.
---

## Um título

Texto em Markdown, com [link para outra página](/docs/guias/api).

> [!NOTA]
> Também existe `[!ATENCAO]`.

[demo:cursores]
```

- **Página nova:** crie o arquivo e ponha o nome em `conteudo/menu.ts`, que também define a ordem.
- **Título de seção mudou?** O endereço dela (`#assim`) muda junto. `bun test` acusa os links que quebraram.
- **Demonstração:** a lista está em `app/client/src/docs/Demo.tsx`.
- **Textos dos botões e da página inicial:** `app/client/src/messages/`.

## Código nas páginas

Todo código mostrado é testado. Por isso cada bloco diz de que arquivo é:

| Bloco | Uso |
| --- | --- |
| ` ```tsx app/client/src/pages/ola.tsx ` | Arquivo inteiro |
| ` ```ts app/server/index.ts mudar ` | Só o que muda, com `+` e `-`. Uma linha `...` separa trechos |
| ` ```bash ` | Comando do passo a passo |
| ` ```bash sozinho ` | Comando que o teste não roda |

Este programa escreve os blocos de uma página num projeto de verdade, na ordem. Depois é rodar os tipos, os testes e abrir:

```bash
bunx create-fluxstack /tmp/plateia --db sqlite
bun scripts/testar-exemplos.ts /tmp/plateia tutorial/1-projeto --comandos
```

## Publicar

É um processo só, sem banco. O build deixa em `dist/` tudo o que a imagem precisa, com `Dockerfile` e `docker-compose.yml`.

`.env` de produção, **antes** do build:

```env
JWT_SECRET=            # bun -e "console.log(crypto.getRandomValues(new Uint8Array(32)).toHex())"
APP_SESSION_SECRET=    # outro
LIVE_STATE_SECRET=     # outro
APP_URL=https://fluxstack.marcosbrendon.com
TRUST_PROXY=true
```

```bash
bun run build
docker build -t fluxstack-docs dist
docker run -d --name fluxstack-docs --restart unless-stopped --env-file dist/.env -p 127.0.0.1:3000:3000 fluxstack-docs
```

`dist/.env` não entra na imagem. No Caddy, com o endereço antigo levando ao novo (o navegador mantém o `#`, e o site leva cada âncora antiga à página certa):

```text
fluxstack.marcosbrendon.com {
	reverse_proxy fluxstack-docs:3000
}

live-docs.marcosbrendon.com {
	redir https://fluxstack.marcosbrendon.com{uri} permanent
}
```

## O que um visitante pode fazer

Não há contas nem login. As demonstrações têm limite de chamadas por segundo e:

- **Roda e cursores** são de todos, mas só aceitam quadrados e posições: não há texto.
- **Conversa** começa numa sala só da pessoa, com código sorteado. Entra quem recebe o convite.
- **Envio** aceita só PNG, JPEG e WebP de até 2 MB. `app/server/jobs/limparUploads.ts` apaga em dez minutos e guarda no máximo quarenta.
