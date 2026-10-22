import { chamarApi } from "@/lib/conta/api"
import { useApi } from "@/lib/conta/dados"

// Mercado (Concorrentes e Tendências · PD-110 a PD-116), lido e mudado pela API (server/rotas/mercado.ts). Os números de
// SEO vêm da DataForSEO e os anúncios das bibliotecas pela SearchAPI, sempre do Brasil; a tela nunca vê custo, vê o
// dado, "Configuração pendente" (sem o fornecedor) ou "Limite do mês". Os tipos espelham server/mercado/*.

// ─── Domínio ─────────────────────────────────────────────────────────────────────────────────────────────────

export type Plataforma = "meta" | "google" | "linkedin"
export type Formato = "imagem" | "video" | "carrossel" | "texto" | "outro"
export const PLATAFORMAS: { id: Plataforma; rotulo: string }[] = [
  { id: "meta", rotulo: "Meta" },
  { id: "google", rotulo: "Google" },
  { id: "linkedin", rotulo: "LinkedIn" },
]
export const FORMATOS: { id: Formato; rotulo: string }[] = [
  { id: "imagem", rotulo: "Imagem" },
  { id: "video", rotulo: "Vídeo" },
  { id: "carrossel", rotulo: "Carrossel" },
  { id: "texto", rotulo: "Texto" },
]
export const rotuloDaPlataforma = (p: Plataforma) => PLATAFORMAS.find((x) => x.id === p)?.rotulo ?? p
export const rotuloDoFormato = (f: Formato | string | null) => FORMATOS.find((x) => x.id === f)?.rotulo ?? (f === "outro" ? "Outro" : "—")

/** Onde a peça roda, como a biblioteca diz. */
export const ONDE_RODA: Record<string, string> = {
  facebook: "Facebook",
  instagram: "Instagram",
  messenger: "Messenger",
  audience_network: "Audience Network",
  threads: "Threads",
  google: "Google",
  linkedin: "LinkedIn",
}

/** Etapas do começo, como as do Ubersuggest: resumo do negócio, concorrentes, prompts de IA e palavras-chave. */
export const ETAPAS = ["Resumo do negócio", "Concorrentes", "Prompts de IA", "Palavras-chave"] as const
/** As etapas no meio da frase ("parou na etapa 3: prompts de IA"). */
export const ETAPAS_EM_FRASE = ["resumo do negócio", "concorrentes", "prompts de IA", "palavras-chave"] as const
/** A chave de cada etapa no andamento do projeto (PD-159), na ordem de ETAPAS. */
export const CHAVES_DAS_ETAPAS = ["resumo", "concorrentes", "prompts", "palavras"] as const
export type ChaveDaEtapa = (typeof CHAVES_DAS_ETAPAS)[number]
export type EstadoDaEtapa = "feita" | "pulada"
/** A configuração rápida antes do resumo (como a do Ubersuggest): para quem é o projeto e o que ver primeiro. */
export type Segmentacao = { para?: "marca" | "clientes"; foco?: "anuncios" | "google" | "ias" }
export type CampoAvaliado = "sobre" | "produtos" | "topicos" | "vantagem" | "clientesAlvo"
export type Andamento = {
  etapas: Partial<Record<ChaveDaEtapa, EstadoDaEtapa>>
  segmentacao: Segmentacao
  avaliacoes: Partial<Record<CampoAvaliado, "util" | "nao_util">>
}

export type IndicadoresDeAnuncios = { ativos: number; novos7d: number; medianaNoAr: number | null; formatoMaisUsado: Formato | null; total: number }
export type PaginaQueAnuncia = { id: string; plataforma: Plataforma; idExterno: string; nome: string; coletadoEm: string | null; falha: string | null; extra?: Record<string, unknown> }
export type ConcorrenteNaLista = {
  id: string
  dominio: string
  nome: string
  origem: "sugerido" | "manual" | "csv"
  dossieEm: string | null
  resumo: string | null
  paginas: PaginaQueAnuncia[]
  anuncios: IndicadoresDeAnuncios
}
export type MercadoDaEmpresa = {
  configurado: { seo: boolean; anuncios: boolean }
  projeto: ({ dominio: string; etapa: number; criadoEm: string } & Andamento) | null
  concorrentes: ConcorrenteNaLista[]
  palavras: number
  termos: number
  limiteAtingido: boolean
}

