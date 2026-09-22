import { useEffect, useState, type Dispatch, type SetStateAction } from "react"

/**
 * Persistência do protótipo no navegador (PD-035). O que a pessoa faz — decisões, metas, relatórios,
 * rotinas, conversas, conexões, notificações lidas — sobrevive a recarregar a página; antes um F5
 * desfazia a sessão de teste inteira (usability-review U15).
 *
 * Não é backend nem estado compartilhado: vale para este navegador. "Restaurar dados de exemplo"
 * (Configurações) apaga tudo que tem o prefixo e volta ao seed. A versão no prefixo muda quando o
 * formato do seed muda, para um estado antigo nunca ler um seed novo pela metade.
 */
const PREFIX = "growthco:v1:"

export function loadState<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(PREFIX + key)
    return raw === null ? fallback : (JSON.parse(raw) as T)
  } catch {
    return fallback
  }
}

export function saveState<T>(key: string, value: T) {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value))
  } catch {
    /* sem armazenamento (janela privada, cota): segue em memória, como antes */
  }
}

/** Apaga tudo o que o protótipo guardou (preferências de interface, como a visão do Início, ficam). */
export function clearState() {
  try {
    Object.keys(localStorage)
      .filter((k) => k.startsWith(PREFIX))
      .forEach((k) => localStorage.removeItem(k))
  } catch {
    /* nada a apagar */
  }
}

/** `useState` que lê e grava no navegador. `initial` só vale quando não há nada guardado. */
export function usePersistentState<T>(key: string, initial: T | (() => T)): [T, Dispatch<SetStateAction<T>>] {
  const [value, setValue] = useState<T>(() => loadState(key, typeof initial === "function" ? (initial as () => T)() : initial))
  useEffect(() => {
    saveState(key, value)
  }, [key, value])
  return [value, setValue]
}
