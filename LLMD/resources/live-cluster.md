# Live Cluster - Horizontal Scaling

**Version:** 1.15.0 | **Updated:** 2025-03-08

## Quick Facts

- Horizontal scaling for Live Components across multiple server instances
- Singleton coordination: one owner, transparent proxies on other servers
- Action forwarding via Redis pub/sub (proxy -> owner -> result)
- State delta broadcasting (owner -> all proxies -> local clients)
- Automatic failover with state recovery from Redis
- Split-brain protection via heartbeat + ownership verification
- Zero changes to component or client code

## Overview

When running multiple server instances behind a load balancer, singleton components need coordination. Only one server should own the instance; others must proxy to it transparently.

The cluster system solves this with two adapters:

| Adapter | Package | Purpose |
|---------|---------|---------|
| `RedisClusterAdapter` | `@fluxstack/live-redis` | Singleton coordination, action forwarding, state mirroring |
| `RedisRoomAdapter` | `@fluxstack/live-redis` | Cross-instance room event pub/sub |

## Setup

### Installation

```bash
bun add @fluxstack/live-redis ioredis
```

### Redis (Docker)

```bash
docker run -d --name redis -p 6379:6379 redis:7-alpine
```

### Server Configuration

```typescript
import { Elysia } from 'elysia'
import Redis from 'ioredis'
import { LiveServer } from '@fluxstack/live'
import { ElysiaTransport } from '@fluxstack/live-elysia'
import { RedisClusterAdapter } from '@fluxstack/live-redis'
import { RedisRoomAdapter } from '@fluxstack/live-redis'

const app = new Elysia()
const redis = new Redis(process.env.REDIS_URL)

const server = new LiveServer({
  transport: new ElysiaTransport(app),
  componentsPath: './app/server/live',

  // Singleton coordination across instances
  cluster: new RedisClusterAdapter({ redis }),

  // Room events across instances (optional, for room-based components)
  roomPubSub: new RedisRoomAdapter({ redis }),
})

await server.start()
app.listen(3000)
```

No changes to components or client code. Existing `static singleton = true` components work automatically.

## How It Works

### Singleton Ownership Flow

```
1. Client mounts singleton on Server A
   └─> Server A claims ownership via Redis SET NX EX (atomic)
   └─> Singleton runs locally on Server A

2. Client mounts same singleton on Server B
   └─> Server B sees claim exists (owned by A)
   └─> Server B creates RemoteSingletonEntry (transparent proxy)
   └─> Client receives current state from Redis

3. Client on Server B calls an action
   └─> Proxy forwards action to Server A via Redis pub/sub
   └─> Server A executes action on real singleton
   └─> Result returned to Server B via Redis pub/sub
   └─> Server B sends result to client

4. Server A's singleton changes state
   └─> Delta published via Redis pub/sub
   └─> Server B receives delta, forwards to local WebSocket clients
```

### Architecture Diagram

```
                    Load Balancer
                   /             \
            Server A              Server B
            (owner)               (proxy)
               |                     |
         [CounterSingleton]    [RemoteSingletonEntry]
          state: {count: 5}     lastState: {count: 5}
               |                     |
            clients               clients
            ws1, ws2              ws3, ws4
               \                   /
                \                 /
              Redis (pub/sub + state mirror)
              - singleton:Counter -> "instA:comp-xxx"
              - singleton-state:Counter -> {count: 5}
```

### Failover Recovery

```
1. Server A crashes (no graceful shutdown)
2. Singleton claim TTL (30s) expires naturally
3. Server B mounts singleton -> claim is free
4. Server B claims ownership via SET NX EX
5. Server B recovers state from singleton-state:{name} key
6. Singleton resumes with state {count: 5} on Server B
```

## Split-Brain Protection

Three layers prevent inconsistency when network partitions occur:

| Layer | Mechanism | When |
|-------|-----------|------|
| **Heartbeat verification** | Before renewing claim TTL, verifies this instance still owns the key in Redis | Every 10s (configurable) |
| **Ownership lost callback** | If another instance took over, local singleton is destroyed and clients notified | During heartbeat check |
| **Action guard** | Before executing a forwarded action, owner verifies ownership in Redis | Each forwarded action |

## RedisClusterAdapter Options