export type Dossie = {
  resumo: string
  publico: string
  oferta: string
  diferenciais: string[]
  temas: string[]
  tom: string
  pontosFracos: string[]
  fontes: string[]
}
export type ItemAcompanhado = { titulo: string; url: string; data: string | null; fonte?: string; trecho?: string | null }
export type Acompanhamento = {
  id: string
  tipo: "blog" | "site" | "perfil" | "noticia"
  alvo: string
  rotulo: string | null
  itens: ItemAcompanhado[]
  estado: "novo" | "ok" | "erro"
  falha: string | null
  verificadoEm: string | null
  mudouEm?: string | null
}
export type Concorrente = {
  id: string
  dominio: string
  nome: string
  origem: string
  dossie: Dossie | null
  dossieEm: string | null
  paginas: PaginaQueAnuncia[]
  acompanhamentos: Acompanhamento[]
  anuncios: IndicadoresDeAnuncios
}

/** Quanto a busca acredita que a conta é do concorrente (PD-191): a pessoa sempre confirma. */
export type NivelDaCandidata = "provavel" | "pode_ser" | "fraca"
export type PaginaCandidata = {
  plataforma: Plataforma
  idExterno: string
  nome: string
  /** Categoria em português, curtidas e @ do Instagram. */
  detalhe: string | null
  imagem: string | null
  nivel: NivelDaCandidata
  pontos: number
  /** A primeira é a que decide ("14 anúncios ativos no Brasil, o link vai para wonderful.com.br"). */
  evidencias: string[]
  /** Anúncios ativos no Brasil; nulo = não conferido. */
  anunciosNoBrasil: number | null
  extra: Record<string, unknown>
}
export type BuscaDeContas = { plataforma: Plataforma; estado: "ok" | "falha"; erro: string | null; termo: string; candidatas: PaginaCandidata[] }
/** Até 3 contas confirmadas por plataforma em cada concorrente (o banco confere: `limite_paginas`). */
export const LIMITE_DE_PAGINAS = 3

export type Anuncio = {
  id: string
  concorrente: { id: string; nome: string; dominio: string }
  pagina: { plataforma: Plataforma; nome: string; idExterno: string }
  idExterno: string
  formato: Formato
  ativo: boolean
  plataformas: string[]
  titulo: string | null
  texto: string | null
  chamada: string | null
  link: string | null
  /** O criativo copiado no Storage (ou, antes da cópia, o endereço da fonte). */
  midia: string | null
  inicio: string | null
  fim: string | null
  primeiraVez: string
  ultimaVez: string
  saiuEm: string | null
}

export type Intencao = "informacional" | "navegacional" | "comercial" | "transacional"
export type Posicoes = { p1_3: number; p4_10: number; p11_50: number; p51_100: number }
export type Palavra = {
  palavra: string
  volume: number | null
  cpc: number | null
  cpcUsd: number | null
  dificuldadePaga: number | null
  dificuldade: number | null
  intencao: Intencao[]
  tendencia: { mes: string; volume: number }[]
}
export type PalavraDoDominio = Palavra & { url: string | null; posicao: number | null; posicaoAnterior: number | null; nova: boolean; visitas: number }

