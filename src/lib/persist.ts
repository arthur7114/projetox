import { useEffect, useState, type Dispatch, type SetStateAction } from "react"

import { empresaAberta } from "@/lib/conta/empresa-aberta"

/**
 * Preferências de interface guardadas neste navegador (PD-087): submenu fechado, visão escolhida, favoritos, rascunho.
 * Dado de negócio (metas, decisões, conversas, relatórios, conexões, créditos) fica no banco, nunca aqui.
 *
 * `empresa`: uma cópia por empresa aberta (chave com o id do banco) · `pessoa`: uma só, a mesma em todas as empresas.
 */
const PREFIX = "growthco:v4:"

export type Scope = "empresa" | "pessoa"

const keyOf = (key: string, scope: Scope, empresa?: string) => (scope === "pessoa" ? PREFIX + key : `${PREFIX}real:${empresa ?? empresaAberta?.id ?? "sem-empresa"}:${key}`)

// O estado das empresas de exemplo (Norte e Clínica Aurora) e o de negócio que o protótipo guardava saem uma vez, na
// carga: não há mais exemplos (PD-087) e nada daquilo volta a ser lido.
;(function limpar() {
  try {
    Object.keys(localStorage)
      .filter((k) => /^growthco:v[1-3]:/.test(k) || k.startsWith(`${PREFIX}norte:`) || k.startsWith(`${PREFIX}aurora:`))
      .forEach((k) => localStorage.removeItem(k))
  } catch {
    /* sem armazenamento não há o que limpar */
  }
})()

export function loadState<T>(key: string, fallback: T, scope: Scope = "empresa", empresa?: string): T {
  try {
    const raw = localStorage.getItem(keyOf(key, scope, empresa))
    return raw === null ? fallback : (JSON.parse(raw) as T)
  } catch {
    return fallback
  }
}

export function saveState<T>(key: string, value: T, scope: Scope = "empresa") {
  try {
    localStorage.setItem(keyOf(key, scope), JSON.stringify(value))
  } catch {
    /* sem armazenamento (janela privada, cota): segue em memória, como antes */
  }
}

/** `useState` que lê e grava no navegador. `initial` só vale quando não há nada guardado. */
export function usePersistentState<T>(key: string, initial: T | (() => T), scope: Scope = "empresa"): [T, Dispatch<SetStateAction<T>>] {
  const [value, setValue] = useState<T>(() => loadState(key, typeof initial === "function" ? (initial as () => T)() : initial, scope))
  useEffect(() => {
    saveState(key, value, scope)
  }, [key, value, scope])
  return [value, setValue]
}
