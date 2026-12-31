'use client'
import { useCallback, useSyncExternalStore } from 'react'
import type { Locale } from './types'
import { pt } from './translations/pt'
import { en } from './translations/en'

// ─── Translation map ─────────────────────────────────────────────────────────

const translations: Record<Locale, typeof pt> = { pt, en: en as unknown as typeof pt }

// ─── Deep key path utility ───────────────────────────────────────────────────

type NestedKeyOf<T, Prefix extends string = ''> = T extends object
  ? {
      [K in keyof T & string]: T[K] extends object
        ? T[K] extends readonly unknown[]
          ? `${Prefix}${K}`
          : NestedKeyOf<T[K], `${Prefix}${K}.`> | `${Prefix}${K}`
        : `${Prefix}${K}`
    }[keyof T & string]
  : never

export type TranslationKey = NestedKeyOf<typeof pt>

// ─── Helper: resolve nested key ──────────────────────────────────────────────

function getNestedValue(obj: Record<string, unknown>, path: string): unknown {
  return path.split('.').reduce<unknown>((acc, key) => {
    if (acc && typeof acc === 'object' && key in (acc as Record<string, unknown>)) {
      return (acc as Record<string, unknown>)[key]
    }
    return path // fallback: return the key itself
  }, obj)
}

// ─── Escolha do idioma ───────────────────────────────────────────────────────

// O HTML do servidor é igual para todos e sai em português. No navegador vale a escolha guardada ou o idioma
// dele, lidos só depois de a página ficar interativa.
const listeners = new Set<() => void>()

function currentLocale(): Locale {
  try {
    const stored = localStorage.getItem('locale')
    if (stored === 'pt' || stored === 'en') return stored
  } catch {
    // localStorage unavailable
  }
  return navigator.language.startsWith('pt') ? 'pt' : 'en'
}

function setLocale(locale: Locale): void {
  try {
    localStorage.setItem('locale', locale)
  } catch {
    // localStorage unavailable
  }
  for (const notify of listeners) notify()
}

function subscribe(notify: () => void): () => void {
  listeners.add(notify)
  return () => listeners.delete(notify)
}

export function useLocale() {
  const locale = useSyncExternalStore(subscribe, currentLocale, (): Locale => 'pt')
  const t = useCallback(
    (key: TranslationKey): string => {
      const value = getNestedValue(translations[locale] as unknown as Record<string, unknown>, key)
      return typeof value === 'string' ? value : key
    },
    [locale],
  )
  return { locale, setLocale, t, translations: translations[locale] }
}
