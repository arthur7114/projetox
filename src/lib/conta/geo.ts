import { chamarApi } from "@/lib/conta/api"
import { useApi } from "@/lib/conta/dados"

// Monitor de GEO/AEO (PD-117 a PD-121 · contratos 17G e 17G.1), lido da API (server/rotas/geo.ts): as perguntas por
// tema, as marcas acompanhadas, as IAs e a agenda, as rodadas de coleta e o painel da última. Os tipos espelham os do
// servidor (server/geo/metricas.ts).

export const MOTORES = ["chatgpt", "gemini", "google_resumo", "google_modo_ia"] as const
export type Motor = (typeof MOTORES)[number]

/** O nome de cada IA na tela (PD-023: "AI Overviews" e "AI Mode" no nome que o Google usa em português). */
export const NOME_DO_MOTOR: Record<Motor, string> = {
  chatgpt: "ChatGPT",
  gemini: "Gemini",
  google_resumo: "Visão geral do Google",
  google_modo_ia: "Modo IA do Google",
}

/** `doMercado`: o concorrente veio do Mercado e entrou sozinho (PD-222); tirar do monitor não tira de lá. */
export type Marca = { id: string; tipo: "propria" | "concorrente"; nome: string; apelidos: string[]; dominios: string[]; doMercado: boolean }
export type Tema = { id: string; nome: string }
export type Pergunta = { id: string; tema: string | null; texto: string; origem: "sugerida" | "propria" | "csv"; ativa: boolean; criadaEm: string }
export type Rodada = {
  id: string
  por: "agenda" | "pessoa"
  estado: "pedida" | "coletando" | "analisando" | "pronta" | "erro"
  erro: string | null
  criadaEm: string
  concluidaEm: string | null
  respostas: number
  prontas: number
  /** Respostas que falharam nesta rodada. */
  falhas: number
}

export type Taxa = { valor: number | null; base: number }
export type EstadoNaPergunta = "aparece" | "nao_aparece" | "sem_resposta" | "erro" | "coletando"
export type Recomendacao = { titulo: string; porque: string; acao: string }
/** Uma mudança por pergunta e IA entre a coleta e a anterior (PD-220). */
export type Mudanca = { tipo: "entrou" | "saiu" | "concorrente_entrou"; pergunta: string | null; texto: string; motor: Motor; marca?: { id: string; nome: string } }

export type EstadoDaAcao = "a_fazer" | "andamento" | "feita" | "descartada"
/** O que fazer para aparecer mais (PD-224), com estado; a coleta que fecha propõe, a pessoa decide. */
export type Acao = {
  id: string
  rodada: string | null
  grupo: "conteudo" | "fontes" | "tecnico" | "fato"
  oportunidade: "alta" | "media" | "baixa"
  titulo: string
  porque: string
  acao: string
  perguntas: string[]
  dominio: string | null
  origem: "ia" | "regra"
  estado: EstadoDaAcao
  criadaEm: string
  mudadaEm: string | null
  mudadaPor: string | null
}

export type Painel = {
  rodada: { id: string; em: string; estado: "coletando" | "analisando" | "pronta" }
  anterior: { id: string; em: string } | null
  presenca: Taxa & { anterior: number | null }
  participacao: Taxa & { anterior: number | null }
  fontes: { dominios: number; respostasComVoce: number; respostasComFonte: number }
  respostas: { validas: number; semIa: number; total: number }
  porMotor: { motor: Motor; presenca: Taxa; anterior: number | null; semIa: number; falhas: number }[]
  evolucao: { rodada: string; em: string; todas: number | null; porMotor: Partial<Record<Motor, number | null>> }[]
  marcas: { id: string | null; nome: string; tipo: "propria" | "concorrente" | "outra"; presenca: number; participacao: number | null; recomendada: number; respostas: number }[]
  perguntas: {
    id: string | null
    texto: string
    tema: string | null
    motores: Partial<Record<Motor, { estado: EstadoNaPergunta; resposta: string; quem: string[] }>>
    historico: { rodada: string; em: string; aparece: number; de: number }[]
  }[]
  dominios: { dominio: string; respostas: number; marca: { id: string; nome: string; tipo: "propria" | "concorrente" } | null; paginas: { url: string; titulo: string | null; respostas: number }[] }[]
  recomendacoes: { itens: Recomendacao[]; origem: "ia" | "regra" }
  mudancas: Mudanca[]
}

