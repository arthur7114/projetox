import { useCallback, useEffect, useRef, useState } from "react"

import { chamarApi } from "@/lib/conta/api"

// Fontes de uma empresa real (fase 2 · PD-043 · PD-060), lidas de `GET /api/empresas/:id/conexoes`. Enquanto uma
// fonte importa o histórico, a tela lê de novo a cada poucos segundos; cada leitura também puxa a sincronização
// dela na API, sem esperar o job diário.

export type EstadoDaConexao = "autorizada" | "primeira_sincronizacao" | "ativa" | "erro" | "autorizacao_expirada" | "desconectada"

export type Conexao = {
  id: string
  fonte: "meta_ads"
  estado: EstadoDaConexao
  contaId: string | null
  contaNome: string | null
  moeda: string | null
  historicoDesde: string | null
  sincronizadaAte: string | null
  ultimaSincronizacaoEm: string | null
  proximaSincronizacaoEm: string | null
  falha: { expirada: boolean; mensagem: string; em: string; novaTentativa: string | null } | null
}

export type ConexoesDaEmpresa = { disponiveis: string[]; conexoes: Conexao[] }

export type ContaDaFonte = { id: string; nome: string; moeda: string; fuso: string; disponivel: boolean; motivo: string | null }

/** Rótulo do estado no `StatusBadge` (os mesmos das conexões de exemplo · PD-055). */
export const ROTULO_DO_ESTADO: Record<EstadoDaConexao, string> = {
  autorizada: "Desconectada",
  primeira_sincronizacao: "Sincronizando",
  ativa: "Ativa",
  erro: "Erro",
  autorizacao_expirada: "Autorização expirada",
  desconectada: "Desconectada",
}

export function useConexoes(empresaId: string) {
  const [dados, setDados] = useState<ConexoesDaEmpresa | null>(null)
  const [erro, setErro] = useState(false)
  const vivo = useRef(true)

  const recarregar = useCallback(async () => {
    const r = await chamarApi<ConexoesDaEmpresa>(`/api/empresas/${empresaId}/conexoes`)
    if (!vivo.current) return
    if (r.ok) setDados(r.dados)
    setErro(!r.ok)
  }, [empresaId])

  useEffect(() => {
    vivo.current = true
    chamarApi<ConexoesDaEmpresa>(`/api/empresas/${empresaId}/conexoes`).then((r) => {
      if (!vivo.current) return
      if (r.ok) setDados(r.dados)
      setErro(!r.ok)
    })
    return () => {
      vivo.current = false
    }
  }, [empresaId])

  // Importando o histórico: lê de novo a cada 5 s até terminar.
  const importando = dados?.conexoes.some((c) => c.estado === "primeira_sincronizacao") ?? false
  useEffect(() => {
    if (!importando) return
    const t = window.setInterval(() => void recarregar(), 5000)
    return () => window.clearInterval(t)
  }, [importando, recarregar])

  return { dados, erro, recarregar }
}

const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"]

/** "2026-09-29" → "29 set". */
export function diaCurto(data: string | null): string {
  if (!data) return ""
  const [, m, d] = data.split("-").map(Number)
  return `${d} ${MESES[(m ?? 1) - 1]}`
}

/** Hora de um instante, no fuso de quem vê: "07:40". */
export const hora = (iso: string) => new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })

/** "há 12 min" · "há 3 h" · "em 29 set". */
export function haQuanto(iso: string | null, agora = Date.now()): string {
  if (!iso) return ""
  const min = Math.max(0, Math.round((agora - new Date(iso).getTime()) / 60_000))
  if (min < 1) return "agora"
  if (min < 60) return `há ${min} min`
  if (min < 24 * 60) return `há ${Math.round(min / 60)} h`
  const d = new Date(iso)
  return `em ${d.getDate()} ${MESES[d.getMonth()]}`
}

/** Próxima tentativa: "às 08:10" hoje, "amanhã às 06:00" ou "em 2 out". */
export function quando(iso: string, agora = new Date()): string {
  const d = new Date(iso)
  const mesmoDia = (a: Date, b: Date) => a.toDateString() === b.toDateString()
  const amanha = new Date(agora)
  amanha.setDate(agora.getDate() + 1)
  if (mesmoDia(d, agora)) return `às ${hora(iso)}`
  if (mesmoDia(d, amanha)) return `amanhã às ${hora(iso)}`
  return `em ${d.getDate()} ${MESES[d.getMonth()]}`
}