export type VisaoDoDominio = {
  dominio: string
  trafegoOrganico: number
  trafegoPago: number
  palavrasOrganicas: number
  palavrasPagas: number
  palavrasNovas: number
  autoridade: number | null
  backlinks: number | null
  backlinksNovos: number | null
  dominiosReferentes: number | null
  valorDoTrafego: number | null
  posicoes: Posicoes
  historico: { mes: string; organico: number; pago: number; palavras: number; posicoes: Posicoes }[]
  historicoBacklinks: { mes: string; backlinks: number; autoridade: number | null; dominios: number }[]
  principaisPaginas: { url: string; visitas: number; palavras: number }[]
  principaisPalavras: { palavra: string; url: string | null; volume: number | null; posicao: number | null; visitas: number }[]
}
export type PaginaDoDominio = { url: string; visitas: number; palavras: number; backlinks: number | null; posicoes: Posicoes }
export type SiteSemelhante = { dominio: string; palavrasEmComum: number; trafego: number; palavras: number; posicaoMedia: number | null }
export type ResultadoDaBusca = { posicao: number; url: string; dominio: string; titulo: string | null; visitas: number; autoridade: number | null }
export type VisaoDaPalavra = Palavra & { serp: ResultadoDaBusca[]; ideias: Palavra[] }
export type TipoDeIdeia = "sugestoes" | "relacionadas" | "perguntas" | "preposicoes" | "comparacoes"
export const TIPOS_DE_IDEIA: { id: TipoDeIdeia; rotulo: string }[] = [
  { id: "sugestoes", rotulo: "Sugestões" },
  { id: "relacionadas", rotulo: "Relacionadas" },
  { id: "perguntas", rotulo: "Perguntas" },
  { id: "preposicoes", rotulo: "Preposições" },
  { id: "comparacoes", rotulo: "Comparações" },
]
export type IdeiaDeConteudo = { titulo: string; url: string; dominio: string; data: string | null; autoridade: number | null; curtidas: number | null }
export type Backlink = { origem: string; titulo: string | null; destino: string; ancora: string | null; seguido: boolean; autoridadeDominio: number | null; autoridadePagina: number | null; vistoEm: string | null }
export type VisaoDeBacklinks = {
  dominio: string
  autoridade: number | null
  backlinks: number
  dominiosReferentes: number
  seguidos: number | null
  historico: { mes: string; backlinks: number; novos: number; perdidos: number; dominios: number }[]
  lista: Backlink[]
}
export type Oportunidade = { dominio: string; autoridade: number | null; linkaPara: string[] }

export type PalavraAcompanhada = {
  id: string
  palavra: string
  posicao: number | null
  posicaoAnterior: number | null
  url: string | null
  volume: number | null
  historico: { dia: string; posicao: number | null }[]
  verificadaEm: string | null
}
export type PalavraSugerida = { palavra: string; volume: number | null; posicao: number | null; origem: string }

export type Gravidade = "critico" | "aviso" | "aviso_leve"
/** Carregamento em segundos (LCP), interatividade em ms, estabilidade (CLS). */
export type Velocidade = { nota: number | null; carregamento: number | null; interatividade: number | null; estabilidade: number | null }
export type Auditoria = {
  id: string
  dominio: string
  estado: "rodando" | "ok" | "erro"
  resumo: {
    nota: number | null
    paginas: number
    status: { validas: number; redirecionadas: number; quebradas: number; bloqueadas: number }
    /** Todos os problemas conhecidos; `quantas` 0 = verificação aprovada. */
    problemas: { id: string; rotulo: string; gravidade: Gravidade; como: string; quantas: number }[]
    velocidade: { celular: Velocidade | null; computador: Velocidade | null }
    sitemap: boolean | null
    robots: boolean | null
    https: boolean | null
  } | null
  paginas: { url: string; status: number | null; nota: number | null; problemas: string[] }[]
  falha: string | null
  iniciadaEm: string
  concluidaEm: string | null
}

