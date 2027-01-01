---
titulo: Monitoring
descricao: An id on every request, metrics, what is slow, and where errors go.
---

## Find out what happened to someone

Every response carries an `X-Request-Id`, such as `3f9a1c20b7de`. The same id is on every log line of that request and in the body of a 500 error. Whoever complains sends you the id, and one search finds the rest.

`LOG_FORMAT=json` writes one record per line, for a log collector. The log has the path and the IP, and never the query string, the cookies or the body.

For your own lines, use `logger`, from `@core/utils/logger`, instead of `console.log`.

## Send errors to a service

Every unexpected error goes through `onError`:

```ts app/server/index.ts mudar
+import { onError } from '@core/server/monitoring'
 import { FluxStackFramework, staticFilesPlugin } from '@core/server'
...
 import '@server/jobs'
 
+onError((error, { source, name, requestId }) => {
+  // call Sentry or another service here
+  console.error('Alert:', source, name, requestId, error instanceof Error ? error.message : error)
+})
+
```

`source` says where it came from: `route`, `page`, `action`, `live`, `after`, `job` or `process`. Invalid input, 404s and `LiveError` do not count as errors.

## Metrics

`GET /api/metrics` is in the Prometheus format: requests and timings per route, page and action, jobs, errors, connections and memory. In production it answers 403 until you set `MONITORING_TOKEN`:

```yaml
# prometheus.yml
scrape_configs:
  - job_name: my-app
    metrics_path: /api/metrics
    authorization: { credentials: THE_SAME_MONITORING_TOKEN }
    static_configs: [{ targets: ["my-app:3000"] }]
```

The numbers live in memory and start over with the server. Prometheus knows how to deal with that.

## What is slow

Any route, page or action that takes more than one second goes to the log, at most once a minute each. `SLOW_REQUEST_MS` changes the limit.

## Health

These are two different questions:

| Route | Answers | Who uses it |
| --- | --- | --- |
| `/api/health` | The process is alive. Includes the version and the uptime | Your monitor |
| `/api/ready` | It can serve requests: 503 if a check fails, if a package is missing, or if it is shutting down | The platform, before sending visitors |

With a database, its check is already on. To add another, in `app/server/index.ts`:

```ts app/server/index.ts mudar
 ready.check('banco', () => db().query('SELECT 1').get())
+ready.check('inventory', async () => {
+  const response = await fetch('https://inventory.example.com/ping')
+  if (!response.ok) throw new Error(`inventory answered ${response.status}`)
+})
```

Register only what you cannot do without. With a single server, one failing check takes the whole site down. An e-mail service that is down does not stop anyone from browsing.
