export const pt = {
  // ─── Hero ──────────────────────────────────────────────────────────────────
  hero: {
    title: 'Live Components',
    subtitle:
      'Componentes reativos com estado no servidor, sincronizados em tempo real via WebSocket. Inspirado em Laravel Livewire e Phoenix LiveView.',
    tags: ['Server-Side State', 'WebSocket Sync', 'Reactive Proxy', 'Room Events', 'Persistence', 'Type-Safe', 'publicActions'],
  },

  // ─── Navigation (sidebar groups) ──────────────────────────────────────────
  nav: {
    groups: {
      introduction: 'Introducao',
      packages: 'Packages',
      frameworkSetup: 'Framework Setup',
      gettingStarted: 'Primeiros Passos',
      state: 'Estado',
      forms: 'Formularios',
      multiUser: 'Multi-User',
      advanced: 'Avancado',
      horizontalScaling: 'Horizontal Scaling',
      reference: 'Referencia',
    },
    items: {
      overview: 'O que sao Live Components?',
      architecture: 'Arquitetura',
      packages: 'Arquitetura de Packages',
      installation: 'Instalacao',
      frameworkSetup: 'Setup por Framework',
      serverComponent: 'Server + Client',
      result: 'Resultado (Demo)',
      directAccess: 'Direto vs setState',
      setValue: 'setValue (Generico)',
      fieldBinding: '$field() Binding',
      rooms: 'Room System',
      roomEmit: 'Emitir Eventos',
      roomListen: 'Escutar Eventos',
      roomDemo: 'Demo Compartilhada',
      cursorsDemo: 'Live Cursors',
      roomFlow: 'Fluxo de Eventos',
      serverTasks: 'Server Tasks (Clock)',
      lifecycle: 'Ciclo de Vida',
      constructor: 'Constructor & Destroy',
      stateSigning: 'Assinatura de Estado',
      clusterOverview: 'Cluster Overview',
      clusterSetup: 'Setup com Redis',
      clusterKeys: 'Redis Keys & Config',
      clusterFailover: 'Failover & Split-Brain',
      clusterCustom: 'Custom Adapter',
      clientApi: 'Client API',
      serverApi: 'Server API',
      rules: 'Regras e Boas Praticas',
    },
  },

  // ─── Common ────────────────────────────────────────────────────────────────
  common: {
    copy: 'Copiar',
    copied: 'Copiado!',
    navigation: 'Navegacao',
    demo: 'Demo',
    code: 'Codigo',
    liveDemo: 'Demo ao vivo',
    connected: 'Conectado',
    offline: 'Offline',
    serverState: 'Estado do servidor',
    submitted: 'Enviado!',
    reset: 'Resetar',
    clear: 'Limpar',
    send: 'Enviar',
    sending: 'Enviando...',
    property: 'Propriedade',
    description: 'Descricao',
    option: 'Opcao',
    version: 'v0.8.0 — @fluxstack/live',
  },

  // ─── Sections ──────────────────────────────────────────────────────────────

  // Overview
  overview: {
    title: 'O que sao Live Components?',
    description:
      'Live Components sao componentes cujo estado vive no servidor. Quando o estado muda no server, ele e automaticamente sincronizado com o frontend via WebSocket. O frontend apenas renderiza o estado recebido e envia acoes de volta ao servidor.',
    cards: {
      serverState: {
        title: 'Server-Side State',
        desc: 'Estado gerenciado no servidor com sync automatico.',
      },
      realTimeSync: {
        title: 'Real-Time Sync',
        desc: 'Mudancas propagam instantaneamente via WebSocket.',
      },
      multiUserRooms: {
        title: 'Multi-User Rooms',
        desc: 'Sistema de salas para sincronizar usuarios.',
      },
    },
  },

  // Architecture
  architecture: {
    title: 'Arquitetura',
    description:
      'O fluxo de dados segue um ciclo: o frontend monta o componente via COMPONENT_MOUNT, chama acoes via CALL_ACTION, o servidor processa e envia STATE_DELTA de volta automaticamente.',
    overviewSimplified: 'Overview (Simplificado)',
    fullProtocol: 'Protocolo Completo',
    messageTypes: 'Tipos de Mensagem',
    clientToServer: 'Client \u2192 Server',
    serverToClient: 'Server \u2192 Client',
    clientMessages: [
      ['COMPONENT_MOUNT', 'Montar componente'],
      ['COMPONENT_UNMOUNT', 'Desmontar'],
      ['COMPONENT_REHYDRATE', 'Restaurar estado assinado'],
      ['CALL_ACTION', 'Chamar acao no servidor'],
      ['COMPONENT_PING', 'Heartbeat (30s)'],
      ['AUTH', 'Autenticacao'],
      ['ROOM_JOIN / ROOM_LEAVE', 'Entrar/sair de sala'],
      ['FILE_UPLOAD_*', 'Upload de arquivos'],
    ] as [string, string][],
    serverMessages: [
      ['CONNECTION_ESTABLISHED', 'Conexao aberta (connectionId)'],
      ['STATE_UPDATE', 'Estado completo (mount/rehydrate)'],
      ['STATE_DELTA', 'Delta parcial (batched)'],
      ['ACTION_RESPONSE', 'Resultado da acao (requestId)'],
      ['COMPONENT_PONG', 'Resposta heartbeat'],
      ['AUTH_RESPONSE', 'Resultado autenticacao'],
      ['ROOM_EVENT / ROOM_JOINED', 'Eventos de sala'],
      ['FILE_UPLOAD_PROGRESS', 'Progresso upload'],
    ] as [string, string][],
    batcherInfo:
      'Mensagens sao enfileiradas num batcher \u2014 multiplos setState() na mesma acao resultam em um unico STATE_DELTA combinado. O estado e persistido automaticamente no localStorage do cliente (assinado com HMAC-SHA256). Em caso de reconexao, o estado e re-hidratado via COMPONENT_REHYDRATE.',
  },

  // Packages
  packages: {
    title: 'Arquitetura de Packages',
    description:
      'Live Components sao distribuidos como packages independentes no monorepo @fluxstack/live-*. Cada package tem uma responsabilidade especifica, permitindo instalar somente o que voce precisa.',
    items: [
      { pkg: '@fluxstack/live', desc: 'Core: LiveComponent base, Room System, Auth, State Management, Connection Manager', color: 'purple' },
      { pkg: '@fluxstack/live-elysia', desc: 'Adapter para Elysia.js \u2014 integra WebSocket handler com o server Elysia', color: 'blue' },
      { pkg: '@fluxstack/live-react', desc: 'React hooks: Live.use(), $field(), $state reativo, auto-reconnect', color: 'cyan' },
      { pkg: '@fluxstack/live-client', desc: 'Client core: protocolo WebSocket, state signing, reconnect logic', color: 'emerald' },
    ],
    publicActionsInfo:
      'publicActions (obrigatorio): Toda classe Live Component deve declarar static publicActions = [\'action1\', \'action2\'] as const. Isso define explicitamente quais metodos o cliente pode chamar via WebSocket, garantindo seguranca por design.',
  },

  // Installation
  installation: {
    title: 'Instalacao',
    tip: 'Para desenvolvimento local com o monorepo, use bun link para linkar os packages diretamente do source. O Vite resolve automaticamente para o TypeScript source quando o monorepo local e detectado.',
  },

  // Framework Setup
  frameworkSetup: {
    title: 'Framework Setup',
    description: 'Escolha seu framework server-side. O client React funciona com qualquer adapter.',
    elysia: {
      autoDiscovery: 'Com auto-discovery (recomendado)',
      manualRegister: 'Com registro manual',
      firstRunWarning:
        'Primeiro run: Execute o servidor apenas com componentsPath (sem o import). O start() gera auto-generated-components.ts na pasta dos componentes. Depois, adicione o import e components: liveComponentClasses ao seu codigo.',
      whyBothInfo:
        'Por que preciso dos dois? Em dev, componentsPath descobre componentes via import() dinamico do filesystem. Mas bundlers de producao (como bun build) compilam tudo em um unico arquivo \u2014 imports dinamicos do filesystem sao perdidos e o servidor inicia com 0 componentes. O import de auto-generated-components.ts da ao bundler uma cadeia de imports estaticos para seguir, garantindo que todas as classes entrem no bundle.',
      elysiaTransportTip:
        'O ElysiaTransport usa o WebSocket nativo do Bun \u2014 sem dependencias extras. O componentsPath escaneia todos os arquivos .ts / .js da pasta e registra automaticamente qualquer classe que estenda LiveComponent (detecta via static componentName). O start() tambem gera o arquivo auto-generated-components.ts na pasta dos componentes.',
    },
    express: {
      option1: 'Opcao 1: Middleware (mais simples)',
      option2: 'Opcao 2: Factory Function',
      option3: 'Opcao 3: Manual (controle total)',
      wsInfo:
        'Express usa o package ws para WebSocket (requer Node.js). O httpServer (http.createServer) e necessario para fazer upgrade do protocolo HTTP \u2192 WS.',
    },
    fastify: {
      option1: 'Opcao 1: Plugin (recomendado)',
      option2: 'Opcao 2: Factory Function',
      option3: 'Opcao 3: Manual (controle total)',
      pluginTip:
        'O plugin live() registra @fastify/websocket automaticamente se nao estiver registrado. Acesse o LiveServer via app.liveServer apos registrar o plugin.',
    },
    react: {
      liveUseOptions: 'Opcoes do Live.use()',
      liveUseInfo:
        'Live.use() retorna um objeto reativo: $state (estado do servidor), $connected (status WS), $loading (acao em execucao), e todas as publicActions como metodos diretos.',
    },
  },

  // Getting Started
  serverComponent: {
    title: 'Primeiros Passos: Server + Client',
    description:
      'Crie o componente no servidor (app/server/live/) e monte no frontend com Live.use(). O estado do servidor fica disponivel em $state e as acoes podem ser chamadas diretamente.',
    reactiveProxyTip:
      'Reactive Proxy: Basta fazer this.count++ e o estado sincroniza automaticamente. Nao e necessario chamar setState() para propriedades individuais.',
  },

  result: {
    title: 'Resultado',
    description:
      'Com os dois componentes acima (Server + Client), o resultado e um contador funcional com estado no servidor:',
    demoExplanation:
      'Ao clicar "+", o frontend envia increment() via WebSocket. O servidor executa this.count++ e o Proxy emite um STATE_DELTA de volta, re-renderizando automaticamente.',
  },

  // State
  directAccess: {
    title: 'Gerenciamento de Estado',
    description:
      'Duas formas de atualizar o estado no servidor: acesso direto via Proxy (1 prop por vez) ou setState para batch updates (multiplas props, 1 delta).',
    directTitle: 'Acesso Direto (1 prop = 1 delta)',
    batchTitle: 'setState - Batch (N props = 1 delta)',
    performanceWarning:
      'Performance: Cada acesso direto (this.count++) emite 1 STATE_DELTA. Para 3+ propriedades, use setState() para agrupar em um unico delta.',
  },

  setValue: {
    title: 'setValue (Generico)',
    description:
      'Acao built-in que permite ao cliente setar qualquer chave sem definir uma acao customizada no servidor.',
  },

  // Forms
  fieldBinding: {
    title: '$field() - Form Binding',
    description:
      'O helper $field() vincula campos de formulario ao estado do servidor com diferentes estrategias de sincronizacao:',
    demoHint:
      'Experimente: "Nome" sincroniza ao perder foco, "Email" sincroniza 500ms apos parar de digitar:',
    nameLabel: 'Nome',
    emailLabel: 'Email',
    nameSync: '(blur)',
    emailSync: '(500ms)',
    namePlaceholder: 'Seu nome',
    emailPlaceholder: 'seu@email.com',
  },

  // Rooms
  rooms: {
    title: 'Room System (Multi-User)',
    description:
      'O sistema de Rooms permite que multiplos usuarios sincronizem estado em tempo real. Componentes na mesma sala recebem eventos uns dos outros automaticamente.',
  },

  roomEmit: {
    title: 'Emitir Eventos para a Sala',
  },

  roomListen: {
    title: 'Escutar Eventos de Outros',
  },

  roomDemo: {
    title: 'Demo: Contadores Compartilhados',
    description:
      'Os dois contadores abaixo estao na mesma sala. Incremente um e veja o outro atualizar:',
    instanceA: 'Instancia A',
    instanceB: 'Instancia B',
    openTabHint:
      'Abra esta pagina em outra aba. Ambas compartilham a sala docs-shared e sincronizam em tempo real.',
  },

  cursorsDemo: {
    title: 'Live Cursors',
    description:
      'Exemplo real de Room Events: cada usuario transmite a posicao do mouse, e todos veem os cursores dos outros em tempo real.',
    openTabHint: 'Abra em outra aba para testar.',
  },

  roomFlow: {
    title: 'Fluxo de Eventos',
  },

  // Typed Rooms
  typedRooms: {
    title: 'Typed Rooms (LiveRoom)',
    description:
      'LiveRoom permite definir salas tipadas com estado compartilhado, eventos tipados e metadados privados. O codec binario (msgpack) e usado automaticamente \u2014 sem configuracao necessaria.',
    defineRoom: 'Server: Definir uma sala tipada',
    useInComponent: 'Server: Usar sala tipada no componente',
    registerRooms: 'Server: Registrar salas no LiveServer',
    lifecycleInfo:
      'Lifecycle hooks: onCreate() roda antes do primeiro onJoin(). Se onJoin() lanca excecao, o join e rejeitado automaticamente. onDestroy() e awaited e pode retornar false para cancelar a destruicao.',
    binaryProtocol: 'Binary Protocol',
    binaryProtocolDesc:
      'Room events e state updates sao serializados automaticamente com msgpack (zero dependencias npm). O wire format:',
    customCodec: 'Custom Codec',
  },

  // Server Tasks
  serverTasks: {
    title: 'Server Tasks (Relogio)',
    description:
      'O servidor pode executar tarefas em background usando setInterval ou timers. O estado atualiza automaticamente no frontend via WebSocket. Exemplo: um relogio que roda no servidor e envia a hora a cada segundo.',
    cleanupWarning:
      'Cleanup obrigatorio: Sempre limpe timers/intervals no destroy(). Sem isso, o interval continua rodando mesmo apos o usuario desconectar, causando memory leak no servidor.',
  },

  // Lifecycle
  lifecycle: {
    title: 'Ciclo de Vida',
    steps: [
      { n: '1', t: 'Conexao', d: 'Live.use() abre WebSocket. Server envia CONNECTION_ESTABLISHED com connectionId.' },
      { n: '2', t: 'Montagem', d: 'Client envia COMPONENT_MOUNT. Server cria instancia, valida auth, roda onMount(), assina estado e envia STATE_UPDATE.' },
      { n: '3', t: 'Ativo', d: 'Client envia CALL_ACTION com requestId. Server valida (auth \u2192 Zod \u2192 rate limit), executa, envia ACTION_RESPONSE + STATE_DELTA (batched).' },
      { n: '4', t: 'Heartbeat', d: 'A cada 30s o client envia COMPONENT_PING. Server responde COMPONENT_PONG. Se falhar, client tenta reconectar.' },
      { n: '5', t: 'Reconexao', d: 'Client envia COMPONENT_REHYDRATE com estado assinado. Server valida HMAC-SHA256 + idade (24h max) e restaura ou rejeita.' },
      { n: '6', t: 'Destruicao', d: 'Client envia COMPONENT_UNMOUNT. Server chama destroy() para cleanup (salas, timers, subscriptions).' },
    ],
  },

  // Constructor
  constructor: {
    title: 'Constructor & Destroy',
    tip: 'Se o componente nao precisa de eventos de sala ou logica customizada, o constructor pode ser omitido. A classe base faz o merge automaticamente.',
  },

  // State Signing
  stateSigning: {
    title: 'Assinatura de Estado',
    description:
      'O estado de cada componente e assinado com HMAC-SHA256 antes de ser persistido no localStorage do cliente. Isso garante que o estado nao pode ser adulterado \u2014 se alguem modificar o JSON no navegador, a assinatura invalida e o servidor rejeita o estado.',
    cards: {
      hmac: {
        title: 'HMAC-SHA256',
        desc: 'Cada estado e assinado com uma chave secreta do servidor. Impossivel falsificar sem a chave.',
      },
      keyRotation: {
        title: 'Key Rotation',
        desc: 'A chave rotaciona automaticamente a cada 7 dias. Chaves antigas sao mantidas para validar estados recentes.',
      },
      expiration: {
        title: 'Expiracao 24h',
        desc: 'Estados assinados expiram apos 24 horas. Reconexoes apos esse prazo iniciam do zero.',
      },
    },
    localStorageTitle: 'O que e salvo no localStorage?',
    validationFlowTitle: 'Fluxo de validacao no servidor',
    validationSteps: [
      { n: '1', t: 'Idade', d: 'Rejeita se o estado tem mais de 24 horas.' },
      { n: '2', t: 'Chave', d: 'Identifica qual chave assinou (keyId). Suporta rotacao \u2014 mantem ultimas 5 chaves.' },
      { n: '3', t: 'HMAC', d: 'Recalcula a assinatura e compara com constant-time equals (previne timing attacks).' },
      { n: '4', t: 'Resultado', d: 'Valido \u2192 restaura estado. Invalido \u2192 descarta e monta componente do zero.' },
    ],
    persistStateTitle: 'Controle via persistState',
    persistStateTip:
      'Use persistState: false para componentes que nao faz sentido restaurar, como relogios, cursores ou dados que mudam muito rapido.',
  },

  // Cluster
  clusterOverview: {
    title: 'Horizontal Scaling (Cluster)',
    description:
      'Quando voce roda multiplas instancias do servidor atras de um load balancer, singletons precisam de coordenacao \u2014 apenas um servidor deve possuir a instancia real, e os outros devem atuar como proxies transparentes. O cluster adapter resolve isso automaticamente.',
    cards: {
      singletonOwnership: {
        title: 'Singleton Ownership',
        desc: 'Claim atomico via Redis SET NX EX. Primeiro servidor ganha, outros criam proxies transparentes.',
      },
      actionForwarding: {
        title: 'Action Forwarding',
        desc: 'Acoes em proxies sao encaminhadas ao owner via Redis pub/sub. Resultado retorna ao cliente original.',
      },
      failover: {
        title: 'Failover Automatico',
        desc: 'Se o owner crashar, o claim expira (TTL). Proximo servidor assume e recupera estado do Redis.',
      },
    },
    multiServerArch: 'Arquitetura Multi-Servidor',
    communicationFlow: 'Fluxo de Comunicacao',
    zeroChangesInfo:
      'Zero mudancas no codigo: Componentes e clientes nao precisam saber sobre o cluster. O adapter funciona como uma camada transparente \u2014 basta adicionar a opcao cluster no LiveServer.',
  },

  clusterSetup: {
    title: 'Setup com Redis',
    description:
      'O RedisClusterAdapter usa ioredis para coordenacao via Redis. Basta instalar e configurar:',
    clusterOnly: 'Apenas Cluster (Singletons)',
    clusterAndRooms: 'Cluster + Room Scaling',
    subscriberTip:
      'O RedisClusterAdapter cria automaticamente uma conexao subscriber duplicada para pub/sub (ioredis exige conexoes separadas para subscribe). Voce pode passar uma instancia customizada via subscriber option.',
  },

  clusterKeys: {
    title: 'Redis Keys & Configuracao',
    redisKeysTitle: 'Chaves Redis',
    tableHeaders: {
      keyPattern: 'Key Pattern',
      ttl: 'TTL',
      description: 'Descricao',
    },
    keys: [
      ['singleton:{name}', '30s', 'Claim de ownership (SET NX atomico)'],
      ['singleton-state:{name}', '1h', 'Espelho de estado (sobrevive crash)'],
      ['state:{componentId}', '1h', 'Snapshot de estado por componente'],
      ['delta (channel)', '-', 'Pub/sub de state deltas (global)'],
      ['actions:{instanceId} (channel)', '-', 'Action forwarding (por instancia)'],
    ] as [string, string, string][],
    configTitle: 'Opcoes de Configuracao',
    ttlWarning:
      'singletonTtl deve ser maior que heartbeatInterval. Se o heartbeat nao conseguir renovar o claim antes do TTL expirar, outro servidor pode assumir ownership indevidamente. O padrao (30s TTL, 10s heartbeat) da 3 tentativas de renovacao.',
  },

  clusterFailover: {
    title: 'Failover & Split-Brain Protection',
    description:
      'O cluster adapter implementa 3 camadas de protecao contra split-brain e garante recuperacao automatica em caso de crash do owner.',
    ownerCrashedScenario: 'Cenario: Owner Crashou',
    protectionLayersTitle: '3 Camadas de Protecao',
    protectionLayers: [
      {
        n: '1',
        t: 'Action Guard',
        d: 'Antes de executar uma acao encaminhada, o owner verifica no Redis se ainda possui o claim. Se perdeu ownership, rejeita com OWNERSHIP_LOST.',
      },
      {
        n: '2',
        t: 'Heartbeat Verification',
        d: 'A cada 10s, o owner faz GET no Redis para verificar se o claim ainda e dele antes de renovar (EXPIRE). Se outro servidor assumiu, detecta imediatamente.',
      },
      {
        n: '3',
        t: 'Ownership Lost Callback',
        d: 'Quando split-brain e detectado, o adapter notifica o ComponentRegistry. O singleton local e destruido, estado final salvo, e clientes recebem erro OWNERSHIP_LOST.',
      },
    ],
    heartbeatFlowTitle: 'Fluxo de Heartbeat',
    mirroredStateInfo:
      'Estado espelhado: O estado e salvo no Redis com a chave singleton-state:{{name}} (TTL 1h), independente do claim (TTL 30s). Isso garante que mesmo apos o crash + expiracao do claim, o proximo owner pode recuperar o ultimo estado conhecido.',
  },

  clusterCustom: {
    title: 'Custom Adapter',
    description:
      'Implemente a interface IClusterAdapter para usar um backend diferente (ex: NATS, Kafka, etcd):',
    usingTitle: 'Usando o custom adapter',
    typesTip:
      'Os tipos IClusterAdapter, ClusterActionRequest, ClusterActionResponse e ClusterDeltaHandler sao exportados diretamente de @fluxstack/live. Nao e necessario importar do package Redis.',
  },

  // Client API
  clientApi: {
    title: 'Client API',
    properties: [
      ['$state', 'Objeto reativo com o estado do servidor'],
      ['$connected', 'Boolean - WebSocket conectado'],
      ['$loading', 'Boolean - acao em execucao'],
      ['$field(key, opts)', 'Binding de campo (blur/change/debounce)'],
      ['$sync()', 'Forca sync do estado local com o servidor'],
      ['action()', 'Chama acao definida no servidor'],
      ['setValue({ key, value })', 'Seta qualquer chave do estado'],
    ] as [string, string][],
  },

  // Server API
  serverApi: {
    title: 'Server API',
    properties: [
      ['static publicActions', 'Lista de acoes que o cliente pode chamar'],
      ['static defaultState', 'Estado inicial do componente'],
      ['this.prop', 'Acesso direto via Proxy (auto-sync)'],
      ['this.state.prop', 'Acesso via state object (Proxy)'],
      ['this.setState(obj)', 'Batch update - 1 delta para N props'],
      ['this.setState(fn)', 'Update funcional (estado anterior)'],
      ['this.$room(id).join()', 'Entrar em uma sala'],
      ['this.$room(id).leave()', 'Sair de uma sala'],
      ['this.$room(id).emit()', 'Emitir evento (exceto self)'],
      ['this.$room(id).on()', 'Escutar eventos de outros'],
      ['this.$rooms', 'Lista de salas do componente'],
      ['this.destroy()', 'Cleanup ao desconectar'],
    ] as [string, string][],
    liveServerOptionsTitle: 'LiveServer Options',
    liveServerOptions: [
      ['transport', 'Transport adapter (Elysia, Express ou Fastify) \u2014 obrigatorio'],
      ['componentsPath', 'Pasta para auto-discovery (gera auto-generated-components.ts)'],
      ['components', 'Array de classes LiveComponent para registro estatico (prod builds)'],
      ['wsPath', 'Endpoint WebSocket (padrao: /api/live/ws)'],
      ['httpPrefix', 'Prefixo das rotas HTTP de monitoramento'],
      ['debug', 'Ativa logs detalhados de discovery e mensagens'],
      ['rooms', 'Array de classes LiveRoom para registrar'],
      ['cluster', 'IClusterAdapter para scaling horizontal (singletons)'],
      ['roomPubSub', 'IRoomPubSubAdapter para rooms cross-instance'],
      ['allowedOrigins', 'Lista de origens permitidas (CSRF)'],
      ['rateLimitMaxTokens', 'Tokens maximos do rate limiter (padrao: 100)'],
      ['rateLimitRefillRate', 'Tokens recarregados por segundo (padrao: 10)'],
    ] as [string, string][],
  },

  // Rules
  rules: {
    title: 'Regras e Boas Praticas',
    always: 'SEMPRE',
    never: 'NUNCA',
    alwaysRules: [
      ['static componentName', 'igual ao nome da classe'],
      ['static publicActions', 'lista de acoes disponiveis ao cliente'],
      ['static defaultState', 'dentro da classe'],
      ['declare', 'para propriedades de state'],
      ['super.destroy()', 'ao sobrescrever destroy'],
      ['setState()', 'para batch (3+ props)'],
      ['JSON-safe', 'manter estado serializavel'],
    ] as [string, string][],
    neverRules: [
      'Exportar defaultState separado da classe',
      'Criar constructor so para chamar super()',
      'Esquecer static componentName',
      'Armazenar Functions/Dates no state',
      'Usar nomes reservados (id, state, ws, $room)',
      'Emitir eventos sem subscrever primeiro',
    ],
    setStateVsDirectTitle: 'setState vs Acesso Direto',
    comparisonHeaders: {
      scenario: 'Cenario',
      method: 'Metodo',
      deltas: 'Deltas',
    },
    comparison: [
      { scenario: '1 propriedade', method: 'this.count++', deltas: '1' },
      { scenario: '2-3 propriedades', method: 'setState({...})', deltas: '1' },
      { scenario: 'Estado anterior', method: 'setState(fn)', deltas: '1' },
    ],
  },

  // Footer
  footer: {
    version: '@fluxstack/live v0.8.0',
    demos: 'Veja demos interativas completas: Counter, Form, Chat, Room Chat, Auth, Upload.',
  },

  // Code block titles
  codeTitle: {
    installation: 'Instalacao',
    terminal: 'Terminal',
    importsServerVsClient: 'Imports \u2014 Server vs Client',
    clientConnectRoom: 'Client: Conectar a uma sala',
    serverEmitEvents: 'Server: Emitir eventos',
    serverListenEvents: 'Server: Escutar eventos',
    signedStateStructure: 'Estrutura do estado assinado',
    wireFormat: 'Wire format',
    jsonInsteadMsgpack: 'JSON ao inves de msgpack',
    completeExample: 'Exemplo completo',
    redisClusterAdapterOptions: 'RedisClusterAdapterOptions',
    customAdapter: 'custom-adapter.ts',
    usingCustomAdapter: 'Usando o custom adapter',
    clusterAdapter: 'server.ts \u2014 Cluster adapter',
    fullSetup: 'server.ts \u2014 Setup completo',
    autoDiscovery: 'server.ts \u2014 Auto-discovery',
    manualRegister: 'server.ts \u2014 Registro manual',
    middleware: 'server.ts \u2014 Middleware',
    factory: 'server.ts \u2014 Factory',
    manual: 'server.ts \u2014 Manual',
    plugin: 'server.ts \u2014 Plugin',
    defineTypedRoom: 'Server: Definir uma sala tipada',
    useTypedRoom: 'Server: Usar sala tipada no componente',
    registerRooms: 'Server: Registrar salas no LiveServer',
  },

  // Interactive demo labels
  interactiveDemo: {
    counterDemoExplanation:
      'Ao clicar "+", o frontend envia increment() via WebSocket. O servidor executa this.count++ e o Proxy emite um STATE_DELTA de volta, re-renderizando automaticamente.',
    sharedDemoHint:
      'Abra esta pagina em outra aba. Ambas compartilham a sala docs-shared e sincronizam em tempo real.',
    formName: 'Nome',
    formEmail: 'Email',
  },
} as const