export type PeriodoDaTendencia = "30d" | "90d" | "12m" | "5a"
export const PERIODOS_DA_TENDENCIA: { id: PeriodoDaTendencia; rotulo: string }[] = [
  { id: "30d", rotulo: "30 dias" },
  { id: "90d", rotulo: "90 dias" },
  { id: "12m", rotulo: "12 meses" },
  { id: "5a", rotulo: "5 anos" },
]
export type Tendencia = { termos: string[]; pontos: { data: string; valores: (number | null)[] }[]; medias: (number | null)[] }
export type Relacionados = {
  buscas: { principais: { termo: string; valor: number }[]; emAlta: { termo: string; valor: number }[] }
  assuntos: { principais: { termo: string; tipo: string | null; valor: number }[]; emAlta: { termo: string; tipo: string | null; valor: number }[] }
}
export type TendenciasDaEmpresa = { configurado: boolean; termos: { id: string; termo: string }[]; monitorados: Acompanhamento[] }

// ─── Textos ──────────────────────────────────────────────────────────────────────────────────────────────────

/** O que dizer quando a consulta não aconteceu (o código da API). */
export function textoDoErroDoMercado(erro: string | null | undefined, fonte: "seo" | "anuncios" = "seo"): { titulo: string; texto: string; tentar: boolean } {
  switch (erro) {
    case "mercado_sem_configuracao":
      return {
        titulo: "Configuração pendente",
        texto:
          fonte === "seo"
            ? "A fonte de SEO e tendências (DataForSEO) ainda não está ligada nesta plataforma. Quando estiver, os números aparecem aqui."
            : "A fonte das bibliotecas de anúncios (SearchAPI) ainda não está ligada nesta plataforma. Quando estiver, a busca das páginas e a coleta diária começam sozinhas.",
        tentar: false,
      }
    case "limite_do_mes":
      return { titulo: "Limite do mês atingido", texto: "As consultas de mercado deste espaço acabaram por este mês. O que já foi consultado continua aqui; consultas novas voltam no dia 1.", tentar: false }
    case "fornecedor_sem_saldo":
      return { titulo: "Fonte sem saldo", texto: `A conta da plataforma na ${fonte === "seo" ? "DataForSEO, a fonte de SEO e tendências," : "SearchAPI, a fonte dos anúncios,"} ficou sem saldo. Avise a equipe da The Growth.`, tentar: false }
    case "fornecedor_nao_verificado":
      return { titulo: "Fonte aguardando verificação", texto: "A DataForSEO, a fonte de SEO e tendências, só libera as consultas depois que a conta da plataforma é verificada. Avise a equipe da The Growth.", tentar: false }
    case "fornecedor_recusou":
      return { titulo: "Fonte recusou o acesso", texto: `A ${fonte === "seo" ? "DataForSEO, a fonte de SEO e tendências," : "SearchAPI, a fonte dos anúncios,"} recusou o acesso da plataforma. Avise a equipe da The Growth.`, tentar: false }
    case "dominio_invalido":
      return { titulo: "Endereço inválido", texto: "Use um domínio, como exemplo.com.br.", tentar: false }
    case "sem_projeto":
      return { titulo: "Falta o site", texto: "Comece pelo site da empresa em Concorrentes.", tentar: false }
    case "sem_dado":
      return { titulo: "Sem dado para esta busca", texto: "O Google Brasil não tem volume registrado para esse termo.", tentar: false }
    case "sem_conexao":
      return { titulo: "Sem conexão", texto: "Sem conexão com a internet.", tentar: true }
    default:
      return { titulo: "Não foi possível carregar", texto: "A fonte de dados não respondeu agora. Pode ser uma falha passageira.", tentar: true }
  }
}

