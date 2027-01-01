---
titulo: Publicar
descricao: Direto do Git, com Docker ou com systemd, atrás do Caddy ou do nginx.
---

O FluxStack precisa de um processo que fique no ar. Serve qualquer VPS, ou uma hospedagem que rode contêiner. **Não serve** hospedagem só de arquivos nem função que desliga entre pedidos.

## O que definir

Nada é obrigatório para ligar. Para um site de verdade:

```env
# O endereço público. Defina também na hora do build
APP_URL=https://meusite.com

# Só com um proxy seu na frente. Com dois seguidos (Cloudflare e nginx), use 2
TRUST_PROXY=true

# Quem está com o site aberto não perde nada num deploy. Gere cada uma só uma vez:
# openssl rand -base64 32
LIVE_STATE_SECRET=
RSC_ACTIONS_KEY=
```

São segredos do servidor: nunca no Git, nem na imagem. Veja para que servem as duas últimas em [Trocar de versão](/docs/guias/trocar-de-versao#as-duas-chaves), e por onde sai o e-mail em [Contas completas](/docs/guias/contas#mandar-o-e-mail).

> [!ATENCAO]
> Atrás de um proxy e sem `TRUST_PROXY`, todos os visitantes parecem ter o mesmo IP e dividem os limites de login. Sem proxy e com ele ligado, qualquer um inventa o próprio IP.

## Direto do Git

O projeto novo traz um `Dockerfile` na raiz. A plataforma clona o repositório e monta a imagem; você não precisa nem do Bun instalado. Configure nela:

| O quê | Valor |
| --- | --- |
| Porta | A de `PORT`, ou 3000 |
| Pronto para visitas | `/api/ready` |
| Volumes | `/app/data` (SQLite) e `/app/uploads` (arquivos recebidos) |
| Variáveis | As de cima. `APP_URL` também como argumento do build |
| Tempo para parar | Mais de 8 segundos |

Mande o `bun.lock` para o Git: sem ele, a imagem pode instalar versões diferentes das suas.

**O que testamos:** um VPS com Docker, com a troca do contêiner. Para Coolify, Railway, Render e Fly.io, o [guia do repositório](https://github.com/FluxStackCore/FluxStack/blob/main/LLMD/resources/deploy.md#plataformas) traz o que a documentação de cada um pede, **sem teste nosso**: confira ao publicar.

## Num servidor seu, com Docker

```bash sozinho
docker build -t meu-site --build-arg APP_URL=https://meusite.com .
docker run -d --name meu-site -p 127.0.0.1:3000:3000 --restart unless-stopped \
  -v dados:/app/data -v envios:/app/uploads \
  --env-file .env.production.local meu-site
```

O `.env.production.local` tem as variáveis de cima. O Git e a imagem já o ignoram.

Os dois volumes guardam o banco e os arquivos recebidos. **Sem eles, tudo some com o contêiner.** O servidor roda como o usuário 1001: um volume do Docker já nasce certo, mas uma pasta da máquina precisa aceitar a gravação dele.

O build não enxerga o volume, e encontra um banco vazio. Página que lê o banco pede `export const prerender = false`, ou `--build-arg RSC_PRERENDER=false` para todas.

O que o navegador recebe é gravado no build. Um `VITE_*` seu precisa de uma linha `ARG` no `Dockerfile`.

### Montar fora e enviar só o resultado

Se o seu CI já roda `bun run build`, a pasta `dist/` basta. Ela tem outro `Dockerfile` e um `docker-compose.yml`, com os volumes e, num projeto `--db postgres`, o banco:

```bash sozinho
cd dist
docker compose up -d --build
```

`dist/` leva também uma cópia do seu `.env`. Contém segredos: não a publique em lugar aberto.

### Só a pasta dist, sem Docker

Algumas bibliotecas não cabem no build. Dentro de `dist/`, no servidor, instale-as antes de ligar:

```bash sozinho
bun install --production
bun index.js
```

Sem a primeira linha o servidor liga, diz no log o que falta, e `/api/ready` responde 503. Publicar a pasta do projeto inteira, como abaixo, não pede isso.

## Com systemd, sem Docker

No servidor, com o projeto em `/srv/meusite`, as dependências instaladas e o build feito:

```ini
# /etc/systemd/system/meusite.service
[Unit]
After=network.target

[Service]
WorkingDirectory=/srv/meusite
ExecStart=/home/app/.bun/bin/bun dist/index.js
Environment=NODE_ENV=production
User=app
Restart=always
TimeoutStopSec=15

[Install]
WantedBy=multi-user.target
```

```bash sozinho
sudo systemctl enable --now meusite
```

O servidor lê o `.env` da pasta do projeto. Ao parar, ele termina os pedidos em andamento, por até 8 segundos (`SHUTDOWN_TIMEOUT_MS`). `TimeoutStopSec` tem de ser maior.

## O proxy na frente

Ele cuida do HTTPS. O tempo real precisa que o proxy **não segure** as respostas.

**Caddy**, que tira o certificado sozinho:

```text
meusite.com {
	reverse_proxy localhost:3000
}
```

**nginx:**

```nginx
server {
  server_name meusite.com;

  location / {
    proxy_pass http://127.0.0.1:3000;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";
    proxy_buffering off;
    proxy_read_timeout 1h;
  }
}
```

## Cabeçalhos de segurança

Em produção, com HTTPS, o site já manda HSTS por 180 dias: nesse prazo, o navegador recusa o endereço sem HTTPS. Se algo nele ainda é servido só por HTTP, defina `SECURITY_HSTS_MAX_AGE=0` **antes** de publicar.

Ninguém pode mostrar o site num `<iframe>`. Para permitir, `SECURITY_FRAME_OPTIONS=SAMEORIGIN` ou `off`.

A política de conteúdo (CSP), que diz de onde o navegador aceita script e imagem, vem desligada, porque depende do que você usa. Comece só avisando no console:

```env
SECURITY_CSP=padrao
SECURITY_CSP_REPORT_ONLY=true
```

Nada apareceu? Tire a segunda linha, e ela passa a bloquear. Para aceitar um serviço de fora, copie a [política pronta](https://github.com/FluxStackCore/FluxStack/blob/main/LLMD/resources/deploy.md#content-security-policy) e acrescente o endereço dele.

## Conferir

- `https://meusite.com/api/ready` responde `"status":"ready"`.
- Abra uma página com tempo real em dois aparelhos.
- `/sitemap.xml` mostra o endereço certo. Se vier `localhost`, faltou `APP_URL`.
- Entre com uma conta, publique de novo e veja se continua logado.

Depois, [troque de versão sem derrubar ninguém](/docs/guias/trocar-de-versao) e ligue o [acompanhamento](/docs/guias/monitorar).
