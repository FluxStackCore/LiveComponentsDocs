'use client'

/** Os dois botões vão no HTML; o CSS mostra só o que serve ao tema da tela. */
export function Tema({ claro, escuro }: { claro: string; escuro: string }) {
  function usar(tema: 'claro' | 'escuro') {
    document.documentElement.dataset.tema = tema
    localStorage.setItem('tema', tema)
  }
  return (
    <span className="tema">
      <button type="button" className="so-no-claro" aria-label={escuro} title={escuro} onClick={() => usar('escuro')}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z" />
        </svg>
      </button>
      <button type="button" className="so-no-escuro" aria-label={claro} title={claro} onClick={() => usar('claro')}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="4.5" />
          <path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2" />
        </svg>
      </button>
    </span>
  )
}
