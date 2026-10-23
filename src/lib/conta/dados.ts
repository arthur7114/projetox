import { useCallback, useEffect, useRef, useState } from "react"

import { chamarApi } from "@/lib/conta/api"
import type { Comparar } from "@/lib/conta/periodo"

// Dado da empresa real (fase 3 · PD-083), lido da API, nunca de `src/mocks`. Um hook por leitura, sobre `chamarApi`:
// sem biblioteca de cache (ADR-002 › fase 3); cada tela pede o que mostra e lê de novo depois de uma mudança.

export type Somas = { investimento: number; impressoes: number; cliques: number; cliquesNoLink: number; resultado: number; valor: number }
export type DiaDeMidia = Somas & { dia: string }
export type LinhaDeMidia = {
  id: string
  nome: string
  pai: string | null
  status: string | null
  objetivo: string | null
  orcamentoDiario: number | null
  atual: Somas
  anterior: Somas | null
  /**
   * O resultado da campanha pelo tipo dela (PD-213 · L-022), quando o tipo conta outro evento que não o da conta: o
   * total segue com o da conta, e a linha mostra o dela numa nota. `nenhum`: o tipo não busca resultado (tráfego).
   */
  resultadoProprio?: { tipo: string; evento: "compra" | "lead" | "conversa" | "nenhum"; n: number | null }
}
export type Midia = {
  periodo: { de: string; ate: string }
  comparacao: { de: string; ate: string } | null
  dias: DiaDeMidia[]
  diasComparacao: DiaDeMidia[]
  campanhas: LinhaDeMidia[]
}

export type IdDaMeta = "spend" | "leads" | "cpl" | "roas" | "ctr" | "cpm"
/** `principal`: a meta escolhida para puxar o visual de Metas (PD-213); sem nenhuma marcada, vale a regra da tela. */
export type MetasDaEmpresa = { mes: string; metas: { metrica: IdDaMeta; alvo: number; atualizadaEm: string; principal?: boolean }[]; regrasDesligadas: string[] }

export type Achado = {
  id: string
  regra: string
  nivel: "conta" | "campanha" | "fonte"
  entidadeId: string
  entidade: string
  metrica: string
  grupo: "action" | "know" | "opportunity"
  severidade: "high" | "medium" | "info" | "opportunity"
  titulo: string
  evidencia: Record<string, unknown> & {
    unidade?: "brl" | "int" | "x" | "pct"
    atual?: number
    referencia?: number
    esperado?: number
    projecao?: number
    delta?: number
    limite?: number
    campanha?: string | null
    janela?: { de: string; ate: string }
    anterior?: { de: string; ate: string }
  }
  estado: "aberto" | "visto" | "adiado" | "decidido" | "resolvido"
  adiadoAte: string | null
  decisao: { texto: string; criterio: string | null; verificarEm: string; em: string } | null
  historico: { em: string; texto: string; pessoa?: string | null }[]
  ocorrencias: number
  abertoEm: string
  detectadoEm: string
  resolvidoEm: string | null
  /** Leitura da IA (fase 4 · Q86 A): escrita pelo job quando o achado de Precisa de ação abre. */
  leitura: { interpretacao: string; hipotese: string; recomendacao: string } | null
  leituraEm: string | null
}

/** Leitura da API: `null` no caminho não pede nada (falta a empresa, o período ou a fonte). */
export function useApi<T>(caminho: string | null) {
  const [estado, setEstado] = useState<{ caminho: string | null; dados: T | null; erro: string | null }>({ caminho: null, dados: null, erro: null })
  const vivo = useRef(true)
  // Só a resposta do último pedido vale: trocar o filtro rápido não deixa a resposta do pedido anterior chegar depois,
  // gravar o caminho velho e prender a tela no carregamento.
  const ultimo = useRef(0)
  useEffect(() => {
    vivo.current = true
    return () => {
      vivo.current = false
    }
  }, [])

  const ler = useCallback(async (c: string) => {
    const pedido = ++ultimo.current
    const r = await chamarApi<T>(c)
    if (!vivo.current || pedido !== ultimo.current) return
    setEstado((e) => (r.ok ? { caminho: c, dados: r.dados, erro: null } : { caminho: c, dados: e.caminho === c ? e.dados : null, erro: r.erro }))
  }, [])

  useEffect(() => {
    if (caminho) void ler(caminho)
  }, [caminho, ler])

  const recarregar = useCallback(async () => {
    if (caminho) await ler(caminho)
  }, [caminho, ler])

  // Enquanto a resposta do caminho novo não chega, nada de mostrar a do anterior.
  const atual = estado.caminho === caminho
  return { dados: atual ? estado.dados : null, erro: atual ? estado.erro : null, carregando: Boolean(caminho) && !atual, recarregar }
}

