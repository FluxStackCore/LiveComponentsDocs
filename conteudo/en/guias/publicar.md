---
titulo: Deploy
descricao: Straight from Git, with Docker or with systemd, behind Caddy or nginx.
---

FluxStack needs a process that stays up. Any VPS will do, or a host that runs containers. Hosting for static files only, or functions that shut down between requests, **will not work**.

## What to set

Nothing is required to start. For a real site:

```env
# The public address. Set it at build time too
APP_URL=https://mysite.com

# Only with a proxy of yours in front. With two in a row (Cloudflare and nginx), use 2
TRUST_PROXY=true

# People with the site open lose nothing in a deploy. Generate each one only once:
# openssl rand -base64 32
LIVE_STATE_SECRET=
RSC_ACTIONS_KEY=
```

They are server secrets: never in Git, nor in the image. See what the last two are for in [Deploy without downtime](/docs/guias/trocar-de-versao#as-duas-chaves), and how e-mail is sent in [Complete accounts](/docs/guias/contas#mandar-o-e-mail).

> [!ATENCAO]
> Behind a proxy and without `TRUST_PROXY`, all visitors seem to have the same IP and share the sign-in limits. Without a proxy and with it on, anyone can make up their own IP.

## Straight from Git

A new project has a `Dockerfile` at the root. The platform clones the repository and builds the image; you do not even need Bun installed. Configure there:

| What | Value |
| --- | --- |
| Port | The one in `PORT`, or 3000 |
| Ready for visitors | `/api/ready` |
| Volumes | `/app/data` (SQLite) and `/app/uploads` (uploaded files) |
| Variables | The ones above. `APP_URL` as a build argument too |
| Time to stop | More than 8 seconds |

Commit `bun.lock` to Git: without it, the image may install versions different from yours.

**What we tested:** a VPS with Docker, replacing the container. For Coolify, Railway, Render and Fly.io, the [repository guide](https://github.com/FluxStackCore/FluxStack/blob/main/LLMD/resources/deploy.md#plataformas) (in Portuguese) has what the documentation of each one asks for, **not tested by us**: check when you deploy.

## On a server of yours, with Docker

```bash sozinho
docker build -t my-site --build-arg APP_URL=https://mysite.com .
docker run -d --name my-site -p 127.0.0.1:3000:3000 --restart unless-stopped \
  -v data:/app/data -v uploads:/app/uploads \
  --env-file .env.production.local my-site
```

`.env.production.local` has the variables above. Git and the image already ignore it.

The two volumes keep the database and the uploaded files. **Without them, everything is gone with the container.** The server runs as user 1001: a Docker volume starts out right, but a folder on the machine must let it write.

The build cannot see the volume, and finds an empty database. A page that reads the database needs `export const prerender = false`, or `--build-arg RSC_PRERENDER=false` for all of them.

What the browser receives is fixed at build time. A `VITE_*` of yours needs an `ARG` line in the `Dockerfile`.

### Build elsewhere and send only the result

If your CI already runs `bun run build`, the `dist/` folder is enough. It has another `Dockerfile` and a `docker-compose.yml`, with the volumes and, in a `--db postgres` project, the database:

```bash sozinho
cd dist
docker compose up -d --build
```

`dist/` also takes a copy of your `.env`. It contains secrets: do not publish it anywhere open.

### Just the dist folder, without Docker

Some libraries do not fit in the build. Inside `dist/`, on the server, install them before starting:

```bash sozinho
bun install --production
bun index.js
```

Without the first line the server starts, says in the log what is missing, and `/api/ready` answers 503. Deploying the whole project folder, as below, does not need this.

## With systemd, without Docker

On the server, with the project in `/srv/mysite`, the dependencies installed and the build done:

```ini
# /etc/systemd/system/mysite.service
[Unit]
After=network.target

[Service]
WorkingDirectory=/srv/mysite
ExecStart=/home/app/.bun/bin/bun dist/index.js
Environment=NODE_ENV=production
User=app
Restart=always
TimeoutStopSec=15

[Install]
WantedBy=multi-user.target
```

```bash sozinho
sudo systemctl enable --now mysite
```

The server reads the `.env` in the project folder. When stopping, it finishes the requests in progress, for up to 8 seconds (`SHUTDOWN_TIMEOUT_MS`). `TimeoutStopSec` must be longer.

## The proxy in front

It takes care of HTTPS. Real time needs the proxy **not to hold back** the responses.

**Caddy**, which gets the certificate by itself:

```text
mysite.com {
	reverse_proxy localhost:3000
}
```

**nginx:**

```nginx
server {
  server_name mysite.com;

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

## Security headers

In production, over HTTPS, the site already sends HSTS for 180 days: during that time, the browser refuses the address without HTTPS. If anything there is still served over HTTP only, set `SECURITY_HSTS_MAX_AGE=0` **before** you deploy.

Nobody can show the site in an `<iframe>`. To allow it, use `SECURITY_FRAME_OPTIONS=SAMEORIGIN` or `off`.

The content security policy (CSP), which says where the browser accepts scripts and images from, is off by default, because it depends on what you use. Start by only reporting in the console (`padrao` means "default"):

```env
SECURITY_CSP=padrao
SECURITY_CSP_REPORT_ONLY=true
```

Nothing showed up? Remove the second line, and it starts blocking. To accept an outside service, copy the [ready-made policy](https://github.com/FluxStackCore/FluxStack/blob/main/LLMD/resources/deploy.md#content-security-policy) and add its address.

## Check it

- `https://mysite.com/api/ready` answers `"status":"ready"`.
- Open a real-time page on two devices.
- `/sitemap.xml` shows the right address. If it says `localhost`, `APP_URL` is missing.
- Sign in with an account, deploy again, and see whether you are still signed in.

After that, [deploy without bringing anyone down](/docs/guias/trocar-de-versao) and turn on [monitoring](/docs/guias/monitorar).
