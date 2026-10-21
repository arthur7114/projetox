import { chamarApi } from "@/lib/conta/api"
import { useApi } from "@/lib/conta/dados"

// Os criativos (PD-152 a PD-156), lidos da API (server/rotas/criativos.ts): os números chegam montados do servidor, pelo
// tipo da campanha (performance, visitas ou videoview), com a avaliação e a saturação.

export type Tom = "bom" | "atencao" | "ruim" | "neutro"
export type Avaliacao = { tom: Tom; texto: string; motivo: string }
export type Saturacao = { texto: string; motivo: string }
export type UnidadeDoNumero = "brl" | "int" | "pct" | "num"
export type NumeroDoCriativo = { id: string; rotulo: string; valor: number | null; unidade: UnidadeDoNumero }
export type TipoDeCampanha = "performance" | "visitas" | "videoview"
export type ResultadoDaCampanha = { id?: string; rotulo: string; custo: string }
export type TextoDoCriativo = { titulo: string | null; texto: string | null; chamada: string | null }

export type Criativo = {
  id: string
  nome: string
  status: string | null
  campanha: string | null
  conjunto: string | null
  conjuntoNome: string | null
  criativo: TextoDoCriativo | null
  miniatura: string | null
  formato: "imagem" | "video" | "carrossel" | null
  inicio: string | null
  ultimo: string | null
  numeros: NumeroDoCriativo[]
  destaques: string[]
  avaliacao: Avaliacao | null
  saturacao: Saturacao | null
  custoRelativo: number | null
  ultimos7: { dia: string; investimento: number; resultado: number }[]
  eixos: { investimento: number; resultado: number; cliques: number; ctr: number | null; conversao: number | null }
}

export type CriativosDaCampanha = {
  tipo: TipoDeCampanha
  resultado: ResultadoDaCampanha
  medias: { ctr: number | null; conversao: number | null; custo: number | null }
  criativos: Criativo[]
}

export type AnaliseDoCriativo = {
  angulos: string[]
  formato: string
  gancho: string
  elementos: string[]
  cta: string
  gatilhos: string[]
  dorOuOferta?: string
  frenteAoIcp?: string
  resumo: string
  transcricao: string | null
  semTranscricao?: "modelo" | "video"
  leuImagem: boolean
}
export type AnaliseGuardada = { analise: AnaliseDoCriativo; modelo: string; criadaEm: string; desatualizada: boolean }

export type DetalheDoCriativo = {
  anuncio: { id: string; nome: string; status: string | null; conjunto: string | null; conjuntoNome: string | null; campanha: string | null; criativo: TextoDoCriativo | null; miniatura: string | null; formato: Criativo["formato"] }
  tipo: TipoDeCampanha
  resultado: ResultadoDaCampanha
  inicio: string | null
  ultimo: string | null
  dias: { dia: string; investimento: number; impressoes: number; cliques: number; resultado: number }[]
  numeros: NumeroDoCriativo[]
  avaliacao: Avaliacao | null
  saturacao: Saturacao | null
  ultimos7: Criativo["ultimos7"]
  analise: AnaliseGuardada | null
}

export type PublicoDosCriativos = { resultado: ResultadoDaCampanha; faixas: { idade: string; genero: string; investimento: number; resultado: number }[] }

export type LeituraDosCriativos = {
  interesse: string
  intencao: string
  parar: { id: string; nome: string; porque: string }[]
  testar: { tipo: string; porque: string }[]
  cruzamentos: { conjunto: string; conjuntoNome: string; criativo: string; criativoNome: string; porque: string }[]
}
export type LeituraGuardada = { leitura: LeituraDosCriativos; de: string; ate: string; modelo: string; criadaEm: string }

const q = (p: Record<string, string | undefined | null>) =>
  new URLSearchParams(Object.entries(p).filter((e): e is [string, string] => typeof e[1] === "string" && e[1] !== "")).toString()

export const useCriativos = (empresa: string, de: string, ate: string, campanha: string) => useApi<CriativosDaCampanha>(`/api/empresas/${empresa}/criativos?${q({ de, ate, campanha })}`)