export type MonitorDeGeo = {
  /**
   * "pendente": a plataforma ainda não configurou a DataForSEO (ou a chave secreta do banco). "parada": a DataForSEO
   * recusou a conta, o login ou o saldo; as perguntas esperam na fila e o Rodar agora fica bloqueado (PD-221).
   */
  coleta: "pronta" | "pendente" | "parada"
  /** Desde quando a coleta está parada do nosso lado, e o código da fonte. */
  fonteParada: { desde: string; motivo: string } | null
  /** A IA do espaço (ou a da plataforma) responde: sugestões e extração completa. */
  ia: boolean
  monitor: { ativo: boolean; motores: Motor[]; proximaEm: string | null }
  limite: { usadas: number; limite: number }
  /** Nulo: há coleta aberta. */
  podeRodarEm: string | null
  marcas: Marca[]
  temas: Tema[]
  perguntas: Pergunta[]
  rodadas: Rodada[]
  painel: Painel | null
  acoes: Acao[]
}

export type RespostaAberta = {
  id: string
  pergunta: string
  tema: string | null
  motor: Motor
  estado: string
  texto: string | null
  modelo: string | null
  recebidaEm: string | null
  mencoes: { marca: string | null; nome: string; recomendada: boolean; tom: "positivo" | "neutro" | "negativo"; trecho: string | null; tipo?: "marca" | "canal" }[]
  citacoes: { url: string; dominio: string; titulo: string | null; marca: string | null }[]
}

export type TemaSugerido = { nome: string; perguntas: string[] }

/** Com `rodada`, o painel é o da coleta escolhida no seletor, comparada com a anterior a ela. */
export const useMonitorDeGeo = (empresa: string, rodada?: string | null) =>
  useApi<MonitorDeGeo>(`/api/empresas/${empresa}/geo${rodada ? `?rodada=${encodeURIComponent(rodada)}` : ""}`)
export const useRespostaDoGeo = (id: string | null) => useApi<RespostaAberta>(id ? `/api/geo/respostas/${id}` : null)

export const sugerirPerguntas = (empresa: string, tema?: string) =>
  chamarApi<{ temas: TemaSugerido[] }>(`/api/empresas/${empresa}/geo/sugestoes`, { method: "POST", corpo: tema ? { tema } : {} })
export const adicionarPerguntas = (empresa: string, itens: { texto: string; tema: string | null; origem: Pergunta["origem"] }[]) =>
  chamarApi<{ adicionadas: number; repetidas: number }>(`/api/empresas/${empresa}/geo/perguntas`, { method: "POST", corpo: { itens } })
export const mudarPergunta = (id: string, ativa: boolean, tema: string | null) => chamarApi(`/api/geo/perguntas/${id}`, { method: "PATCH", corpo: { ativa, tema } })
export const excluirPergunta = (id: string) => chamarApi(`/api/geo/perguntas/${id}`, { method: "DELETE" })
export const renomearTema = (id: string, nome: string) => chamarApi(`/api/geo/temas/${id}`, { method: "PATCH", corpo: { nome } })
export const excluirTema = (id: string) => chamarApi(`/api/geo/temas/${id}`, { method: "DELETE" })
export const salvarMarca = (empresa: string, marca: string | null, dados: { nome: string; apelidos: string[]; dominios: string[] }) =>
  chamarApi<{ id: string }>(marca ? `/api/empresas/${empresa}/geo/marcas/${marca}` : `/api/empresas/${empresa}/geo/marcas`, { method: marca ? "PATCH" : "POST", corpo: dados })
export const excluirMarca = (id: string) => chamarApi(`/api/geo/marcas/${id}`, { method: "DELETE" })
/**
 * O Desfazer da exclusão (DESIGN.md › Row actions): adiciona as perguntas de volta, no tema de antes (o tema volta pelo
 * nome), e desliga as que estavam desligadas. A pergunta volta com outro id; o histórico das respostas segue pelo texto.
 */
