import { chamarApi } from "@/lib/conta/api"
import { supabase } from "@/lib/conta/cliente"
import { useApi } from "@/lib/conta/dados"

// Conteúdo (PD-094): Formações, certificados, o "baixado" de Processos e os pedidos de Serviços, lidos da API
// (server/rotas/conteudo.ts · server/rotas/servicos.ts). Progresso, posição, anotação e certificado são da pessoa, no
// banco; o catálogo é escrito pela equipe da The Growth em /learn/editar. Nada aqui vem de `src/mocks`.

/** Categorias do PRD v2 (§ 4 Formações), na ordem do PRD; as mesmas do banco. */
export const CATEGORIAS = ["Tráfego Pago", "Tráfego Orgânico", "Growth", "E-commerce", "Gestão de CRM"] as const
export type Categoria = (typeof CATEGORIAS)[number]
export const NIVEIS = ["Básico", "Intermediário", "Avançado"] as const
export type Nivel = (typeof NIVEIS)[number]

/** O vídeo da aula como a API reconhece a URL: o endereço de incorporar (ou o do arquivo). */
export type Video = { provedor: "youtube" | "vimeo" | "panda" | "arquivo"; id: string | null; url: string }

/** A formação no catálogo, com o progresso de quem pede. */
export type ResumoDaFormacao = {
  id: string
  slug: string
  titulo: string
  descricao: string
  categoria: Categoria
  nivel: Nivel
  professor: string
  resultados: string[]
  destaque: boolean
  ordem: number
  publicada: boolean
  atualizadaEm: string
  totalDeAulas: number
  segundos: number
  concluidas: number
  /** Slug da última aula em que a pessoa mexeu. */
  ultimaAula: string | null
  atividadeEm: string | null
  certificado: { codigo: string; emitidoEm: string } | null
}

export type Aula = {
  id: string
  slug: string
  modulo: string
  titulo: string
  resumo: string
  segundos: number
  videoUrl: string | null
  video: Video | null
  ordem: number
  posicaoSeg: number
  concluidaEm: string | null
  anotacao: string | null
}
export type Modulo = { titulo: string; aulas: Aula[] }
export type Formacao = ResumoDaFormacao & { modulos: Modulo[] }

export type Certificado = { codigo: string; formacao: string | null; titulo: string; nome: string; professor: string; cargaSeg: number; emitidoEm: string }
export type CertificadoValidado = { codigo: string; nome: string; formacao: string; cargaSeg: number; emitidoEm: string; professor: string }

export type Baixado = { material: string; baixadoEm: string; vezes: number }

export type StatusDoPedido = "em_analise" | "proposta_enviada" | "fechado" | "cancelado"
export const STATUS_DO_PEDIDO: Record<StatusDoPedido, string> = { em_analise: "Em análise", proposta_enviada: "Proposta enviada", fechado: "Fechado", cancelado: "Cancelado" }
export type PedidoDeServico = { id: string; servico: string; necessidade: string; contato: string | null; status: StatusDoPedido; pedidoEm: string; atualizadoEm?: string; pessoa: string | null }

// ─── Leitura ──────────────────────────────────────────────────────────────────────────────────────────────────

/** O catálogo publicado com o progresso; `equipe` = a pessoa edita o catálogo (e vê os rascunhos). */
export const useFormacoes = () => useApi<{ formacoes: ResumoDaFormacao[]; equipe: boolean }>("/api/formacoes")
export const useFormacao = (slug: string | null) => useApi<Formacao>(slug ? `/api/formacoes/${encodeURIComponent(slug)}` : null)
export const useMeusCertificados = () => useApi<{ certificados: Certificado[] }>("/api/certificados")
export const useCertificadoPublico = (codigo: string) => useApi<CertificadoValidado>(`/api/certificados/${encodeURIComponent(codigo)}`)
export const useMateriaisBaixados = () => useApi<{ baixados: Baixado[] }>("/api/materiais/baixados")
export const usePedidosDeServico = (empresa: string | null) => useApi<{ pedidos: PedidoDeServico[] }>(empresa ? `/api/empresas/${empresa}/servicos/pedidos` : null)

// ─── O que a pessoa faz ───────────────────────────────────────────────────────────────────────────────────────

