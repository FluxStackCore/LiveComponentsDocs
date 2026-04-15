import { createContext, useContext, useState, useCallback, useMemo, type ReactNode } from 'react'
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

// ─── Context ─────────────────────────────────────────────────────────────────

interface LocaleContextValue {
  locale: Locale
  setLocale: (locale: Locale) => void
  t: (key: TranslationKey) => string
  translations: typeof pt
}

const LocaleContext = createContext<LocaleContextValue | null>(null)

// ─── Detect browser language ─────────────────────────────────────────────────

function detectLocale(): Locale {
  try {
    const stored = localStorage.getItem('locale') as Locale | null
    if (stored === 'pt' || stored === 'en') return stored
  } catch {
    // localStorage unavailable
  }
  if (typeof navigator !== 'undefined' && navigator.language.startsWith('pt')) {
    return 'pt'
  }
  return 'en'
}

// ─── Provider ────────────────────────────────────────────────────────────────

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(detectLocale)

  const setLocale = useCallback((newLocale: Locale) => {
    setLocaleState(newLocale)
    try {
      localStorage.setItem('locale', newLocale)
    } catch {
      // localStorage unavailable
    }
  }, [])

  const t = useCallback(
    (key: TranslationKey): string => {
      const value = getNestedValue(translations[locale] as unknown as Record<string, unknown>, key)
      if (typeof value === 'string') return value
      return key
    },
    [locale],
  )

  const value = useMemo<LocaleContextValue>(
    () => ({
      locale,
      setLocale,
      t,
      translations: translations[locale],
    }),
    [locale, setLocale, t],
  )

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>
}

// ─── Hook ────────────────────────────────────────────────────────────────────

export function useLocale(): LocaleContextValue {
  const ctx = useContext(LocaleContext)
  if (!ctx) {
    throw new Error('useLocale must be used within a LocaleProvider')
  }
  return ctx
}