export async function voltarPerguntas(empresa: string, itens: { texto: string; tema: string | null; origem: Pergunta["origem"]; ativa: boolean }[]) {
  const r = await adicionarPerguntas(empresa, itens.map(({ texto, tema, origem }) => ({ texto, tema, origem })))
  if (!r.ok) return r
  const desligadas = new Set(itens.filter((i) => !i.ativa).map((i) => i.texto.toLowerCase().trim()))
  if (desligadas.size) {
    const atual = await chamarApi<MonitorDeGeo>(`/api/empresas/${empresa}/geo`)
    if (atual.ok) await Promise.all(atual.dados.perguntas.filter((q) => desligadas.has(q.texto.toLowerCase().trim())).map((q) => mudarPergunta(q.id, false, q.tema)))
  }
  return r
}
export const configurarMonitor = (empresa: string, ativo: boolean, motores: Motor[]) =>
  chamarApi(`/api/empresas/${empresa}/geo/monitor`, { method: "PUT", corpo: { ativo, motores } })
export const mudarAcao = (id: string, estado: EstadoDaAcao) => chamarApi(`/api/geo/acoes/${id}`, { method: "PATCH", corpo: { estado } })

const PESO = { alta: 0, media: 1, baixa: 2 } as const
/** A ordem de "Faça esta semana" e da aba Ações: em andamento, depois a oportunidade, e a da IA (mais específica) antes da regra. */
export const emOrdemDeAcao = (acoes: Acao[]) =>
  [...acoes].sort((a, b) => Number(b.estado === "andamento") - Number(a.estado === "andamento") || PESO[a.oportunidade] - PESO[b.oportunidade] || Number(b.origem === "ia") - Number(a.origem === "ia"))

export const NOME_DO_GRUPO: Record<Acao["grupo"], string> = { conteudo: "Conteúdo do site", fontes: "Fontes de terceiros", tecnico: "Técnico", fato: "Fato errado" }
export const NOME_DA_OPORTUNIDADE: Record<Acao["oportunidade"], string> = { alta: "alta", media: "média", baixa: "baixa" }

/**
 * O pedido que "Fazer com agente" leva ao agente (o Planejador de conteúdo): a ação, o porquê e, de cada pergunta ligada,
 * quem as IAs citam no lugar da marca e as fontes que elas usam. O agente recebe isso como a primeira mensagem.
 */
export function pedidoDaAcao(a: Acao, painel: Painel | null, marca: string | null): string {
  const linhas = [`Quero fazer esta ação do Monitor de GEO/AEO para aparecer mais nas respostas das IAs${marca ? ` (a marca é ${marca})` : ""}.`, "", `Ação: ${a.titulo}`, `Porque: ${a.porque}`, `O que fazer: ${a.acao}`]
  const perguntas = painel?.perguntas.filter((q) => q.id && a.perguntas.includes(q.id)) ?? []
  if (perguntas.length) {
    linhas.push("", "Perguntas que os clientes fazem às IAs:")
    for (const q of perguntas) {
      const quem = [...new Set(Object.values(q.motores).flatMap((m) => m?.quem ?? []))].slice(0, 5)
      linhas.push(`- "${q.texto}"${quem.length ? `: as IAs citam ${quem.join(", ")}` : ""}`)
    }
  }
  const fontes = a.dominio ? [a.dominio] : (painel?.dominios.filter((d) => d.marca?.tipo !== "propria").slice(0, 5).map((d) => d.dominio) ?? [])
  if (fontes.length) linhas.push("", `Sites que as IAs citam: ${fontes.join(", ")}.`)
  linhas.push("", "Escreva o plano e o primeiro rascunho do conteúdo.")
  return linhas.join("\n")
}

export const rodarAgora = (empresa: string) => chamarApi<{ rodada: string }>(`/api/empresas/${empresa}/geo/rodar`, { method: "POST" })