/** Conclui a aula; a última emite o certificado. `pedeNome`: tudo concluído, mas o perfil não tem nome (o certificado nunca sai com o e-mail). */
export const concluirAula = (aula: string) =>
  chamarApi<{ concluidas: number; totalDeAulas: number; certificado: { codigo: string; emitidoEm: string } | null; pedeNome: boolean }>(`/api/aulas/${aula}/concluir`, { method: "POST" })
/** Emite o certificado devido; `nome` vira o nome do perfil e o do certificado. */
export const emitirCertificado = (formacao: string, nome?: string) =>
  chamarApi<{ codigo: string; emitidoEm: string }>(`/api/formacoes/${formacao}/certificado`, { method: "POST", corpo: nome ? { nome } : {} })
export const salvarAnotacao = (aula: string, texto: string) => chamarApi(`/api/aulas/${aula}/anotacao`, { method: "PUT", corpo: { texto } })
export const salvarPosicao = (aula: string, segundos: number) => chamarApi(`/api/aulas/${aula}/posicao`, { method: "PUT", corpo: { segundos: Math.max(0, Math.floor(segundos)) } })

/**
 * O token da sessão guardado para a saída da página: no `pagehide` não dá tempo de pedir a sessão ao Supabase, e o
 * `fetch` com `keepalive` precisa sair na hora. A aula chama `prepararSaida` ao abrir e a cada posição salva; a troca
 * do token (ele vence em 1 h e o Supabase renova) chega pelo `onAuthStateChange`.
 */
let tokenDaSaida: string | null = null
let ouvindoSessao = false
export async function prepararSaida() {
  if (!supabase) return
  if (!ouvindoSessao) {
    ouvindoSessao = true
    supabase.auth.onAuthStateChange((_evento, sessao) => {
      tokenDaSaida = sessao?.access_token ?? null
    })
  }
  tokenDaSaida = (await supabase.auth.getSession()).data.session?.access_token ?? null
}
/** Guarda a posição quando a página fecha ou some (aba trocada, celular bloqueado). Melhor esforço. */
export function salvarPosicaoAoSair(aula: string, segundos: number) {
  if (!tokenDaSaida) return
  try {
    void fetch(`/api/aulas/${aula}/posicao`, {
      method: "PUT",
      keepalive: true,
      headers: { Authorization: `Bearer ${tokenDaSaida}`, "Content-Type": "application/json" },
      body: JSON.stringify({ segundos: Math.max(0, Math.floor(segundos)) }),
    }).catch(() => undefined)
  } catch {
    /* navegador sem keepalive: a posição salva a cada 10 s já cobre */
  }
}

export const registrarDownload = (material: string) => chamarApi(`/api/materiais/${encodeURIComponent(material)}/baixado`, { method: "POST" })

export const pedirServico = (empresa: string, p: { servico: string; necessidade: string; contato?: string }) =>
  chamarApi<{ pedido: PedidoDeServico }>(`/api/empresas/${empresa}/servicos/pedidos`, { method: "POST", corpo: p })

// ─── Edição do catálogo (equipe da plataforma) ────────────────────────────────────────────────────────────────

export type DadosDaFormacao = {
  slug?: string
  titulo: string
  descricao: string
  categoria: Categoria
  nivel: Nivel
  professor: string
  resultados: string[]
  destaque: boolean
  ordem: number
}
export type DadosDaAula = { modulo: string; slug?: string; titulo: string; resumo: string; segundos: number; videoUrl: string | null }

export const useCatalogoDaEquipe = (ligado: boolean) => useApi<{ formacoes: ResumoDaFormacao[] }>(ligado ? "/api/conteudo/formacoes" : null)
export const useFormacaoDaEquipe = (id: string | null) => useApi<Formacao>(id ? `/api/conteudo/formacoes/${id}` : null)
export const useEquipeDaPlataforma = () => useApi<{ equipe: boolean }>("/api/eu/equipe-da-plataforma")

