---
titulo: 8. Publicar
descricao: O Plateia num servidor seu, com HTTPS e os dados guardados.
---

O Plateia é um processo só, com um arquivo de banco. Um servidor pequeno (VPS) basta. Este capítulo usa Docker e o Caddy, que cuida do HTTPS sozinho.

> [!NOTA]
> Prefere sem Docker? O guia [Publicar](/docs/guias/publicar) mostra com systemd, e também com nginx.

## O que o build deixou em dist

```bash
bun run build
```

Além do app, a pasta `dist/` tem um `Dockerfile`, um `docker-compose.yml` e uma cópia do seu `.env`.

> [!ATENCAO]
> `dist/.env` tem os seus segredos. A pasta `dist/` não vai para o Git; não a mande para outro lugar que não seja o servidor.

## Ajustar para o endereço público

Em produção, mude estas linhas do `.env` antes do build:

```env
APP_URL=https://plateia.exemplo.com
TRUST_PROXY=true
```

`APP_URL` completa os links para buscadores e redes sociais. `TRUST_PROXY=true` faz o servidor ler o IP de cada visitante, e não o do Caddy. Só use quando houver mesmo um proxy seu na frente.

## Guardar o banco fora do contêiner

O contêiner é descartável; o banco, não. Ele precisa de um volume, e a pasta `data` tem de pertencer ao usuário que roda o servidor. O `Dockerfile` gerado não cuida disso, então faça o seu, na raiz do projeto:

```dockerfile Dockerfile
FROM oven/bun:1.4-alpine
WORKDIR /app
COPY package.json ./
RUN bun install --production && mkdir data uploads && chown bun:bun data uploads
COPY . .
USER bun
ENV NODE_ENV=production
CMD ["bun", "index.js"]
```

E um `docker-compose.yml`, ao lado dele, que o build não apaga:

```yaml docker-compose.yml
services:
  app:
    build:
      context: ./dist
      dockerfile: ../Dockerfile
    env_file: ./dist/.env
    restart: unless-stopped
    stop_grace_period: 15s
    volumes:
      - dados:/app/data
  caddy:
    image: caddy:2
    restart: unless-stopped
    ports: ["80:80", "443:443"]
    command: caddy reverse-proxy --from plateia.exemplo.com --to app:3000
    volumes:
      - caddy:/data

volumes:
  dados:
  caddy:
```

Copie o projeto para o servidor, aponte o domínio para ele e ligue:

```bash sozinho
docker compose up -d --build
```

## Confira

- `https://plateia.exemplo.com/api/health` responde `"status":"ok"`.
- Crie uma conta, rode `docker compose up -d --build` de novo e veja que ela continua lá.

## E agora?

Você fez páginas, formulário, banco, login, tempo real, permissões, testes e a publicação. Daqui, os caminhos mais pedidos:

- [Mandar e-mail e agendar tarefas](/docs/guias/segundo-plano)
- [Receber arquivos](/docs/guias/arquivos)
- [Acompanhar o site no ar](/docs/guias/monitorar)
- [Saber os limites antes de crescer](/docs/limites)