/** O texto de cada erro da API nesta área (a API devolve o código). */
export function textoDoErro(erro: string): string {
  switch (erro) {
    case "limite_perguntas":
      return "Passa do limite de perguntas do espaço de trabalho. Desligue ou exclua outras antes."
    case "limite_temas":
      return "Chegou ao limite de 20 temas."
    case "limite_concorrentes":
      return "Chegou ao limite de 10 concorrentes."
    case "ja_registrada":
      return "Já existe com esse nome."
    case "rodada_recente":
      return "A última coleta pedida foi há menos de 24 horas."
    case "ja_aberto":
      return "Já há uma coleta em andamento."
    case "sem_perguntas":
      return "Ligue pelo menos uma pergunta antes de coletar."
    case "coleta_parada":
      return "A coleta está parada do nosso lado. Avisamos quando voltar."
    case "geo_sem_configuracao":
      return "A coleta ainda não está configurada na plataforma."
    case "ia_sem_configuracao":
      return "A IA do espaço não está configurada."
    case "ia_limite_da_reserva":
      return "A reserva de IA da The Growth acabou este mês. Quem gerencia o espaço conecta a chave em Integrações › Inteligência artificial."
    case "ia_chave_recusada":
    case "ia_sem_saldo_openrouter":
    case "ia_modelo_indisponivel":
      return "A IA do espaço recusou o pedido. Quem gerencia o espaço confere em Integrações › Inteligência artificial."
    case "dados_invalidos":
      return "Confira o que foi digitado."
    case "sem_conexao":
      return "Sem conexão com a internet."
    default:
      return "Não deu certo agora. Tente de novo."
  }
}

/**
 * Perguntas de um CSV ou de uma lista colada: uma por linha; com duas colunas (vírgula, ponto e vírgula ou tab), a
 * primeira é o tema e a segunda a pergunta, quando a primeira é curta. Linha de cabeçalho ("tema", "pergunta") sai.
 */
export function lerCsv(conteudo: string): { texto: string; tema: string | null }[] {
  const linhas = (conteudo.charCodeAt(0) === 0xfeff ? conteudo.slice(1) : conteudo).split(/\r?\n/)
  const vistas = new Set<string>()
  const saida: { texto: string; tema: string | null }[] = []
  for (const bruta of linhas) {
    const linha = bruta.trim()
    if (!linha) continue
    const partes = linha.split(/[;\t]|,(?=(?:[^"]*"[^"]*")*[^"]*$)/).map((p) => p.trim().replace(/^"|"$/g, "").replace(/""/g, '"').trim())
    let tema: string | null = null
    let texto = linha.replace(/^"|"$/g, "")
    if (partes.length >= 2 && partes[0].length <= 80 && partes[1].length >= 5) {
      tema = partes[0] || null
      texto = partes.slice(1).join(", ")
    }
    if (/^(tema|t[oó]pico)$/i.test(tema ?? "") || /^(pergunta|prompt)s?$/i.test(texto)) continue
    texto = texto.replace(/\s+/g, " ").trim()
    if (texto.length < 5 || texto.length > 300 || vistas.has(texto.toLowerCase())) continue
    vistas.add(texto.toLowerCase())
    saida.push({ texto, tema })
  }
  return saida.slice(0, 200)
}

export const porcento = (v: number | null) => (v === null ? "—" : `${Math.round(v)}%`)

/** "+4 p.p." · "−2 p.p." · "igual": a diferença em pontos percentuais para a coleta anterior. */
export function variacao(atual: number | null, anterior: number | null): { texto: string; tom: "good" | "bad" | "neutral" } | null {
  if (atual === null || anterior === null) return null
  const d = Math.round(atual - anterior)
  if (d === 0) return { texto: "igual à coleta anterior", tom: "neutral" }
  return { texto: `${d > 0 ? "+" : "−"}${Math.abs(d)} p.p. vs coleta anterior`, tom: d > 0 ? "good" : "bad" }
}

export const dataCurta = (iso: string) => new Date(iso).toLocaleDateString("pt-BR", { day: "numeric", month: "short", timeZone: "America/Sao_Paulo" }).replace(".", "")
export const diaDaSemana = (iso: string) =>
  new Date(iso).toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "short", timeZone: "America/Sao_Paulo" }).replace(".", "")
