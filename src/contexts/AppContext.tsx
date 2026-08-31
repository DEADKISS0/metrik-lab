'use client'

import { createContext, useContext, useEffect, useSyncExternalStore, type ReactNode } from 'react'
import { ThemeProvider as NextThemesProvider } from 'next-themes'
import type { Locale } from '@/i18n/translations'
import { translations } from '@/i18n/translations'

const LOCALE_KEY = 'metrik-locale'

const localeListeners = new Set<() => void>()

function subscribeLocale(callback: () => void) {
  localeListeners.add(callback)
  return () => localeListeners.delete(callback)
}

function getLocaleSnapshot(): Locale {
  // En el servidor devuelve el default. En el navegador lee localStorage.
  if (typeof window === 'undefined') return 'es'
  return localStorage.getItem(LOCALE_KEY) === 'en' ? 'en' : 'es'
}

function readLocale(): Locale {
  return getLocaleSnapshot()
}

interface AppState {
  locale: Locale
  setLocale: (l: Locale) => void
  t: typeof translations['es']
}

const AppContext = createContext<AppState>({
  locale: 'es',
  setLocale: () => {},
  t: translations['es'],
})

export function AppProvider({ children }: { children: ReactNode }) {
  // Usamos useSyncExternalStore para leer el locale persistido desde localStorage
  // sin un setState en el effect: el snapshot devuelve el mismo valor en SSR y en el
  // primer render del cliente (evita hydration mismatch) y `setLocale` notifica a la
  // tienda, que propaga el cambio a cada consumidor sin re-renderes en cascada.
  const locale = useSyncExternalStore<Locale>(
    subscribeLocale,
    readLocale,
    () => 'es'
  )

  const setLocale = (l: Locale) => {
    localStorage.setItem(LOCALE_KEY, l)
    document.documentElement.lang = l
    localeListeners.forEach((cb) => cb())
  }

  useEffect(() => {
    document.documentElement.lang = locale
  }, [locale])

  const t = translations[locale]

  return (
    <AppContext.Provider value={{ locale, setLocale, t }}>
      <NextThemesProvider
        attribute="class"
        defaultTheme="dark"
        enableSystem
      >
        {children}
      </NextThemesProvider>
    </AppContext.Provider>
  )
}

export const useApp = () => useContext(AppContext)