```typescript
new RedisClusterAdapter({
  redis,                          // ioredis client (required)
  subscriber: subscriberRedis,    // separate client for subscriptions (optional, auto-created)
  prefix: 'fluxstack:cluster:',   // key prefix (default)
  stateTtl: 3600,                 // state mirror TTL in seconds (default: 1h)
  singletonTtl: 30,               // singleton claim TTL in seconds (default: 30s)
  heartbeatInterval: 10_000,      // heartbeat interval in ms (default: 10s)
  actionTimeout: 5_000,           // action forwarding timeout in ms (default: 5s)
})
```

## RedisRoomAdapter Options

```typescript
new RedisRoomAdapter({
  redis,                          // ioredis client (required)
  subscriber: subscriberRedis,    // separate client for subscriptions (optional, auto-created)
  prefix: 'fluxstack:room:',      // key prefix (default)
  stateTtl: 86400,                // room state TTL in seconds (default: 24h)
})
```

## Redis Keys

### Cluster (Singleton Coordination)

| Key Pattern | TTL | Purpose |
|-------------|-----|---------|
| `{prefix}singleton:{name}` | 30s (heartbeat) | Ownership claim (atomic `SET NX`) |
| `{prefix}singleton-state:{name}` | 1h | State mirror (survives crash) |
| `{prefix}state:{componentId}` | 1h | Per-component state snapshot |
| `{prefix}delta` (channel) | - | State delta pub/sub (global) |
| `{prefix}actions:{instanceId}` (channel) | - | Action forwarding (per-instance) |

### Rooms (Cross-Instance Events)

| Key Pattern | TTL | Purpose |
|-------------|-----|---------|
| `{prefix}{roomId}` (channel) | - | Room event pub/sub |
| `{prefix}state:{roomId}` | 24h | Persisted room state |

## Running Multiple Instances

```bash
# Terminal 1
SERVER_PORT=3001 bun run server.ts

# Terminal 2
SERVER_PORT=3002 bun run server.ts
```

Put a load balancer (nginx, Caddy, etc.) in front:

```nginx
upstream live_servers {
    server 127.0.0.1:3001;
    server 127.0.0.1:3002;
}

server {
    location / {
        proxy_pass http://live_servers;
    }

    location /api/live/ws {
        proxy_pass http://live_servers;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
    }
}
```

## Custom Adapter

Implement `IClusterAdapter` from `@fluxstack/live` to use a different backend (NATS, Kafka, etcd):

```typescript
import type { IClusterAdapter } from '@fluxstack/live'

class NatsClusterAdapter implements IClusterAdapter {
  readonly instanceId: string

  // State Mirror
  async saveState(componentId, componentName, state) { /* ... */ }
  async loadState(componentId) { /* ... */ }
  async deleteState(componentId) { /* ... */ }

  // State Delta Pub/Sub
  async publishDelta(componentId, componentName, delta) { /* ... */ }
  onDelta(handler) { /* ... */ }

  // Singleton Coordination
  async claimSingleton(componentName, componentId) { /* ... */ }
  async getSingletonOwner(componentName) { /* ... */ }
  async releaseSingleton(componentName) { /* ... */ }
  async verifySingletonOwnership(componentName) { /* ... */ }
  onOwnershipLost(handler) { /* ... */ }
  async saveSingletonState(componentName, state) { /* ... */ }
  async loadSingletonState(componentName) { /* ... */ }

  // Action Forwarding
  async forwardAction(request) { /* ... */ }
  onActionForward(handler) { /* ... */ }

  // Lifecycle
  async start() { /* ... */ }
  async shutdown() { /* ... */ }
}
```

## Graceful Shutdown

Always call `shutdown()` to release singleton claims immediately (instead of waiting for TTL expiry):

```typescript
process.on('SIGINT', async () => {
  await liveServer.shutdown()
  redis.disconnect()
  process.exit(0)
})
```

## Best Practices

**DO:**
- Use a dedicated Redis instance for cluster coordination
- Set `singletonTtl` > `heartbeatInterval` (default: 30s > 10s)
- Call `shutdown()` on process exit for immediate claim release
- Use `RedisRoomAdapter` alongside `RedisClusterAdapter` for full scaling
- Monitor Redis connectivity (cluster degrades gracefully if Redis is down)

**DON'T:**
- Share the same ioredis client for subscribe and command operations (auto-handled)
- Set `singletonTtl` too low (< 2x heartbeat interval) — causes false failovers
- Rely on Redis pub/sub for guaranteed delivery — it's fire-and-forget
- Forget to include graceful shutdown handling

## Related

- [Live Components](./live-components.md) - Base component system
- [Live Rooms](./live-rooms.md) - Room event system
- [Live Auth](./live-auth.md) - Authentication for components
- [Environment Variables](../config/environment-vars.md) - Redis configuration
