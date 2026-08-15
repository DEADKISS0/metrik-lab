'use client'

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { ThemeProvider as NextThemesProvider } from 'next-themes'
import type { Locale } from '@/i18n/translations'
import { translations } from '@/i18n/translations'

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
  const [locale, setLocaleState] = useState<Locale>('es')

  useEffect(() => {
    const saved = localStorage.getItem('metrik-locale') as Locale | null
    if (saved) setLocaleState(saved)
  }, [])

  const setLocale = (l: Locale) => {
    setLocaleState(l)
    localStorage.setItem('metrik-locale', l)
    document.documentElement.lang = l
  }

  const t = translations[locale]

  return (
    <AppContext.Provider value={{ locale, setLocale, t }}>
      <NextThemesProvider
        attribute="class"
        defaultTheme="dark"
        themes={['light', 'dark', 'black']}
        enableSystem={false}
      >
        {children}
      </NextThemesProvider>
    </AppContext.Provider>
  )
}

export const useApp = () => useContext(AppContext)
