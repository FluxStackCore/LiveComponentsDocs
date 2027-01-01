---
titulo: 8. Deploy
descricao: Audience on a server of yours, with HTTPS, the data kept and no downtime on each version.
---

Audience is a single process, with one database file. A small server (VPS) is enough. This chapter uses Docker and Caddy, which takes care of HTTPS by itself.

> [!NOTA]
> Prefer a platform that builds straight from Git, or no Docker at all? Both paths are in [Deploy](/docs/guias/publicar).

## The image is already there

The project was born with a `Dockerfile` in the root. It installs, builds and keeps only what is needed. What is missing is what goes around it: the proxy, with HTTPS, and where to keep the data.

The container is disposable; the database is not. Each `volumes` line below is a folder that survives the replacement:

```yaml docker-compose.yml
services:
  app:
    build:
      context: .
      args:
        APP_URL: https://audience.example.com
        RSC_PRERENDER: "false"
    env_file: .env.production.local
    restart: unless-stopped
    stop_grace_period: 15s
    volumes:
      - data:/app/data
      - uploads:/app/uploads
  caddy:
    image: caddy:2
    restart: unless-stopped
    ports: ["80:80", "443:443"]
    volumes:
      - ./Caddyfile:/etc/caddy/Caddyfile
      - certificates:/data

volumes:
  data:
  uploads:
  certificates:
```

`RSC_PRERENDER: "false"` because the home page reads the database, and there is none during the build. The server renders it on the first visit.

And the `Caddyfile`, next to it:

```text
audience.example.com {
	reverse_proxy app:3000 {
		lb_try_duration 30s
		lb_try_interval 100ms
	}
}
```

The two `lb_try` lines make Caddy wait for the app to come back, instead of showing an error, when you switch versions.

## The secrets

In a file called `.env.production.local`, next to the other two. It stays only on the server: Git and the image already ignore it:

```env
APP_URL=https://audience.example.com
TRUST_PROXY=true
LIVE_STATE_SECRET=
RSC_ACTIONS_KEY=
```

Generate the last two once, each with its own value, and do not change them again:

```bash sozinho
openssl rand -base64 32
```

- `APP_URL` completes the links for search engines, social networks and e-mails.
- `TRUST_PROXY=true` makes the server read each visitor's IP, and not Caddy's. Use it only when there really is a proxy of yours in front.
- The other two are so that people with the site open [lose nothing](/docs/guias/trocar-de-versao#as-duas-chaves) in a deploy.

## Going live

Copy the project to the server, point the domain to it and start it:

```bash sozinho
docker compose up -d --build
```

To deploy a change, it is the same command.

## Check it

- `https://audience.example.com/api/ready` answers `"status":"ready"`.
- Create an account, run `docker compose up -d --build` again and see that it is still there.
- Leave an event open during the switch: the screen comes back by itself.

## What next?

You have built pages, a form, a database, login, real time, permissions, tests and the deploy. From here, the most requested paths:

- [Turn on "forgot password"](/docs/guias/contas#mandar-o-e-mail)
- [Send e-mail and schedule jobs](/docs/guias/segundo-plano)
- [Receive files](/docs/guias/arquivos)
- [Monitor the live site](/docs/guias/monitorar)
- [Know the limits before you grow](/docs/limites)