export const useMelhoresCriativos = (empresa: string, ate: string | null) =>
  useApi<{ periodo: { de: string; ate: string }; criativos: (Criativo & { resultado: ResultadoDaCampanha })[] }>(ate ? `/api/empresas/${empresa}/criativos/melhores?${q({ ate })}` : null)

export const usePublicoDosCriativos = (empresa: string, de: string, ate: string, campanha: string | null, anuncio?: string | null) =>
  useApi<PublicoDosCriativos>(campanha ? `/api/empresas/${empresa}/criativos/publico?${q({ de, ate, campanha, anuncio })}` : null)

export const useCriativo = (empresa: string, anuncio: string | null, de: string, ate: string, campanha?: string) =>
  useApi<DetalheDoCriativo>(anuncio ? `/api/empresas/${empresa}/criativos/${encodeURIComponent(anuncio)}?${q({ de, ate, campanha })}` : null)

export const useLeituraDosCriativos = (empresa: string, campanha: string) => useApi<{ leitura: LeituraGuardada | null }>(`/api/empresas/${empresa}/criativos/leitura?${q({ campanha })}`)

/** Pede a análise do criativo à IA da pessoa; a API guarda e devolve. */
export const analisarCriativo = (empresa: string, anuncio: string) =>
  chamarApi<{ analise: AnaliseGuardada }>(`/api/empresas/${empresa}/criativos/${encodeURIComponent(anuncio)}/analise`, { method: "POST", corpo: {} })

/** Pede a leitura dos criativos da campanha à IA da pessoa (o que parar, testar e cruzar); a API guarda e devolve. */
export const lerCriativosComIa = (empresa: string, campanha: string, de: string, ate: string) =>
  chamarApi<{ leitura: LeituraGuardada }>(`/api/empresas/${empresa}/criativos/leitura`, { method: "POST", corpo: { campanha, de, ate } })

/** O detalhe do criativo abre na página da campanha, por `?criativo=<id>` (o voltar do navegador fecha). */
export const linkDoCriativo = (campanha: string, anuncio: string) => `/performance/campaigns/${encodeURIComponent(campanha)}?criativo=${encodeURIComponent(anuncio)}`

/** Os erros da IA e onde resolver (Integrações › Inteligência artificial · contrato 14.1). */
export const ONDE_LIGAR_A_IA = "/integrations?categoria=ia"
export const ERRO_DA_IA: Record<string, string> = {
  ia_sem_configuracao: "A IA não está ligada neste espaço.",
  ia_limite_da_reserva: "A IA da plataforma chegou ao limite do mês neste espaço.",
  ia_chave_recusada: "O fornecedor da IA recusou a chave do espaço.",
  ia_sem_saldo_openrouter: "A conta da IA do espaço está sem crédito.",
  ia_modelo_indisponivel: "O modelo de IA escolhido não está disponível agora.",
  nao_encontrado: "Este anúncio não está mais na conta da Meta Ads.",
  sem_dado: "Nenhum criativo com dado neste período.",
  sem_conexao: "Sem conexão. Confira a internet e tente de novo.",
}
export const NA_INTEGRACAO = new Set(["ia_sem_configuracao", "ia_limite_da_reserva", "ia_chave_recusada", "ia_sem_saldo_openrouter", "ia_modelo_indisponivel"])

/**
 * O vídeo de um criativo para o cartão tocar mudo ao passar o mouse (PD-160): o endereço da Meta, pedido uma vez por
 * anúncio e guardado na página (ele expira em algumas horas; a API manda o navegador guardar por 10 minutos).
 */
const videos = new Map<string, Promise<string | null>>()
export function videoDoCriativo(empresa: string, anuncio: string): Promise<string | null> {
  const chave = `${empresa}/${anuncio}`
  let p = videos.get(chave)
  if (!p) {
    p = chamarApi<{ url: string | null }>(`/api/empresas/${empresa}/criativos/${encodeURIComponent(anuncio)}/video`).then((r) => (r.ok && r.dados.url && /^https:\/\//.test(r.dados.url) ? r.dados.url : null))
    videos.set(chave, p)
  }
  return p
}