const consulta = (p: Record<string, string | undefined | null>) =>
  new URLSearchParams(Object.entries(p).filter((e): e is [string, string] => Boolean(e[1]))).toString()

/** `status` troca os dias pelos das campanhas ativas ou das outras (o gráfico segue o filtro do Desempenho). */
export function useMidia(empresa: string, de: string | null, ate: string | null, comparar: Comparar, campanha?: string, status?: "ativas" | "outras") {
  return useApi<Midia>(de && ate ? `/api/empresas/${empresa}/midia?${consulta({ de, ate, comparar, campanha, status })}` : null)
}

export function useEntidades(empresa: string, nivel: "conjunto" | "anuncio" | "campanha", de: string, ate: string, comparar: Comparar, opcoes: { pai?: string; id?: string } = {}, ligado = true) {
  return useApi<{ comparacao: Midia["comparacao"]; linhas: LinhaDeMidia[] }>(
    ligado ? `/api/empresas/${empresa}/midia/entidades?${consulta({ nivel, de, ate, comparar, pai: opcoes.pai, id: opcoes.id })}` : null
  )
}

export type FilhosDaMidia = Record<string, LinhaDeMidia[] | "carregando" | "erro">
const SEM_FILHOS: FilhosDaMidia = {}

/**
 * Os níveis de baixo da tabela de mídia, lidos só quando a linha abre (conjuntos de uma campanha, anúncios de um
 * conjunto): `pedir` busca uma vez por período; mudar o período, a comparação ou a empresa começa de novo.
 */
export function useFilhosDaMidia(empresa: string, de: string, ate: string, comparar: Comparar) {
  const chave = `${empresa}|${de}|${ate}|${comparar}`
  const [estado, setEstado] = useState<{ chave: string; filhos: FilhosDaMidia }>({ chave, filhos: {} })
  const filhos = estado.chave === chave ? estado.filhos : SEM_FILHOS
  const pedidos = useRef<{ chave: string; feitos: Set<string> }>({ chave, feitos: new Set() })

  const pedir = useCallback(
    (nivel: "conjunto" | "anuncio", pai: string) => {
      if (pedidos.current.chave !== chave) pedidos.current = { chave, feitos: new Set() }
      const id = `${nivel}:${pai}`
      if (pedidos.current.feitos.has(id)) return
      pedidos.current.feitos.add(id)
      const marcar = (v: LinhaDeMidia[] | "carregando" | "erro") =>
        setEstado((e) => (e.chave === chave ? { chave, filhos: { ...e.filhos, [id]: v } } : { chave, filhos: { [id]: v } }))
      marcar("carregando")
      void chamarApi<{ linhas: LinhaDeMidia[] }>(`/api/empresas/${empresa}/midia/entidades?${consulta({ nivel, de, ate, comparar, pai })}`).then((r) => {
        if (pedidos.current.chave !== chave) return
        if (!r.ok) pedidos.current.feitos.delete(id)
        marcar(r.ok ? r.dados.linhas : "erro")
      })
    },
    [chave, empresa, de, ate, comparar]
  )
  return { filhos, pedir }
}

export type Criativo = { titulo: string | null; texto: string | null; chamada: string | null }
export type AnuncioComCriativo = {
  id: string
  nome: string
  status: string | null
  conjunto: string | null
  criativo: Criativo | null
  /** A prévia do criativo copiada para o Storage (PD-107); nula sem imagem ou antes da primeira cópia. */
  miniatura?: string | null
  formato?: "imagem" | "video" | "carrossel" | null
  atual: Somas
}

/** Os anúncios do período com o texto do criativo, do maior investimento ao menor (até 20 · contrato 02.3). */
export function useAnuncios(empresa: string, de: string, ate: string, campanha?: string) {
  return useApi<{ anuncios: AnuncioComCriativo[] }>(`/api/empresas/${empresa}/midia/anuncios?${consulta({ de, ate, campanha })}`)
}

/** O contexto da empresa (Configurações › Contexto da empresa): o Início sem dado lê se público, ofertas e objetivos já foram contados. */

/** As metas do mês corrente; com `mes` ("2026-11-01"), as do próximo, planejadas (PD-205). */
export const useMetasReais = (empresa: string, mes?: string) => useApi<MetasDaEmpresa>(`/api/empresas/${empresa}/metas${mes ? `?mes=${mes}` : ""}`)
export const useAchadosReais = (empresa: string) => useApi<{ achados: Achado[] }>(`/api/empresas/${empresa}/achados`)

export async function triarAchado(id: string, acao: "visto" | "adiar" | "resolver" | "reabrir" | "decidir", texto?: string, criterio?: string) {
  return chamarApi(`/api/achados/${id}/triagem`, { method: "POST", corpo: { acao, texto, criterio } })
}
