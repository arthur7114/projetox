import { useCallback, useEffect, useRef, useState } from "react"

import type { IdDaFonte } from "@/features/integrations/fontes"
import { chamarApi } from "@/lib/conta/api"
import { hojeEmBrasilia } from "@/lib/conta/periodo"
import type { EmpresaReal } from "@/lib/conta/empresa-aberta"

// Fontes de uma empresa real (fase 2 · PD-043 · PD-060), lidas de `GET /api/empresas/:id/conexoes`. Enquanto uma
// fonte importa o histórico, a tela lê de novo a cada poucos segundos; cada leitura também puxa a sincronização
// dela na API, sem esperar o job diário.

export type EstadoDaConexao = "autorizada" | "primeira_sincronizacao" | "ativa" | "erro" | "autorizacao_expirada" | "desconectada"

export type Conexao = {
  id: string
  fonte: IdDaFonte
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

export type ContaDaFonte = { id: string; nome: string; detalhe?: string | null; moeda: string; fuso: string; disponivel: boolean; motivo: string | null }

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

/** Dia de um instante, no fuso de quem vê: "16 out" (com o ano, se não for o deste ano: "16 out 2025"). */
export function diaDoInstante(iso: string, agora = new Date()): string {
  const d = new Date(iso)
  return `${d.getDate()} ${MESES[d.getMonth()]}${d.getFullYear() !== agora.getFullYear() ? ` ${d.getFullYear()}` : ""}`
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

/** A tela pode mostrar número: fonte ativa, em falha ou desconectada com dado já importado (PD-043: na primeira
 *  sincronização, não; os números aparecem quando ela termina). */
export function temDado(c: Conexao | undefined): c is Conexao {
  if (!c || !c.sincronizadaAte) return false
  return c.estado === "ativa" || c.estado === "erro" || c.estado === "autorizacao_expirada" || c.estado === "desconectada"
}

/** "atualizada até 14:05 de hoje" · "sincronizada até 29 set" (PD-082). */
export function frescorDaFonte(c: Conexao): string {
  if (c.sincronizadaAte === hojeEmBrasilia() && c.ultimaSincronizacaoEm) return `atualizada até ${hora(c.ultimaSincronizacaoEm)} de hoje`
  return `sincronizada até ${diaCurto(c.sincronizadaAte)}`
}

/** A frase da lacuna de fonte (PD-030 · PD-080): o estado da Meta Ads, com o que fazer. */
export function fraseDaFonte(empresa: EmpresaReal, c: Conexao | undefined): { fato: string; resto: string; acao: string } {
  const ate = diaCurto(c?.sincronizadaAte ?? null)
  switch (c?.estado) {
    case "primeira_sincronizacao":
      return { fato: `A Meta Ads está importando o histórico da ${c.contaNome ?? "conta"}.`, resto: "Os números aparecem aqui quando terminar.", acao: "Abrir Integrações" }
    case "ativa":
      // Só as telas que ainda não leem a Meta Ads (Dashboards · Relatórios · E-commerce · Marketing OS) chegam aqui.
      return { fato: `A Meta Ads está ${frescorDaFonte(c)}.`, resto: "Esta tela passa a mostrar esses números em breve.", acao: "Abrir Integrações" }
    case "erro":
      return { fato: "A última sincronização da Meta Ads falhou.", resto: ate ? `Os dados param em ${ate}.` : "Os números aparecem aqui quando ela sincronizar.", acao: "Abrir Integrações" }
    case "autorizacao_expirada":
      return { fato: "A Meta Ads pediu nova autorização.", resto: ate ? `Os dados param em ${ate}.` : "Os números aparecem aqui depois de reconectar.", acao: "Reconectar Meta Ads" }
    case "desconectada":
      if (ate) return { fato: "A Meta Ads está desconectada.", resto: `Os dados param em ${ate}.`, acao: "Abrir Integrações" }
  }
  return { fato: `A ${empresa.nome} ainda não tem fonte conectada.`, resto: "Os números aparecem aqui depois da primeira sincronização.", acao: "Abrir Integrações" }
}

/** O número principal de uma fonte nos últimos 30 dias, com a série por dia (o cartão de Integrações · PD-122). */
export type ResumoDaFonte = { rotulo: string; unidade: "brl" | "int" | "pct" | "x" | "dec"; valor: number; serie: number[] }
export type FonteIntegrada = { fonte: IdDaFonte; nome: string; categoria: string; estado: EstadoDaConexao; conta: string | null; ultimos30Dias: ResumoDaFonte | null }

/**
 * As fontes conectadas com o resumo de 30 dias (`GET /api/empresas/:id/fontes`, a mesma lista de Configurações ›
 * Sistemas integrados). Lê de novo quando `versao` muda (as conexões recarregaram). Falhou: sem resumo, o cartão segue.
 */
export function useResumosDasFontes(empresaId: string, versao: unknown) {
  const [porFonte, setPorFonte] = useState<Partial<Record<IdDaFonte, ResumoDaFonte>>>({})
  useEffect(() => {
    let vivo = true
    chamarApi<{ fontes: FonteIntegrada[] }>(`/api/empresas/${empresaId}/fontes`).then((r) => {
      if (!vivo || !r.ok) return
      setPorFonte(Object.fromEntries(r.dados.fontes.filter((f) => f.ultimos30Dias).map((f) => [f.fonte, f.ultimos30Dias])))
    })
    return () => {
      vivo = false
    }
  }, [empresaId, versao])
  return porFonte
}
