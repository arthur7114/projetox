import { useEffect, useState, type Dispatch, type SetStateAction } from "react"

import { activeCompanyId, COMPANIES, COMPANY_KEY, CONTA_KEY, empresaReal, type CompanyId } from "@/mocks/companies"

/**
 * Persistência do protótipo no navegador (PD-036). O que a pessoa faz — decisões, metas, relatórios,
 * rotinas, conversas, conexões, notificações lidas — sobrevive a recarregar a página; antes um F5
 * desfazia a sessão de teste inteira (usability-review U15).
 *
 * Com duas empresas (PD-042) o estado é **da empresa** por padrão: a chave leva o id dela, e decidir um
 * achado da Norte não mexe na Clínica Aurora. Pedidos de serviço e dashboards personalizados também. O que é
 * **da pessoa** (progresso em Formações, documentos baixados, preferências de notificação, submenus fechados,
 * visões do Início) não
 * leva empresa e acompanha a pessoa nas duas.
 *
 * Não é backend nem estado compartilhado: vale para este navegador. "Restaurar dados de exemplo"
 * (Configurações) apaga tudo que tem o prefixo e volta ao seed. A versão no prefixo muda quando o
 * formato do seed muda, para um estado antigo nunca ler um seed novo pela metade.
 */
const PREFIX = "growthco:v4:"
// v2 (2026-09-23): os textos do seed mudaram por inteiro (PD-046) e as datas passaram a "19 set". O estado v1
// guardava os rótulos antigos ("PDF · e-mail", "Norte Meta · 1123", "Set 01–30") e misturaria os dois; é apagado.
// v3 (2026-09-23): a Norte passa a falar conversões e CPA (PD-048), os perfis viram Administrador e Membro e os
// playbooks viram processo (PD-050). Metas "CPL" e pessoas "Proprietário" guardadas no v2 misturariam os dois.
// v4 (2026-09-26): revisão de 24/09 (PD-065..074). Rotinas ganham WhatsApp, relatórios ganham período e o Resumo do dia,
// os playbooks viram documentos e entram CRM, MQL, dashboards personalizados e pedidos de serviço.
const OBSOLETOS = ["growthco:v1:", "growthco:v2:", "growthco:v3:"]

/** `empresa`: uma cópia por empresa · `pessoa`: uma só, a mesma nas duas empresas. */
export type Scope = "empresa" | "pessoa"

// Empresa real aberta (PD-078): o que é "da empresa" vai para uma chave dela, `real:<id>:`, e não se mistura com os
// exemplos (os módulos do seed seguem lendo a Norte por baixo).
const empresaDaChave = empresaReal ? `real:${empresaReal.id}` : activeCompanyId
const keyOf = (key: string, scope: Scope, company?: CompanyId) => (scope === "pessoa" ? PREFIX + key : `${PREFIX}${company ?? empresaDaChave}:${key}`)

// Antes da segunda empresa o estado não levava empresa: o que já estava guardado era da Norte. Move uma
// vez, na carga, para quem testava o protótipo não perder decisões, metas e conversas.
// Toda chave de escopo "pessoa" precisa estar aqui: fora da lista, a migração a moveria para a Norte a cada carga.
// `plano:` (pedidos de adicional) ficou de fora em PD-053 e se perdia ao recarregar; `creditos:` é o saldo (PD-057);
// `agentes:favoritos` são os favoritos do Marketing OS (PD-058); `inicio:` são as visões escolhidas no Início (PD-067).
// `real:` é o estado das empresas reais e `conta` a última /api/eu (PD-078): nenhum dos dois é da Norte.
const PERSON_KEYS = [/^aprender:/, /^notificacoes:preferencias$/, /^menu:/, /^plano:/, /^creditos:/, /^agentes:favoritos$/, /^inicio:/, /^real:/, /^conta$/]
;(function migrate() {
  try {
    Object.keys(localStorage)
      .filter((k) => OBSOLETOS.some((p) => k.startsWith(p)))
      .forEach((k) => localStorage.removeItem(k))
    const empresas = COMPANIES.map((c) => `${PREFIX}${c.id}:`)
    Object.keys(localStorage)
      .filter((k) => k.startsWith(PREFIX) && k !== COMPANY_KEY && !empresas.some((e) => k.startsWith(e)))
      .map((k) => k.slice(PREFIX.length))
      .filter((k) => !PERSON_KEYS.some((r) => r.test(k)))
      .forEach((k) => {
        const legacy = PREFIX + k
        const alvo = `${PREFIX}norte:${k}`
        if (localStorage.getItem(alvo) === null) localStorage.setItem(alvo, localStorage.getItem(legacy) ?? "null")
        localStorage.removeItem(legacy)
      })
  } catch {
    /* sem armazenamento não há o que migrar */
  }
})()

export function loadState<T>(key: string, fallback: T, scope: Scope = "empresa", company?: CompanyId): T {
  try {
    const raw = localStorage.getItem(keyOf(key, scope, company))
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

/**
 * Apaga tudo o que o protótipo guardou, das duas empresas e da pessoa (a visão lembrada do Início fica). O que é de
 * empresa real e a conta guardada ficam: "Restaurar dados de exemplo" só mexe nos exemplos (PD-078).
 */
export function clearState() {
  try {
    Object.keys(localStorage)
      .filter((k) => k.startsWith(PREFIX) && !k.startsWith(`${PREFIX}real:`) && k !== CONTA_KEY)
      .forEach((k) => localStorage.removeItem(k))
  } catch {
    /* nada a apagar */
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
