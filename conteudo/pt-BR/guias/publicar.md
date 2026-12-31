---
titulo: Publicar
descricao: Num servidor seu, com systemd ou Docker, atrás do Caddy ou do nginx.
---

O FluxStack precisa de um processo que fique no ar. Serve qualquer VPS, ou uma hospedagem que rode contêiner ou processo contínuo. **Não serve** hospedagem só de arquivos nem função que desliga entre pedidos.

## O que definir

No `.env` de produção:

```env
# Obrigatórios. Um valor para cada:
# bun -e "console.log(crypto.getRandomValues(new Uint8Array(32)).toHex())"
JWT_SECRET=
APP_SESSION_SECRET=

# Mantém o estado guardado no navegador depois de um deploy
LIVE_STATE_SECRET=

# O endereço público. Defina também na hora do build
APP_URL=https://meusite.com

# Só com um proxy seu na frente. Com dois seguidos (Cloudflare e nginx), use 2
TRUST_PROXY=true
```

Sem os dois primeiros o servidor não liga, e diz qual falta.

> [!ATENCAO]
> Atrás de um proxy e sem `TRUST_PROXY`, todos os visitantes parecem ter o mesmo IP e dividem os limites de login. Sem proxy e com ele ligado, qualquer um inventa o próprio IP.

## Gerar

```bash
bun run build
```

A pasta `dist/` tem o app pronto, um `Dockerfile`, um `docker-compose.yml` e uma cópia do `.env`. Ela contém segredos: não a publique em lugar aberto.

## Com systemd

No servidor, com o projeto em `/srv/meusite` e as dependências instaladas:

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

## Com Docker

```bash sozinho
cd dist
docker compose up -d --build
```

O `Dockerfile` gerado roda sem root e já tem verificação de saúde. O `.env` **não** entra na imagem: o Compose o lê da pasta.

**Guarde os dados fora do contêiner.** Com SQLite, os arquivos gerados não bastam: não há volume, e o banco iria embora a cada deploy. Use um `Dockerfile` e um `docker-compose.yml` seus, na raiz do projeto, como no [tutorial](/docs/tutorial/8-publicar#guardar-o-banco-fora-do-conteiner).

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

## Atualizar o site no ar

Gere o build novo e reinicie o processo. As conexões ao vivo caem e voltam sozinhas em segundos. Quem estava com o site aberto recebe a versão nova na próxima navegação.

Um formulário aberto antes do deploy continua funcionando se `RSC_ACTIONS_KEY` for a mesma nos dois builds. Gere-a uma vez, com 32 bytes em base64.

## Conferir

- `https://meusite.com/api/health` responde `"status":"ok"`.
- Abra uma página com tempo real em dois aparelhos.
- `/sitemap.xml` mostra o endereço certo. Se vier `localhost`, faltou `APP_URL`.
- Entre com uma conta, publique de novo e veja se continua logado.

Depois, ligue o [acompanhamento](/docs/guias/monitorar).
