export const en = {
  // ─── Hero ──────────────────────────────────────────────────────────────────
  hero: {
    title: 'Live Components',
    subtitle:
      'Reactive server-side components with state synced in real-time over WebSocket. Inspired by Laravel Livewire and Phoenix LiveView.',
    tags: ['Server-Side State', 'WebSocket Sync', 'Reactive Proxy', 'Room Events', 'Persistence', 'Type-Safe', 'publicActions'],
  },

  // ─── Navigation (sidebar groups) ──────────────────────────────────────────
  nav: {
    groups: {
      introduction: 'Introduction',
      packages: 'Packages',
      frameworkSetup: 'Framework Setup',
      gettingStarted: 'Getting Started',
      state: 'State',
      forms: 'Forms',
      multiUser: 'Multi-User',
      advanced: 'Advanced',
      horizontalScaling: 'Horizontal Scaling',
      reference: 'Reference',
    },
    items: {
      overview: 'What are Live Components?',
      architecture: 'Architecture',
      packages: 'Package Architecture',
      installation: 'Installation',
      frameworkSetup: 'Framework Setup',
      serverComponent: 'Server + Client',
      result: 'Result (Demo)',
      directAccess: 'Direct vs setState',
      setValue: 'setValue (Generic)',
      fieldBinding: '$field() Binding',
      rooms: 'Room System',
      roomEmit: 'Emit Events',
      roomListen: 'Listen to Events',
      roomDemo: 'Shared Demo',
      cursorsDemo: 'Live Cursors',
      roomFlow: 'Event Flow',
      serverTasks: 'Server Tasks (Clock)',
      lifecycle: 'Lifecycle',
      constructor: 'Constructor & Destroy',
      stateSigning: 'State Signing',
      clusterOverview: 'Cluster Overview',
      clusterSetup: 'Setup with Redis',
      clusterKeys: 'Redis Keys & Config',
      clusterFailover: 'Failover & Split-Brain',
      clusterCustom: 'Custom Adapter',
      clientApi: 'Client API',
      serverApi: 'Server API',
      rules: 'Rules & Best Practices',
    },
  },

  // ─── Common ────────────────────────────────────────────────────────────────
  common: {
    copy: 'Copy',
    copied: 'Copied!',
    navigation: 'Navigation',
    demo: 'Demo',
    code: 'Code',
    liveDemo: 'Live demo',
    connected: 'Connected',
    offline: 'Offline',
    serverState: 'Server state',
    submitted: 'Submitted!',
    reset: 'Reset',
    clear: 'Clear',
    send: 'Send',
    sending: 'Sending...',
    property: 'Property',
    description: 'Description',
    option: 'Option',
    version: 'v0.8.0 — @fluxstack/live',
  },

  // ─── Sections ──────────────────────────────────────────────────────────────

  // Overview
  overview: {
    title: 'What are Live Components?',
    description:
      'Live Components are components whose state lives on the server. When the state changes on the server, it is automatically synchronized with the frontend via WebSocket. The frontend only renders the received state and sends actions back to the server.',
    cards: {
      serverState: {
        title: 'Server-Side State',
        desc: 'State managed on the server with automatic sync.',
      },
      realTimeSync: {
        title: 'Real-Time Sync',
        desc: 'Changes propagate instantly via WebSocket.',
      },
      multiUserRooms: {
        title: 'Multi-User Rooms',
        desc: 'Room system to synchronize users.',
      },
    },
  },

  // Architecture
  architecture: {
    title: 'Architecture',
    description:
      'The data flow follows a cycle: the frontend mounts the component via COMPONENT_MOUNT, calls actions via CALL_ACTION, the server processes and sends STATE_DELTA back automatically.',
    overviewSimplified: 'Overview (Simplified)',
    fullProtocol: 'Full Protocol',
    messageTypes: 'Message Types',
    clientToServer: 'Client \u2192 Server',
    serverToClient: 'Server \u2192 Client',
    clientMessages: [
      ['COMPONENT_MOUNT', 'Mount component'],
      ['COMPONENT_UNMOUNT', 'Unmount'],
      ['COMPONENT_REHYDRATE', 'Restore signed state'],
      ['CALL_ACTION', 'Call action on server'],
      ['COMPONENT_PING', 'Heartbeat (30s)'],
      ['AUTH', 'Authentication'],
      ['ROOM_JOIN / ROOM_LEAVE', 'Join/leave room'],
      ['FILE_UPLOAD_*', 'File upload'],
    ] as [string, string][],
    serverMessages: [
      ['CONNECTION_ESTABLISHED', 'Connection opened (connectionId)'],
      ['STATE_UPDATE', 'Full state (mount/rehydrate)'],
      ['STATE_DELTA', 'Partial delta (batched)'],
      ['ACTION_RESPONSE', 'Action result (requestId)'],
      ['COMPONENT_PONG', 'Heartbeat response'],
      ['AUTH_RESPONSE', 'Authentication result'],
      ['ROOM_EVENT / ROOM_JOINED', 'Room events'],
      ['FILE_UPLOAD_PROGRESS', 'Upload progress'],
    ] as [string, string][],
    batcherInfo:
      'Messages are queued in a batcher \u2014 multiple setState() calls in the same action result in a single combined STATE_DELTA. The state is automatically persisted in the client\'s localStorage (signed with HMAC-SHA256). On reconnection, the state is rehydrated via COMPONENT_REHYDRATE.',
  },

  // Packages
  packages: {
    title: 'Package Architecture',
    description:
      'Live Components are distributed as independent packages in the @fluxstack/live-* monorepo. Each package has a specific responsibility, allowing you to install only what you need.',
    items: [
      { pkg: '@fluxstack/live', desc: 'Core: LiveComponent base, Room System, Auth, State Management, Connection Manager', color: 'purple' },
      { pkg: '@fluxstack/live-elysia', desc: 'Adapter for Elysia.js \u2014 integrates WebSocket handler with the Elysia server', color: 'blue' },
      { pkg: '@fluxstack/live-react', desc: 'React hooks: Live.use(), $field(), reactive $state, auto-reconnect', color: 'cyan' },
      { pkg: '@fluxstack/live-client', desc: 'Client core: WebSocket protocol, state signing, reconnect logic', color: 'emerald' },
    ],
    publicActionsInfo:
      'publicActions (required): Every Live Component class must declare static publicActions = [\'action1\', \'action2\'] as const. This explicitly defines which methods the client can call via WebSocket, ensuring security by design.',
  },

  // Installation
  installation: {
    title: 'Installation',
    tip: 'For local development with the monorepo, use bun link to link packages directly from source. Vite automatically resolves to TypeScript source when the local monorepo is detected.',
  },

  // Framework Setup
  frameworkSetup: {
    title: 'Framework Setup',
    description: 'Choose your server-side framework. The React client works with any adapter.',
    elysia: {
      autoDiscovery: 'With auto-discovery (recommended)',
      manualRegister: 'With manual registration',
      firstRunWarning:
        'First run: Start the server with just componentsPath (without the import). start() generates auto-generated-components.ts in the components folder. Then, add the import and components: liveComponentClasses to your code.',
      whyBothInfo:
        'Why do I need both? In dev, componentsPath discovers components via dynamic import() from the filesystem. But production bundlers (like bun build) compile everything into a single file \u2014 dynamic filesystem imports are lost and the server starts with 0 components. The import from auto-generated-components.ts gives the bundler a chain of static imports to follow, ensuring all classes are included in the bundle.',
      elysiaTransportTip:
        'ElysiaTransport uses Bun\'s native WebSocket \u2014 no extra dependencies. componentsPath scans all .ts / .js files in the folder and automatically registers any class that extends LiveComponent (detects via static componentName). start() also generates the auto-generated-components.ts file in the components folder.',
    },
    express: {
      option1: 'Option 1: Middleware (simplest)',
      option2: 'Option 2: Factory Function',
      option3: 'Option 3: Manual (full control)',
      wsInfo:
        'Express uses the ws package for WebSocket (requires Node.js). The httpServer (http.createServer) is needed to upgrade the HTTP \u2192 WS protocol.',
    },
    fastify: {
      option1: 'Option 1: Plugin (recommended)',
      option2: 'Option 2: Factory Function',
      option3: 'Option 3: Manual (full control)',
      pluginTip:
        'The live() plugin automatically registers @fastify/websocket if not already registered. Access the LiveServer via app.liveServer after registering the plugin.',
    },
    react: {
      liveUseOptions: 'Live.use() Options',
      liveUseInfo:
        'Live.use() returns a reactive object: $state (server state), $connected (WS status), $loading (action running), and all publicActions as direct methods.',
    },
  },

  // Getting Started
  serverComponent: {
    title: 'Getting Started: Server + Client',
    description:
      'Create the component on the server (app/server/live/) and mount it on the frontend with Live.use(). The server state is available in $state and actions can be called directly.',
    reactiveProxyTip:
      'Reactive Proxy: Just do this.count++ and the state syncs automatically. No need to call setState() for individual properties.',
  },

  result: {
    title: 'Result',
    description:
      'With both components above (Server + Client), the result is a functional counter with server-side state:',
    demoExplanation:
      'When clicking "+", the frontend sends increment() via WebSocket. The server executes this.count++ and the Proxy emits a STATE_DELTA back, re-rendering automatically.',
  },

  // State
  directAccess: {
    title: 'State Management',
    description:
      'Two ways to update state on the server: direct access via Proxy (1 prop at a time) or setState for batch updates (multiple props, 1 delta).',
    directTitle: 'Direct Access (1 prop = 1 delta)',
    batchTitle: 'setState - Batch (N props = 1 delta)',
    performanceWarning:
      'Performance: Each direct access (this.count++) emits 1 STATE_DELTA. For 3+ properties, use setState() to group into a single delta.',
  },

  setValue: {
    title: 'setValue (Generic)',
    description:
      'Built-in action that allows the client to set any key without defining a custom action on the server.',
  },

  // Forms
  fieldBinding: {
    title: '$field() - Form Binding',
    description:
      'The $field() helper binds form fields to server state with different synchronization strategies:',
    demoHint:
      'Try it: "Name" syncs on blur, "Email" syncs 500ms after you stop typing:',
    nameLabel: 'Name',
    emailLabel: 'Email',
    nameSync: '(blur)',
    emailSync: '(500ms)',
    namePlaceholder: 'Your name',
    emailPlaceholder: 'your@email.com',
  },

  // Rooms
  rooms: {
    title: 'Room System (Multi-User)',
    description:
      'The Room system allows multiple users to synchronize state in real-time. Components in the same room receive events from each other automatically.',
  },

  roomEmit: {
    title: 'Emit Events to Room',
  },

  roomListen: {
    title: 'Listen to Events from Others',
  },

  roomDemo: {
    title: 'Demo: Shared Counters',
    description:
      'The two counters below are in the same room. Increment one and see the other update:',
    instanceA: 'Instance A',
    instanceB: 'Instance B',
    openTabHint:
      'Open this page in another tab. Both share the docs-shared room and sync in real-time.',
  },

  cursorsDemo: {
    title: 'Live Cursors',
    description:
      'Real-world example of Room Events: each user broadcasts their mouse position, and everyone sees the others\' cursors in real-time.',
    openTabHint: 'Open in another tab to test.',
  },

  roomFlow: {
    title: 'Event Flow',
  },

  // Typed Rooms
  typedRooms: {
    title: 'Typed Rooms (LiveRoom)',
    description:
      'LiveRoom lets you define typed rooms with shared state, typed events and private metadata. The binary codec (msgpack) is used automatically \u2014 no configuration needed.',
    defineRoom: 'Server: Define a typed room',
    useInComponent: 'Server: Use typed room in component',
    registerRooms: 'Server: Register rooms in LiveServer',
    lifecycleInfo:
      'Lifecycle hooks: onCreate() runs before the first onJoin(). If onJoin() throws, the join is automatically rejected. onDestroy() is awaited and can return false to cancel destruction.',
    binaryProtocol: 'Binary Protocol',
    binaryProtocolDesc:
      'Room events and state updates are automatically serialized with msgpack (zero npm dependencies). The wire format:',
    customCodec: 'Custom Codec',
  },

  // Server Tasks
  serverTasks: {
    title: 'Server Tasks (Clock)',
    description:
      'The server can run background tasks using setInterval or timers. The state updates automatically on the frontend via WebSocket. Example: a clock that runs on the server and sends the time every second.',
    cleanupWarning:
      'Mandatory cleanup: Always clean up timers/intervals in destroy(). Without this, the interval keeps running even after the user disconnects, causing a memory leak on the server.',
  },

  // Lifecycle
  lifecycle: {
    title: 'Lifecycle',
    steps: [
      { n: '1', t: 'Connection', d: 'Live.use() opens WebSocket. Server sends CONNECTION_ESTABLISHED with connectionId.' },
      { n: '2', t: 'Mount', d: 'Client sends COMPONENT_MOUNT. Server creates instance, validates auth, runs onMount(), signs state and sends STATE_UPDATE.' },
      { n: '3', t: 'Active', d: 'Client sends CALL_ACTION with requestId. Server validates (auth \u2192 Zod \u2192 rate limit), executes, sends ACTION_RESPONSE + STATE_DELTA (batched).' },
      { n: '4', t: 'Heartbeat', d: 'Every 30s the client sends COMPONENT_PING. Server responds with COMPONENT_PONG. If it fails, client tries to reconnect.' },
      { n: '5', t: 'Reconnection', d: 'Client sends COMPONENT_REHYDRATE with signed state. Server validates HMAC-SHA256 + age (24h max) and restores or rejects.' },
      { n: '6', t: 'Destruction', d: 'Client sends COMPONENT_UNMOUNT. Server calls destroy() for cleanup (rooms, timers, subscriptions).' },
    ],
  },

  // Constructor
  constructor: {
    title: 'Constructor & Destroy',
    tip: 'If the component doesn\'t need room events or custom logic, the constructor can be omitted. The base class handles merging automatically.',
  },

  // State Signing
  stateSigning: {
    title: 'State Signing',
    description:
      'Each component\'s state is signed with HMAC-SHA256 before being persisted in the client\'s localStorage. This ensures the state cannot be tampered with \u2014 if someone modifies the JSON in the browser, the invalid signature causes the server to reject the state.',
    cards: {
      hmac: {
        title: 'HMAC-SHA256',
        desc: 'Each state is signed with a server secret key. Impossible to forge without the key.',
      },
      keyRotation: {
        title: 'Key Rotation',
        desc: 'The key rotates automatically every 7 days. Old keys are kept to validate recent states.',
      },
      expiration: {
        title: '24h Expiration',
        desc: 'Signed states expire after 24 hours. Reconnections after that start from scratch.',
      },
    },
    localStorageTitle: 'What is saved in localStorage?',
    validationFlowTitle: 'Server validation flow',
    validationSteps: [
      { n: '1', t: 'Age', d: 'Rejects if the state is older than 24 hours.' },
      { n: '2', t: 'Key', d: 'Identifies which key signed it (keyId). Supports rotation \u2014 keeps last 5 keys.' },
      { n: '3', t: 'HMAC', d: 'Recalculates the signature and compares with constant-time equals (prevents timing attacks).' },
      { n: '4', t: 'Result', d: 'Valid \u2192 restores state. Invalid \u2192 discards and mounts component from scratch.' },
    ],
    persistStateTitle: 'Control via persistState',
    persistStateTip:
      'Use persistState: false for components that don\'t make sense to restore, like clocks, cursors, or fast-changing data.',
  },

  // Cluster
  clusterOverview: {
    title: 'Horizontal Scaling (Cluster)',
    description:
      'When you run multiple server instances behind a load balancer, singletons need coordination \u2014 only one server should own the real instance, and others should act as transparent proxies. The cluster adapter solves this automatically.',
    cards: {
      singletonOwnership: {
        title: 'Singleton Ownership',
        desc: 'Atomic claim via Redis SET NX EX. First server wins, others create transparent proxies.',
      },
      actionForwarding: {
        title: 'Action Forwarding',
        desc: 'Actions on proxies are forwarded to the owner via Redis pub/sub. Result returns to the original client.',
      },
      failover: {
        title: 'Automatic Failover',
        desc: 'If the owner crashes, the claim expires (TTL). Next server takes over and recovers state from Redis.',
      },
    },
    multiServerArch: 'Multi-Server Architecture',
    communicationFlow: 'Communication Flow',
    zeroChangesInfo:
      'Zero code changes: Components and clients don\'t need to know about the cluster. The adapter works as a transparent layer \u2014 just add the cluster option to LiveServer.',
  },

  clusterSetup: {
    title: 'Setup with Redis',
    description:
      'The RedisClusterAdapter uses ioredis for coordination via Redis. Just install and configure:',
    clusterOnly: 'Cluster Only (Singletons)',
    clusterAndRooms: 'Cluster + Room Scaling',
    subscriberTip:
      'The RedisClusterAdapter automatically creates a duplicate subscriber connection for pub/sub (ioredis requires separate connections for subscribe). You can pass a custom instance via the subscriber option.',
  },

  clusterKeys: {
    title: 'Redis Keys & Configuration',
    redisKeysTitle: 'Redis Keys',
    tableHeaders: {
      keyPattern: 'Key Pattern',
      ttl: 'TTL',
      description: 'Description',
    },
    keys: [
      ['singleton:{name}', '30s', 'Ownership claim (atomic SET NX)'],
      ['singleton-state:{name}', '1h', 'State mirror (survives crash)'],
      ['state:{componentId}', '1h', 'State snapshot per component'],
      ['delta (channel)', '-', 'State deltas pub/sub (global)'],
      ['actions:{instanceId} (channel)', '-', 'Action forwarding (per instance)'],
    ] as [string, string, string][],
    configTitle: 'Configuration Options',
    ttlWarning:
      'singletonTtl must be greater than heartbeatInterval. If the heartbeat cannot renew the claim before the TTL expires, another server may assume ownership prematurely. The default (30s TTL, 10s heartbeat) gives 3 renewal attempts.',
  },

  clusterFailover: {
    title: 'Failover & Split-Brain Protection',
    description:
      'The cluster adapter implements 3 layers of protection against split-brain and ensures automatic recovery when the owner crashes.',
    ownerCrashedScenario: 'Scenario: Owner Crashed',
    protectionLayersTitle: '3 Layers of Protection',
    protectionLayers: [
      {
        n: '1',
        t: 'Action Guard',
        d: 'Before executing a forwarded action, the owner checks Redis to see if it still holds the claim. If ownership was lost, it rejects with OWNERSHIP_LOST.',
      },
      {
        n: '2',
        t: 'Heartbeat Verification',
        d: 'Every 10s, the owner does a GET on Redis to verify the claim is still theirs before renewing (EXPIRE). If another server took over, it detects immediately.',
      },
      {
        n: '3',
        t: 'Ownership Lost Callback',
        d: 'When split-brain is detected, the adapter notifies the ComponentRegistry. The local singleton is destroyed, final state is saved, and clients receive an OWNERSHIP_LOST error.',
      },
    ],
    heartbeatFlowTitle: 'Heartbeat Flow',
    mirroredStateInfo:
      'Mirrored state: The state is saved in Redis with the key singleton-state:{{name}} (TTL 1h), independent of the claim (TTL 30s). This ensures that even after a crash + claim expiration, the next owner can recover the last known state.',
  },

  clusterCustom: {
    title: 'Custom Adapter',
    description:
      'Implement the IClusterAdapter interface to use a different backend (e.g., NATS, Kafka, etcd):',
    usingTitle: 'Using the custom adapter',
    typesTip:
      'The types IClusterAdapter, ClusterActionRequest, ClusterActionResponse and ClusterDeltaHandler are exported directly from @fluxstack/live. No need to import from the Redis package.',
  },

  // Client API
  clientApi: {
    title: 'Client API',
    properties: [
      ['$state', 'Reactive object with server state'],
      ['$connected', 'Boolean - WebSocket connected'],
      ['$loading', 'Boolean - action in progress'],
      ['$field(key, opts)', 'Field binding (blur/change/debounce)'],
      ['$sync()', 'Force sync local state with server'],
      ['action()', 'Call action defined on server'],
      ['setValue({ key, value })', 'Set any state key'],
    ] as [string, string][],
  },

  // Server API
  serverApi: {
    title: 'Server API',
    properties: [
      ['static publicActions', 'List of actions the client can call'],
      ['static defaultState', 'Component initial state'],
      ['this.prop', 'Direct access via Proxy (auto-sync)'],
      ['this.state.prop', 'Access via state object (Proxy)'],
      ['this.setState(obj)', 'Batch update - 1 delta for N props'],
      ['this.setState(fn)', 'Functional update (previous state)'],
      ['this.$room(id).join()', 'Join a room'],
      ['this.$room(id).leave()', 'Leave a room'],
      ['this.$room(id).emit()', 'Emit event (except self)'],
      ['this.$room(id).on()', 'Listen to events from others'],
      ['this.$rooms', 'List of component rooms'],
      ['this.destroy()', 'Cleanup on disconnect'],
    ] as [string, string][],
    liveServerOptionsTitle: 'LiveServer Options',
    liveServerOptions: [
      ['transport', 'Transport adapter (Elysia, Express or Fastify) \u2014 required'],
      ['componentsPath', 'Folder for auto-discovery (generates auto-generated-components.ts)'],
      ['components', 'Array of LiveComponent classes for static registration (prod builds)'],
      ['wsPath', 'WebSocket endpoint (default: /api/live/ws)'],
      ['httpPrefix', 'HTTP monitoring routes prefix'],
      ['debug', 'Enable detailed discovery and message logs'],
      ['rooms', 'Array of LiveRoom classes to register'],
      ['cluster', 'IClusterAdapter for horizontal scaling (singletons)'],
      ['roomPubSub', 'IRoomPubSubAdapter for cross-instance rooms'],
      ['allowedOrigins', 'List of allowed origins (CSRF)'],
      ['rateLimitMaxTokens', 'Rate limiter max tokens (default: 100)'],
      ['rateLimitRefillRate', 'Tokens refilled per second (default: 10)'],
    ] as [string, string][],
  },

  // Rules
  rules: {
    title: 'Rules & Best Practices',
    always: 'ALWAYS',
    never: 'NEVER',
    alwaysRules: [
      ['static componentName', 'matching the class name'],
      ['static publicActions', 'list of actions available to the client'],
      ['static defaultState', 'inside the class'],
      ['declare', 'for state properties'],
      ['super.destroy()', 'when overriding destroy'],
      ['setState()', 'for batch (3+ props)'],
      ['JSON-safe', 'keep state serializable'],
    ] as [string, string][],
    neverRules: [
      'Export defaultState outside the class',
      'Create a constructor just to call super()',
      'Forget static componentName',
      'Store Functions/Dates in state',
      'Use reserved names (id, state, ws, $room)',
      'Emit events without subscribing first',
    ],
    setStateVsDirectTitle: 'setState vs Direct Access',
    comparisonHeaders: {
      scenario: 'Scenario',
      method: 'Method',
      deltas: 'Deltas',
    },
    comparison: [
      { scenario: '1 property', method: 'this.count++', deltas: '1' },
      { scenario: '2-3 properties', method: 'setState({...})', deltas: '1' },
      { scenario: 'Previous state', method: 'setState(fn)', deltas: '1' },
    ],
  },

  // Footer
  footer: {
    version: '@fluxstack/live v0.8.0',
    demos: 'See full interactive demos: Counter, Form, Chat, Room Chat, Auth, Upload.',
  },

  // Code block titles
  codeTitle: {
    installation: 'Installation',
    terminal: 'Terminal',
    importsServerVsClient: 'Imports \u2014 Server vs Client',
    clientConnectRoom: 'Client: Connect to a room',
    serverEmitEvents: 'Server: Emit events',
    serverListenEvents: 'Server: Listen to events',
    signedStateStructure: 'Signed state structure',
    wireFormat: 'Wire format',
    jsonInsteadMsgpack: 'JSON instead of msgpack',
    completeExample: 'Complete example',
    redisClusterAdapterOptions: 'RedisClusterAdapterOptions',
    customAdapter: 'custom-adapter.ts',
    usingCustomAdapter: 'Using the custom adapter',
    clusterAdapter: 'server.ts \u2014 Cluster adapter',
    fullSetup: 'server.ts \u2014 Full setup',
    autoDiscovery: 'server.ts \u2014 Auto-discovery',
    manualRegister: 'server.ts \u2014 Manual registration',
    middleware: 'server.ts \u2014 Middleware',
    factory: 'server.ts \u2014 Factory',
    manual: 'server.ts \u2014 Manual',
    plugin: 'server.ts \u2014 Plugin',
    defineTypedRoom: 'Server: Define a typed room',
    useTypedRoom: 'Server: Use typed room in component',
    registerRooms: 'Server: Register rooms in LiveServer',
  },

  // Interactive demo labels
  interactiveDemo: {
    counterDemoExplanation:
      'When clicking "+", the frontend sends increment() via WebSocket. The server executes this.count++ and the Proxy emits a STATE_DELTA back, re-rendering automatically.',
    sharedDemoHint:
      'Open this page in another tab. Both share the docs-shared room and sync in real-time.',
    formName: 'Name',
    formEmail: 'Email',
  },
} as const
