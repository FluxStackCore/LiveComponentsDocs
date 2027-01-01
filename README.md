# Documentação do FluxStack

O site da documentação do [FluxStack](https://github.com/FluxStackCore/FluxStack), feito com o próprio FluxStack: páginas no servidor, em português e inglês, com busca e demonstrações ao vivo.

```bash
bun install
bun run dev        # http://localhost:3000
bun run build      # confere os tipos, o conteúdo e gera as páginas
bun run start      # roda o build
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
- **Mudou a página em português?** Mude a tradução junto: `bun test` exige as mesmas seções, os mesmos blocos de código e os mesmos links. O endereço de cada seção é o da página em português, nos dois idiomas, e por isso um link `/docs/pagina#secao` se copia como está. Já o código é traduzido, com os nomes de arquivo sempre iguais entre as páginas.
- **Demonstração:** a lista está em `app/client/src/docs/Demo.tsx`.
- **Textos dos botões e da página inicial:** `app/client/src/messages/`.

## Código nas páginas

Todo código mostrado é testado. Por isso cada bloco diz de que arquivo é:

| Bloco | Uso |
| --- | --- |
| ` ```tsx app/client/src/pages/ola.tsx ` | Arquivo inteiro. Vale para `ts`, `tsx`, `css`, `json`, `sql`, `yaml` e `dockerfile` |
| ` ```ts app/server/index.ts mudar ` | Só o que muda, com `+` e `-`. Uma linha `...` separa trechos |
| ` ```bash ` | Comando do passo a passo |
| ` ```bash sozinho ` | Comando que o teste não roda |

Este comando cria projetos com o `create-fluxstack` do npm, na versão em que o site está, escreve neles os blocos de cada página, roda os comandos, os testes e o build. O build confere também os tipos e os links:

```bash
bun scripts/testar-tudo.ts /tmp/provas                       # todas as páginas
bun scripts/testar-tudo.ts /tmp/provas guias/banco           # só uma
bun scripts/testar-tudo.ts /tmp/provas --idioma en           # as páginas em inglês
```

Os projetos ficam na pasta, para abrir e olhar. Para escrever os blocos num projeto seu, sem conferir nada:

```bash
bun scripts/testar-exemplos.ts /tmp/plateia tutorial/1-projeto --comandos
```

## Publicar

É um processo só, sem banco, com o `Dockerfile` da raiz:

```bash
docker build -t fluxstack-docs --build-arg APP_URL=https://fluxstack.marcosbrendon.com .
docker run -d --name fluxstack-docs --restart unless-stopped \
  --env-file .env.production.local -p 127.0.0.1:3000:3000 fluxstack-docs
```

`.env.production.local`, que fica fora do Git e da imagem. Gere cada chave uma vez (`openssl rand -base64 32`) e não mude mais: são elas que mantêm as telas abertas entre um deploy e outro.

```env
APP_URL=https://fluxstack.marcosbrendon.com
TRUST_PROXY=true
SECURITY_CSP=padrao
SECURITY_HSTS_MAX_AGE=31536000
LIVE_STATE_SECRET=
RSC_ACTIONS_KEY=
```

`SECURITY_CSP=padrao` só deixa o navegador usar o que vem do próprio site. Se um dia o site usar algo de fora (fonte, estatística, vídeo), ele é recusado até entrar na política.

Não há dado para guardar em volume: os envios da demonstração são apagados em dez minutos. A plataforma pergunta em `/api/ready` se o site pode receber visitas.

No Caddy, com o endereço antigo levando ao novo (o navegador mantém o `#`, e o site leva cada âncora antiga à página certa). As linhas `lb_try` fazem a troca de versão não perder pedidos:

```text
fluxstack.marcosbrendon.com {
	reverse_proxy fluxstack-docs:3000 {
		lb_try_duration 30s
		lb_try_interval 100ms
	}
}

live-docs.marcosbrendon.com {
	redir https://fluxstack.marcosbrendon.com{uri} permanent
}
```

## O que um visitante pode fazer

Não há contas nem login. As demonstrações têm limite de chamadas por segundo e:

- **Cursores** são de todos, mas só aceitam posições: não há texto.
- **Quadro** da página inicial: um para cada visita, e só entra quem recebeu o código.
- **Conversa** começa numa sala só da pessoa, com código sorteado. Entra quem recebe o convite.
- **Envio** aceita só PNG, JPEG e WebP de até 2 MB. `app/server/jobs/limparUploads.ts` apaga em dez minutos e guarda no máximo quarenta.
