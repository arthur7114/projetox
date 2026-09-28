import type { CompanyId } from "@/mocks/companies"
import type { DashboardSpec } from "@/mocks/dashboards"

/**
 * Link só de leitura (PD-070 · contrato 16.3): o endereço carrega a empresa e as peças do dashboard, então abre em
 * qualquer navegador sem backend. Os números vêm do seed da empresa do link, não do que estiver aberto no navegador
 * de quem recebe (`mocks/companies.ts` lê a empresa do link na carga).
 */
export type SharedPayload = { c: CompanyId; d: DashboardSpec; by: string; at: string }

const toBase64Url = (s: string) => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")
const fromBase64Url = (s: string) => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0)))

export const encodeShare = (p: SharedPayload) => toBase64Url(JSON.stringify(p))
export function decodeShare(token: string | undefined): SharedPayload | null {
  if (!token) return null
  try {
    const p = JSON.parse(fromBase64Url(token)) as SharedPayload
    return p && p.c && p.d && Array.isArray(p.d.widgets) ? p : null
  } catch {
    return null
  }
}
export const shareUrl = (token: string) => `${window.location.origin}/compartilhado/${token}`
