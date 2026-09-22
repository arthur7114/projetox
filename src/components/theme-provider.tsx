/* eslint-disable react-refresh/only-export-components */
import * as React from "react"

/**
 * Tema da aplicação. **Claro é o único tema decidido** (CLAUDE.md › não decidido: dark mode): o
 * arquivo do template do Rhea vinha com um `keydown` global que trocava o tema na tecla "d" solta —
 * colidia com o acorde `g d` da PD-025, gravava no `localStorage` e não tinha volta pela interface,
 * deixando o produto no escuro cru do template (critique geral · 2026-09-22). O atalho saiu; o
 * `setTheme` continua aqui para o dia em que o tema escuro for desenhado e ganhar controle próprio.
 */
type Theme = "dark" | "light" | "system"
type ResolvedTheme = "dark" | "light"

type ThemeProviderProps = {
  children: React.ReactNode
  defaultTheme?: Theme
  storageKey?: string
  disableTransitionOnChange?: boolean
}

type ThemeProviderState = {
  theme: Theme
  setTheme: (theme: Theme) => void
}

const COLOR_SCHEME_QUERY = "(prefers-color-scheme: dark)"
const THEME_VALUES: Theme[] = ["dark", "light", "system"]

const ThemeProviderContext = React.createContext<ThemeProviderState | undefined>(undefined)

function isTheme(value: string | null): value is Theme {
  if (value === null) return false
  return THEME_VALUES.includes(value as Theme)
}

function getSystemTheme(): ResolvedTheme {
  return window.matchMedia(COLOR_SCHEME_QUERY).matches ? "dark" : "light"
}

function disableTransitionsTemporarily() {
  const style = document.createElement("style")
  style.appendChild(document.createTextNode("*,*::before,*::after{-webkit-transition:none!important;transition:none!important}"))
  document.head.appendChild(style)

  return () => {
    window.getComputedStyle(document.body)
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        style.remove()
      })
    })
  }
}

export function ThemeProvider({ children, defaultTheme = "light", storageKey = "theme", disableTransitionOnChange = true, ...props }: ThemeProviderProps) {
  const [theme, setThemeState] = React.useState<Theme>(() => {
    // Só o tema decidido vale. Um "dark" gravado por engano (ou por uma versão anterior) é descartado
    // em vez de sobreviver para sempre no navegador de quem já abriu o produto.
    if (defaultTheme !== "system") return defaultTheme
    const stored = localStorage.getItem(storageKey)
    return isTheme(stored) ? stored : defaultTheme
  })

  const setTheme = React.useCallback(
    (nextTheme: Theme) => {
      localStorage.setItem(storageKey, nextTheme)
      setThemeState(nextTheme)
    },
    [storageKey]
  )

  const applyTheme = React.useCallback(
    (nextTheme: Theme) => {
      const root = document.documentElement
      const resolvedTheme = nextTheme === "system" ? getSystemTheme() : nextTheme
      const restoreTransitions = disableTransitionOnChange ? disableTransitionsTemporarily() : null

      root.classList.remove("light", "dark")
      root.classList.add(resolvedTheme)

      if (restoreTransitions) restoreTransitions()
    },
    [disableTransitionOnChange]
  )

  React.useEffect(() => {
    applyTheme(theme)

    if (theme !== "system") return undefined

    const mediaQuery = window.matchMedia(COLOR_SCHEME_QUERY)
    const handleChange = () => applyTheme("system")
    mediaQuery.addEventListener("change", handleChange)
    return () => mediaQuery.removeEventListener("change", handleChange)
  }, [theme, applyTheme])

  // Limpa um "dark" antigo do armazenamento: quem trocou o tema sem querer volta ao produto que conhece.
  React.useEffect(() => {
    if (defaultTheme === "system") return
    try {
      if (localStorage.getItem(storageKey) !== null) localStorage.removeItem(storageKey)
    } catch {
      /* sem armazenamento, o tema já é o do provider */
    }
  }, [defaultTheme, storageKey])

  const value = React.useMemo(() => ({ theme, setTheme }), [theme, setTheme])

  return (
    <ThemeProviderContext.Provider value={value} {...props}>
      {children}
    </ThemeProviderContext.Provider>
  )
}

export function useTheme() {
  const context = React.useContext(ThemeProviderContext)
  if (context === undefined) throw new Error("useTheme precisa do ThemeProvider")
  return context
}
