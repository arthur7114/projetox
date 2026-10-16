import { supabase } from "@/lib/conta/cliente"

// Chamada à API (server/, mesma origem: /api na Vercel e no Vite). Leva o token da sessão; a API responde um código
// de erro (`limite_pessoas`, `convite_vencido`…) e a tela escolhe o texto.

export type RespostaDaApi<T> = { ok: true; dados: T } | { ok: false; status: number; erro: string }

export async function chamarApi<T>(caminho: string, init: { method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE"; corpo?: unknown } = {}): Promise<RespostaDaApi<T>> {
  const sessao = supabase ? (await supabase.auth.getSession()).data.session : null
  const headers: Record<string, string> = {}
  if (sessao) headers.Authorization = `Bearer ${sessao.access_token}`
  if (init.corpo !== undefined) headers["Content-Type"] = "application/json"
  try {
    const r = await fetch(caminho, { method: init.method ?? "GET", headers, body: init.corpo === undefined ? undefined : JSON.stringify(init.corpo) })
    const json = (await r.json().catch(() => null)) as unknown
    if (r.ok) return { ok: true, dados: json as T }
    const erro = json && typeof json === "object" && "erro" in json && typeof json.erro === "string" ? json.erro : r.status === 401 ? "sem_sessao" : "erro_interno"
    return { ok: false, status: r.status, erro }
  } catch {
    return { ok: false, status: 0, erro: "sem_conexao" }
  }
}