export const criarFormacao = (d: DadosDaFormacao) => chamarApi<{ id: string; slug: string }>("/api/conteudo/formacoes", { method: "POST", corpo: d })
export const editarFormacao = (id: string, d: DadosDaFormacao) => chamarApi<{ id: string; slug: string }>(`/api/conteudo/formacoes/${id}`, { method: "PUT", corpo: d })
export const excluirFormacao = (id: string) => chamarApi(`/api/conteudo/formacoes/${id}`, { method: "DELETE" })
export const publicarFormacao = (id: string, publicada: boolean) => chamarApi(`/api/conteudo/formacoes/${id}/publicar`, { method: "POST", corpo: { publicada } })
export const ordenarAulas = (id: string, aulas: string[]) => chamarApi(`/api/conteudo/formacoes/${id}/ordem`, { method: "PUT", corpo: { aulas } })
export const criarAula = (formacao: string, d: DadosDaAula) => chamarApi<{ id: string; slug: string; video: Video | null }>(`/api/conteudo/formacoes/${formacao}/aulas`, { method: "POST", corpo: d })
export const editarAula = (id: string, d: DadosDaAula) => chamarApi<{ id: string; slug: string; video: Video | null }>(`/api/conteudo/aulas/${id}`, { method: "PUT", corpo: d })
export const excluirAula = (id: string) => chamarApi(`/api/conteudo/aulas/${id}`, { method: "DELETE" })

/** O texto de cada código de erro da API de conteúdo (a tela escolhe o texto · ADR-002). */
export function textoDoErro(erro: string): string {
  switch (erro) {
    case "slug_em_uso":
      return "Esse endereço já está em uso. Escolha outro."
    case "slug_reservado":
      return "Esse endereço é usado pelo app. Escolha outro no campo Endereço."
    case "nome_obrigatorio":
      return "Diga o seu nome para sair no certificado."
    case "aulas_pendentes":
      return "Ainda há aulas para concluir nesta formação."
    case "formacao_sem_aulas":
      return "A formação publicada precisa de ao menos uma aula."
    case "aula_sem_video":
      return "Para publicar, todas as aulas precisam de vídeo."
    case "video_invalido":
      return "Use um link do YouTube, do Vimeo, do Panda Video ou um arquivo .mp4 ou .webm (https)."
    case "dados_invalidos":
      return "Confira os campos e tente de novo."
    case "pedido_pendente":
      return "Já há um pedido deste serviço em análise para esta empresa."
    case "sem_permissao":
      return "Você não tem permissão para isso."
    case "conteudo_sem_configuracao":
      return "A edição do catálogo não está configurada neste ambiente."
    case "nao_encontrado":
      return "Não encontramos este item. Ele pode ter sido apagado."
    case "sem_sessao":
      return "Sua sessão terminou. Entre de novo."
    case "sem_conexao":
      return "Sem conexão. Confira a internet e tente de novo."
    default:
      return "Não foi possível agora. Tente de novo."
  }
}

// ─── Formato ──────────────────────────────────────────────────────────────────────────────────────────────────

const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"]
const diaEmBrasilia = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit" })

/** "16 out 2026", no fuso de Brasília. */
export function dataCurta(iso: string, comAno = true): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ""
  const [a, m, dia] = diaEmBrasilia.format(d).split("-")
  return `${Number(dia)} ${MESES[Number(m) - 1]}${comAno ? ` ${a}` : ""}`
}

/** "1h10" · "50min": a duração de uma formação, arredondada ao minuto. */
export function duracao(segundos: number): string {
  const min = Math.round(segundos / 60)
  const h = Math.floor(min / 60)
  const m = min % 60
  if (!h) return `${m}min`
  return m ? `${h}h${String(m).padStart(2, "0")}` : `${h}h`
}

/** "14:05": a duração da aula. */
export function relogio(segundos: number): string {
  const s = Math.max(0, Math.floor(segundos))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const ss = String(s % 60).padStart(2, "0")
  return h ? `${h}:${String(m).padStart(2, "0")}:${ss}` : `${m}:${ss}`
}

/** "14:05" ou "1:02:30" → segundos; texto inválido = nulo. */
export function lerRelogio(texto: string): number | null {
  const t = texto.trim()
  if (!t) return null
  if (/^\d+$/.test(t)) return Number(t) * 60
  const p = t.split(":").map((x) => (/^\d{1,2}$/.test(x) ? Number(x) : NaN))
  if (p.some(Number.isNaN) || p.length < 2 || p.length > 3) return null
  const [h, m, s] = p.length === 3 ? p : [0, p[0], p[1]]
  if (m > 59 && p.length === 3) return null
  if (s > 59) return null
  return h * 3600 + m * 60 + s
}

const semAcento = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")
/** Busca sem acento e sem caixa. */
export const contem = (texto: string, termo: string) => !termo.trim() || semAcento(texto).includes(semAcento(termo.trim()))
