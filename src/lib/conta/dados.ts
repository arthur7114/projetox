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
}
export type Midia = {
  periodo: { de: string; ate: string }
  comparacao: { de: string; ate: string } | null
  dias: DiaDeMidia[]
  diasComparacao: DiaDeMidia[]
  campanhas: LinhaDeMidia[]
}

export type IdDaMeta = "spend" | "leads" | "cpl" | "roas" | "ctr" | "cpm"
export type MetasDaEmpresa = { mes: string; metas: { metrica: IdDaMeta; alvo: number; atualizadaEm: string }[]; regrasDesligadas: string[] }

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
/** O selo do criativo (PD-153 · shared/criativos/selo.ts): o tom, o texto curto e o porquê. */
export type SeloDoCriativo = { tom: "bom" | "atencao" | "ruim" | "neutro"; texto: string; motivo: string }
export type DiaDoCriativo = { dia: string; investimento: number; resultado: number }
export type AnuncioComCriativo = {
  id: string
  nome: string
  status: string | null
  conjunto: string | null
  campanha?: string | null
  criativo: Criativo | null
  /** A prévia do criativo copiada para o Storage (PD-107); nula sem imagem ou antes da primeira cópia. */
  miniatura?: string | null
  formato?: "imagem" | "video" | "carrossel" | null
  /** No ar desde (o primeiro dia com investimento · PD-154); nulo antes da migration dos criativos. */
  inicio?: string | null
  /** Os 7 dias até o fim do período, um por dia (a minilinha do cartão). */
  ultimos7?: DiaDoCriativo[]
  selo?: SeloDoCriativo | null
  atual: Somas
}

/** A análise do criativo pela IA da pessoa (PD-155), como a API guarda. */
export type AnaliseDoCriativo = {
  angulos: string[]
  formato: string
  gancho: string
  elementos: string[]
  cta: string
  gatilhos: string[]
  resumo: string
  transcricao: string | null
  semTranscricao?: "modelo" | "video"
  leuImagem: boolean
}
export type AnaliseGuardada = { analise: AnaliseDoCriativo; modelo: string; criadaEm: string; desatualizada: boolean }

/** O detalhe do criativo (PD-154): o anúncio, a vigência, os dias do período, o selo e a análise guardada. */
export type DetalheDoCriativo = {
  anuncio: Omit<AnuncioComCriativo, "atual" | "inicio" | "ultimos7" | "selo"> & { conjuntoNome: string | null }
  inicio: string | null
  ultimo: string | null
  dias: DiaDeMidia[]
  ultimos7: DiaDoCriativo[]
  selo: SeloDoCriativo | null
  analise: AnaliseGuardada | null
}

export function useCriativo(empresa: string, anuncio: string | null, de: string, ate: string, campanha?: string) {
  return useApi<DetalheDoCriativo>(anuncio ? `/api/empresas/${empresa}/midia/anuncios/${encodeURIComponent(anuncio)}?${consulta({ de, ate, campanha })}` : null)
}

/** Pede a análise do criativo à IA da pessoa; a API guarda e devolve. */
export const analisarCriativo = (empresa: string, anuncio: string) =>
  chamarApi<{ analise: AnaliseGuardada }>(`/api/empresas/${empresa}/midia/anuncios/${encodeURIComponent(anuncio)}/analise`, { method: "POST", corpo: {} })

/** Os anúncios do período com o texto do criativo, do maior investimento ao menor (até 20 · contrato 02.3). */
export function useAnuncios(empresa: string, de: string, ate: string, campanha?: string) {
  return useApi<{ anuncios: AnuncioComCriativo[] }>(`/api/empresas/${empresa}/midia/anuncios?${consulta({ de, ate, campanha })}`)
}

/** O contexto da empresa (Configurações › Contexto da empresa): o Início sem dado lê se público, ofertas e objetivos já foram contados. */

export const useMetasReais = (empresa: string) => useApi<MetasDaEmpresa>(`/api/empresas/${empresa}/metas`)
export const useAchadosReais = (empresa: string) => useApi<{ achados: Achado[] }>(`/api/empresas/${empresa}/achados`)

export async function triarAchado(id: string, acao: "visto" | "adiar" | "resolver" | "reabrir" | "decidir", texto?: string, criterio?: string) {
  return chamarApi(`/api/achados/${id}/triagem`, { method: "POST", corpo: { acao, texto, criterio } })
}
