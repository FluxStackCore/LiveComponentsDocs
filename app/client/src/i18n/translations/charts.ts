import type { Locale } from '../types'

export function getCharts(locale: Locale) {
  const isEn = locale === 'en'

  return {
    /** Architecture > Overview Simplified */
    overview: `sequenceDiagram
    participant F as Frontend (React)
    participant W as WebSocket
    participant S as LiveServer

    F->>F: Live.use(LiveCounter)
    F-->>W: ${isEn ? 'Connect WS' : 'Conecta WS'}
    W-->>S: CONNECTION_ESTABLISHED

    F->>W: COMPONENT_MOUNT
    W->>S: ${isEn ? 'Create instance + onMount()' : 'Cria instancia + onMount()'}
    S-->>W: STATE_UPDATE (${isEn ? 'initial state + signed' : 'estado inicial + assinado'})
    W-->>F: $connected = true

    Note over F,S: ${isEn ? 'Interaction' : 'Interacao'}

    F->>W: CALL_ACTION: increment
    W->>S: ${isEn ? 'Validate auth + payload' : 'Valida auth + payload'}
    S->>S: this.count++ (setState)
    S-->>W: ACTION_RESPONSE (${isEn ? 'result' : 'resultado'})
    S-->>W: STATE_DELTA { count: 1 }
    W-->>F: $state.count = 1
    F->>F: ${isEn ? 'Auto re-render' : 'Re-render automatico'}`,

    /** Architecture > Full Protocol */
    fullProtocol: `sequenceDiagram
    participant C as Client
    participant S as LiveServer

    rect rgba(124, 58, 237, 0.08)
    Note over C,S: 1. ${isEn ? 'Connection' : 'Conexao'}
    C->>S: WebSocket connect
    S-->>C: CONNECTION_ESTABLISHED (connectionId)
    end

    rect rgba(59, 130, 246, 0.08)
    Note over C,S: 2. ${isEn ? 'Mounting' : 'Montagem'}
    C->>S: COMPONENT_MOUNT (component, props, room?)
    S->>S: Auth check + ${isEn ? 'create instance' : 'cria instancia'}
    S->>S: onConnect() + onMount()
    S->>S: ${isEn ? 'Sign state (HMAC-SHA256)' : 'Assina estado (HMAC-SHA256)'}
    S-->>C: STATE_UPDATE (state + signedState)
    end

    rect rgba(16, 185, 129, 0.08)
    Note over C,S: 3. ${isEn ? 'Action (request-response)' : 'Acao (request-response)'}
    C->>S: CALL_ACTION (action, payload, requestId)
    S->>S: ${isEn ? 'Validate: auth -> payload (Zod) -> rate limit' : 'Valida: auth → payload (Zod) → rate limit'}
    S->>S: ${isEn ? 'Execute method -> setState()' : 'Executa metodo → setState()'}
    S-->>C: ACTION_RESPONSE (result, requestId)
    S-->>C: STATE_DELTA (delta, via batcher)
    end

    rect rgba(245, 158, 11, 0.08)
    Note over C,S: 4. Heartbeat (30s)
    C->>S: COMPONENT_PING
    S-->>C: COMPONENT_PONG
    end

    rect rgba(239, 68, 68, 0.08)
    Note over C,S: 5. ${isEn ? 'Unmounting' : 'Desmontagem'}
    C->>S: COMPONENT_UNMOUNT
    S->>S: destroy() + ${isEn ? 'cleanup rooms' : 'cleanup salas'}
    end`,

    /** Rooms > Room System */
    roomSystem: `graph LR
    subgraph Sala["Room: sala-geral"]
        direction TB
        A["User A<br/>LiveChat"]
        B["User B<br/>LiveChat"]
        C["User C<br/>LiveChat"]
    end

    subgraph Server["Server"]
        RM["Room Manager"]
    end

    A <-->|WebSocket| RM
    B <-->|WebSocket| RM
    C <-->|WebSocket| RM

    API["HTTP API<br/>/api/rooms/sala-geral/messages"] -->|emit| RM

    style Sala fill:#1e1b4b,stroke:#8b5cf6
    style Server fill:#0f172a,stroke:#4c1d95
    style API fill:#1e3a5f,stroke:#3b82f6`,

    /** Room Flow */
    roomFlow: `sequenceDiagram
    participant A as User A
    participant S as LiveServer
    participant B as User B

    A->>S: CALL_ACTION: sendMessage("${isEn ? 'Hello!' : 'Ola!'}")

    rect rgba(124, 58, 237, 0.08)
    Note over S: ${isEn ? 'Process action' : 'Processa acao'}
    S->>S: 1. setState() ${isEn ? 'for' : 'para'} A
    S-->>A: ACTION_RESPONSE (${isEn ? 'result' : 'resultado'})
    S-->>A: STATE_DELTA (batched)
    end

    rect rgba(59, 130, 246, 0.08)
    Note over S: Room broadcast
    S->>S: 2. $room.emit('message:new')
    S->>S: 3. B.onRoomEvent() → setState()
    S-->>B: STATE_DELTA (batched)
    end

    Note over A,B: ${isEn ? 'Both see the message' : 'Ambos veem a mensagem'}`,

    /** Lifecycle */
    lifecycle: `stateDiagram-v2
    direction LR

    state "${isEn ? 'Connect' : 'Conexao'}" as conn
    state "${isEn ? 'Mount' : 'Montagem'}" as mount
    state "${isEn ? 'Active' : 'Ativo'}" as active
    state "${isEn ? 'Destroy' : 'Destruicao'}" as destroy
    state "${isEn ? 'Reconnect' : 'Reconexao'}" as reconn

    [*] --> conn : Live.use()

    conn --> mount : CONNECTION_ESTABLISHED

    mount --> active : STATE_UPDATE

    active --> active : CALL_ACTION
    active --> destroy : UNMOUNT
    active --> reconn : ${isEn ? 'WS lost' : 'WS perdido'}

    reconn --> mount : REHYDRATE

    destroy --> [*]`,

    /** State Signing */
    stateSigning: `sequenceDiagram
    participant C as ${isEn ? 'Client' : 'Cliente'}
    participant LS as localStorage
    participant S as ${isEn ? 'Server' : 'Servidor'}

    Note over S: ${isEn ? 'State changes' : 'Estado muda'}
    S->>S: HMAC-SHA256(${isEn ? 'state, secret_key' : 'estado, chave_secreta'})
    S-->>C: STATE_DELTA + ${isEn ? 'signature' : 'assinatura'}

    Note over C: ${isEn ? 'Persistence' : 'Persistencia'}
    C->>LS: ${isEn ? 'Save' : 'Salva'} { data, signature, timestamp, version }

    Note over C,S: ${isEn ? 'Reconnection (e.g. F5)' : 'Reconexao (ex: F5)'}
    C->>LS: ${isEn ? 'Read signed state' : 'Le estado assinado'}
    C->>S: COMPONENT_REHYDRATE + ${isEn ? 'signed state' : 'estado assinado'}

    rect rgba(16, 185, 129, 0.1)
    Note over S: ${isEn ? 'Validation' : 'Validacao'}
    S->>S: 1. ${isEn ? 'Check age (max 24h)' : 'Verifica idade (max 24h)'}
    S->>S: 2. ${isEn ? 'Recalculate HMAC' : 'Recalcula HMAC'}
    S->>S: 3. ${isEn ? 'Compare signatures (constant-time)' : 'Compara assinaturas (constant-time)'}
    end

    alt ${isEn ? 'Valid signature' : 'Assinatura valida'}
        S-->>C: ${isEn ? 'Restore previous state' : 'Restaura estado anterior'}
    else ${isEn ? 'Invalid / expired signature' : 'Assinatura invalida / expirada'}
        S-->>C: ${isEn ? 'Reject -> mount fresh state' : 'Rejeita → monta estado fresh'}
    end`,

    /** Cluster > Multi-Server Architecture */
    clusterMultiServer: `graph TB
    LB["Load Balancer"] --> SA["Server A<br/>(owner)"]
    LB --> SB["Server B<br/>(proxy)"]

    subgraph SA_sub["Server A"]
        direction TB
        CS["CounterSingleton<br/>state: count=5"]
        WS1["ws1, ws2<br/>(clients)"]
        CS --- WS1
    end

    subgraph SB_sub["Server B"]
        direction TB
        RP["RemoteProxy<br/>lastState: count=5"]
        WS2["ws3, ws4<br/>(clients)"]
        RP --- WS2
    end

    SA ---|"pub/sub + state mirror"| Redis["Redis"]
    SB ---|"pub/sub + state mirror"| Redis

    style SA_sub fill:#1e1b4b,stroke:#8b5cf6
    style SB_sub fill:#1e1b4b,stroke:#4c1d95
    style Redis fill:#1e3a5f,stroke:#3b82f6
    style LB fill:#0f172a,stroke:#a78bfa`,

    /** Cluster > Communication Flow */
    clusterCommunication: `sequenceDiagram
    participant C1 as Client (Server A)
    participant A as Server A (Owner)
    participant R as Redis
    participant B as Server B (Proxy)
    participant C2 as Client (Server B)

    Note over A,B: 1. ${isEn ? 'Singleton Claim' : 'Claim de Singleton'}
    A->>R: SET NX singleton:Counter = "instA:id" (TTL 30s)
    R-->>A: OK (owner!)
    B->>R: SET NX singleton:Counter
    R-->>B: null (${isEn ? 'already exists' : 'ja existe'})
    B->>R: GET singleton:Counter
    R-->>B: "instA:id"
    Note over B: ${isEn ? 'Create RemoteProxy' : 'Cria RemoteProxy'}

    Note over A,B: 2. Action Forwarding
    C2->>B: CALL_ACTION: increment
    B->>R: PUBLISH actions:instA (request)
    R->>A: action_request
    A->>A: ${isEn ? 'Verify ownership + execute' : 'Verifica ownership + executa'}
    A->>R: PUBLISH actions:instB (response)
    R->>B: action_response
    B-->>C2: ACTION_RESPONSE

    Note over A,B: 3. State Delta Broadcasting
    A->>A: setState({count: 6})
    A->>R: PUBLISH delta channel
    A-->>C1: STATE_DELTA
    R->>B: delta message
    B-->>C2: STATE_DELTA`,

    /** Cluster Failover > Owner Crashed */
    clusterFailover: `sequenceDiagram
    participant A as Server A (Owner)
    participant R as Redis
    participant B as Server B (Proxy)

    Note over A: CRASH!
    A-xA: ${isEn ? 'Process died' : 'Processo morreu'}

    Note over R: ${isEn ? '30s TTL expires' : 'TTL de 30s expira'}
    R->>R: DEL singleton:Counter (auto)

    Note over B: ${isEn ? 'New client mounts Counter' : 'Novo cliente monta Counter'}
    B->>R: SET NX singleton:Counter = "instB:id"
    R-->>B: OK (${isEn ? 'new owner!' : 'novo owner!'})

    B->>R: GET singleton-state:Counter
    R-->>B: {count: 42} (${isEn ? 'mirrored state' : 'estado espelhado'})
    Note over B: ${isEn ? 'Create local singleton with recovered state' : 'Cria singleton local com estado recuperado'}

    Note over B: ${isEn ? 'Serving normally' : 'Servindo normalmente'}`,

    /** Cluster Failover > Heartbeat Flow */
    clusterHeartbeat: `flowchart TD
    HB["Heartbeat (10s)"] --> GET["GET singleton:Counter"]
    GET --> CHECK{${isEn ? 'Value in Redis?' : 'Valor no Redis?'}}

    CHECK -->|"null (${isEn ? 'expired' : 'expirou'})"| RECLAIM["SET NX (${isEn ? 'try re-claim' : 'tentar re-claim'})"]
    RECLAIM -->|OK| RENEW["${isEn ? 'Claim renewed' : 'Claim renovado'}"]
    RECLAIM -->|null| LOST["Ownership Lost!"]

    CHECK -->|"instA:id (${isEn ? 'mine' : 'meu'})"| EXPIRE["EXPIRE 30s (${isEn ? 'renew TTL' : 'renovar TTL'})"]
    EXPIRE --> OK["${isEn ? 'Continue serving' : 'Continua servindo'}"]

    CHECK -->|"instB:id (${isEn ? 'other' : 'outro'})"| LOST
    LOST --> SAVE["${isEn ? 'Save final state' : 'Salva estado final'}"]
    SAVE --> NOTIFY["${isEn ? 'Notify clients (ERROR)' : 'Notifica clientes (ERROR)'}"]
    NOTIFY --> DESTROY["${isEn ? 'Destroy local singleton' : 'Destroi singleton local'}"]

    style LOST fill:#7f1d1d,stroke:#ef4444,color:#fecaca
    style OK fill:#14532d,stroke:#22c55e,color:#dcfce7
    style RENEW fill:#14532d,stroke:#22c55e,color:#dcfce7`,
  }
}