const NUM = new Intl.NumberFormat("pt-BR")
const COMPACTO = new Intl.NumberFormat("pt-BR", { notation: "compact", maximumFractionDigits: 1 })
export const numero = (n: number | null | undefined) => (n === null || n === undefined ? "—" : NUM.format(Math.round(n)))
export const compacto = (n: number | null | undefined) => (n === null || n === undefined ? "—" : n < 10_000 ? NUM.format(Math.round(n)) : COMPACTO.format(n))
export const reais = (n: number | null | undefined) =>
  n === null || n === undefined ? "—" : n.toLocaleString("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 2, maximumFractionDigits: 2 })
/** CPC em real; sem câmbio do dia, em dólar. */
export const cpcEmTexto = (p: { cpc: number | null; cpcUsd: number | null }) =>
  p.cpc !== null ? reais(p.cpc) : p.cpcUsd !== null ? `US$ ${p.cpcUsd.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : "—"
const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"]
/** "2026-09" → "set. 26". */
export const mesCurto = (m: string) => `${MESES[Number(m.slice(5, 7)) - 1] ?? m}. ${m.slice(2, 4)}`
/** "2026-10-15" → "15 out". */
export const diaEMes = (d: string | null) => (d ? `${Number(d.slice(8, 10))} ${MESES[Number(d.slice(5, 7)) - 1] ?? ""}` : "—")
export const diasDesde = (d: string | null) => (d ? Math.max(0, Math.round((Date.now() - new Date(`${d.slice(0, 10)}T12:00:00`).getTime()) / 86_400_000)) : null)

/** O nome curto da URL na tabela ("/blog/x" ou o domínio para a home). */
export function caminhoDaUrl(url: string): string {
  try {
    const u = new URL(url)
    return u.pathname === "/" ? u.hostname.replace(/^www\./, "") : `${u.pathname}${u.search}`
  } catch {
    return url
  }
}

/** Domínio limpo, como o servidor ("https://www.Exemplo.com.br/x" → "exemplo.com.br"); nulo se não for. */
export function dominioDe(entrada: string): string | null {
  const v = entrada
    .trim()
    .toLowerCase()
    .replace(/^[a-z]+:\/\//, "")
    .replace(/^www\./, "")
    .split(/[/?#:]/)[0]
  return /^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/.test(v) && v.length <= 253 ? v : null
}

// ─── Leituras ────────────────────────────────────────────────────────────────────────────────────────────────

const q = (p: Record<string, string | undefined | null | false>) =>
  new URLSearchParams(Object.entries(p).filter((e): e is [string, string] => typeof e[1] === "string" && e[1] !== "")).toString()

export const useMercado = (empresa: string) => useApi<MercadoDaEmpresa>(`/api/empresas/${empresa}/mercado`)
export const useConcorrente = (id: string | null) => useApi<Concorrente>(id ? `/api/mercado/concorrentes/${id}` : null)
export const useSugestoesDeConcorrentes = (empresa: string, ligado: boolean) =>
  useApi<{ sugestoes: (SiteSemelhante & { adicionado: boolean })[] }>(ligado ? `/api/empresas/${empresa}/mercado/sugestoes` : null)
/** As contas que podem anunciar pelo concorrente numa plataforma, ranqueadas (PD-190 · PD-191). */
export const useContasCandidatas = (concorrente: string | null, plataforma: Plataforma, busca?: string) =>
  useApi<BuscaDeContas>(concorrente ? `/api/mercado/concorrentes/${concorrente}/paginas/sugestoes?${q({ plataforma, q: busca })}` : null)
export const useAnuncios = (empresa: string, f: { concorrente?: string | null; plataforma?: Plataforma | null; formato?: Formato | null; todos?: boolean }) =>
  useApi<{ anuncios: Anuncio[] }>(`/api/empresas/${empresa}/mercado/anuncios?${q({ concorrente: f.concorrente, plataforma: f.plataforma, formato: f.formato, todos: f.todos ? "1" : null })}`)

export const useVisaoDoDominio = (empresa: string, dominio: string | null) =>
  useApi<VisaoDoDominio>(dominio ? `/api/empresas/${empresa}/mercado/seo/dominio?${q({ dominio, parte: "visao" })}` : null)
export const usePalavrasDoDominio = (empresa: string, dominio: string | null, url?: string | null) =>
  useApi<{ total: number; palavras: PalavraDoDominio[] }>(dominio ? `/api/empresas/${empresa}/mercado/seo/dominio?${q({ dominio, parte: "palavras", url })}` : null)
export const usePaginasDoDominio = (empresa: string, dominio: string | null) =>
  useApi<{ paginas: PaginaDoDominio[] }>(dominio ? `/api/empresas/${empresa}/mercado/seo/dominio?${q({ dominio, parte: "paginas" })}` : null)
export const useSitesSemelhantes = (empresa: string, dominio: string | null) =>
  useApi<{ sites: SiteSemelhante[] }>(dominio ? `/api/empresas/${empresa}/mercado/seo/dominio?${q({ dominio, parte: "semelhantes" })}` : null)

export const useVisaoDaPalavra = (empresa: string, termo: string | null) =>
  useApi<VisaoDaPalavra>(termo ? `/api/empresas/${empresa}/mercado/seo/palavra?${q({ termo, parte: "visao" })}` : null)
export const useIdeiasDePalavras = (empresa: string, termo: string | null, tipo: TipoDeIdeia) =>
  useApi<{ palavras: Palavra[] }>(termo ? `/api/empresas/${empresa}/mercado/seo/palavra?${q({ termo, parte: tipo })}` : null)
export const useIdeiasDeConteudo = (empresa: string, termo: string | null) =>
  useApi<{ ideias: IdeiaDeConteudo[] }>(termo ? `/api/empresas/${empresa}/mercado/seo/palavra?${q({ termo, parte: "conteudo" })}` : null)

export const useBacklinks = (empresa: string, dominio: string | null) =>
  useApi<VisaoDeBacklinks>(dominio ? `/api/empresas/${empresa}/mercado/seo/backlinks?${q({ dominio, parte: "visao" })}` : null)
export const useOportunidades = (empresa: string, dominio: string | null, concorrentes?: string[]) =>
  useApi<{ oportunidades: Oportunidade[]; concorrentes: string[] }>(
    dominio ? `/api/empresas/${empresa}/mercado/seo/backlinks?${q({ dominio, parte: "oportunidades", concorrentes: concorrentes?.join(",") })}` : null,
  )

export const usePalavrasAcompanhadas = (empresa: string) => useApi<{ palavras: PalavraAcompanhada[] }>(`/api/empresas/${empresa}/mercado/palavras`)
export const usePalavrasSugeridas = (empresa: string, ligado: boolean) => useApi<{ sugestoes: PalavraSugerida[] }>(ligado ? `/api/empresas/${empresa}/mercado/palavras/sugestoes` : null)
export const useAuditoria = (empresa: string) => useApi<{ auditoria: Auditoria | null }>(`/api/empresas/${empresa}/mercado/auditoria`)

export const useTendencias = (empresa: string) => useApi<TendenciasDaEmpresa>(`/api/empresas/${empresa}/tendencias`)
export const useTendencia = (empresa: string, termos: string[], periodo: PeriodoDaTendencia) =>
  useApi<Tendencia>(termos.length ? `/api/empresas/${empresa}/tendencias/explorar?${q({ termos: termos.join(","), periodo })}` : null)
export const useRelacionados = (empresa: string, termo: string | null, periodo: PeriodoDaTendencia) =>
  useApi<Relacionados>(termo ? `/api/empresas/${empresa}/tendencias/relacionados?${q({ termo, periodo })}` : null)

// ─── Mudanças ────────────────────────────────────────────────────────────────────────────────────────────────

export const salvarProjeto = (empresa: string, p: { dominio?: string; etapa?: number }) =>
  chamarApi<{ dominio: string; etapa: number }>(`/api/empresas/${empresa}/mercado/projeto`, { method: "PUT", corpo: p })
/** Junta ao andamento do projeto (PD-159): a etapa feita ou pulada, a resposta da configuração rápida, o polegar. */
export const salvarAndamento = (
  empresa: string,
  a: { etapas?: Partial<Record<ChaveDaEtapa, EstadoDaEtapa | null>>; segmentacao?: { [K in keyof Segmentacao]?: Segmentacao[K] | null }; avaliacoes?: Partial<Record<CampoAvaliado, "util" | "nao_util" | null>> },
) => chamarApi<Andamento>(`/api/empresas/${empresa}/mercado/andamento`, { method: "PATCH", corpo: a })
export const adicionarConcorrentes = (empresa: string, dominios: string[], origem: "sugerido" | "manual" | "csv", nomes?: (string | null)[]) =>
  chamarApi<{ id: string; dominio: string }[]>(`/api/empresas/${empresa}/mercado/concorrentes`, { method: "POST", corpo: { dominios, origem, nomes } })
export const renomearConcorrente = (id: string, nome: string) => chamarApi(`/api/mercado/concorrentes/${id}`, { method: "PATCH", corpo: { nome } })
export const removerConcorrente = (id: string) => chamarApi(`/api/mercado/concorrentes/${id}`, { method: "DELETE" })
export const gerarDossie = (id: string) => chamarApi<{ dossie: Dossie }>(`/api/mercado/concorrentes/${id}/dossie`, { method: "POST" })
export const confirmarPagina = (concorrente: string, p: { plataforma: Plataforma; idExterno: string; nome: string; extra?: Record<string, unknown> }) =>
  chamarApi<{ id: string }>(`/api/mercado/concorrentes/${concorrente}/paginas`, { method: "POST", corpo: p })
/** A prévia da conta de um link colado (PD-192): nome, foto, ID e anúncios ativos no Brasil. */
export const resolverLinkDaPagina = (concorrente: string, link: string) =>
  chamarApi<{ candidata: PaginaCandidata }>(`/api/mercado/concorrentes/${concorrente}/paginas/resolver`, { method: "POST", corpo: { link } })
export const removerPagina = (id: string) => chamarApi(`/api/mercado/paginas/${id}`, { method: "DELETE" })
export const salvarPalavras = (empresa: string, palavras: string[]) => chamarApi<{ adicionadas: number }>(`/api/empresas/${empresa}/mercado/palavras`, { method: "POST", corpo: { palavras } })
export const removerPalavra = (id: string) => chamarApi(`/api/mercado/palavras/${id}`, { method: "DELETE" })
export const conferirPosicoes = (empresa: string) => chamarApi(`/api/empresas/${empresa}/mercado/palavras/conferir`, { method: "POST" })
export const comecarAuditoria = (empresa: string) => chamarApi(`/api/empresas/${empresa}/mercado/auditoria`, { method: "POST" })
export const salvarAcompanhamento = (empresa: string, a: { tipo: Acompanhamento["tipo"]; alvo: string; concorrente?: string; rotulo?: string }) =>
  chamarApi<{ id: string }>(`/api/empresas/${empresa}/mercado/acompanhamentos`, { method: "POST", corpo: a })
export const verificarAcompanhamento = (id: string) => chamarApi(`/api/mercado/acompanhamentos/${id}/verificar`, { method: "POST" })
export const removerAcompanhamento = (id: string) => chamarApi(`/api/mercado/acompanhamentos/${id}`, { method: "DELETE" })
export const salvarTermo = (empresa: string, termo: string) => chamarApi<{ id: string; termo: string }>(`/api/empresas/${empresa}/tendencias/termos`, { method: "POST", corpo: { termo } })
export const removerTermo = (id: string) => chamarApi(`/api/tendencias/termos/${id}`, { method: "DELETE" })

/** O que dizer quando uma mudança falhou. */
export function textoDaFalha(erro: string): string {
  const t: Record<string, string> = {
    limite_concorrentes: "Cabem 10 concorrentes por empresa. Remova um para pôr outro.",
    limite_paginas: "Cabem 3 contas por plataforma em cada concorrente. Tire uma para confirmar outra.",
    link_de_anuncio: "Esse link é de um anúncio só. Na Biblioteca de Anúncios, abra a página do anunciante e cole o link dela.",
    link_nao_e_pagina: "Esse link não é de uma página do Facebook, de um perfil do Instagram nem da Biblioteca de Anúncios.",
    pagina_nao_encontrada: "Não achei essa página na Biblioteca de Anúncios. Confira o link ou cole o da Biblioteca, que tem o ID da página.",
    limite_palavras: "Cabem 50 palavras-chave por empresa.",
    limite_termos: "Cabem 20 termos por empresa.",
    limite_acompanhamentos: "Cabem 30 acompanhamentos por empresa.",
    dominio_invalido: "Use um domínio, como exemplo.com.br.",
    dados_invalidos: "Confira o que foi digitado.",
    sem_permissao: "Você não tem acesso a esta empresa.",
    ja_aberto: "Já há uma auditoria rodando.",
    limite_de_envios: "Já foi feito hoje. Tente de novo amanhã.",
    ia_sem_configuracao: "A IA do espaço não está ligada. Conecte em Integrações › Inteligência artificial.",
    ia_limite_da_reserva: "A reserva de IA da The Growth acabou este mês. Quem gerencia o espaço conecta a chave em Integrações › Inteligência artificial.",
    sem_material: "Não deu para ler o site do concorrente nem achar dado de SEO dele.",
  }
  return t[erro] ?? textoDoErroDoMercado(erro).texto
}

/** Lê um CSV simples (uma coluna de domínios, com ou sem nome ao lado); ignora o cabeçalho. */
export function lerCsvDeDominios(texto: string): { dominio: string; nome: string | null }[] {
  const vistos = new Set<string>()
  return texto
    .split(/\r?\n/)
    .map((l) => l.split(/[;,\t]/).map((c) => c.trim().replace(/^"|"$/g, "")))
    .map((cs) => {
      const i = cs.findIndex((c) => dominioDe(c))
      if (i < 0) return null
      const dominio = dominioDe(cs[i])!
      const nome = cs.find((c, j) => j !== i && c && !dominioDe(c)) ?? null
      return { dominio, nome }
    })
    .filter((x): x is { dominio: string; nome: string | null } => !!x && !vistos.has(x.dominio) && Boolean(vistos.add(x.dominio)))
}

/** O anúncio na biblioteca pública de origem (para conferir, ver o vídeo, as variações). */
export function linkDaBiblioteca(a: Pick<Anuncio, "idExterno" | "pagina">): string {
  if (a.pagina.plataforma === "meta") return `https://www.facebook.com/ads/library/?id=${encodeURIComponent(a.idExterno)}`
  if (a.pagina.plataforma === "google") return `https://adstransparency.google.com/advertiser/${encodeURIComponent(a.pagina.idExterno)}/creative/${encodeURIComponent(a.idExterno)}?region=BR`
  return `https://www.linkedin.com/ad-library/detail/${encodeURIComponent(a.idExterno)}`
}

/** A página do anunciante na biblioteca de origem. */
export function linkDaPagina(p: Pick<PaginaQueAnuncia, "plataforma" | "idExterno">): string {
  if (p.plataforma === "meta") return `https://www.facebook.com/ads/library/?active_status=active&ad_type=all&country=BR&search_type=page&view_all_page_id=${encodeURIComponent(p.idExterno)}`
  if (p.plataforma === "google") return `https://adstransparency.google.com/advertiser/${encodeURIComponent(p.idExterno)}?region=BR`
  return `https://www.linkedin.com/ad-library/search?accountOwner=${encodeURIComponent(p.idExterno)}&countries=BR`
}
