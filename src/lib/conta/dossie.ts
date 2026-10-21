import { chamarApi } from "@/lib/conta/api"
import { supabase } from "@/lib/conta/cliente"
import { useApi } from "@/lib/conta/dados"

// O dossiê da empresa (PD-129 · contrato em server/ia/dossie.ts): o que a IA e os agentes sabem do negócio. A IA gera a
// partir do site ou perguntando; a pessoa revisa e salva. Gerar e conversar não salvam: só o PUT grava.

export const TIPOS_DE_NEGOCIO = [
  { id: "ecommerce", nome: "Loja virtual" },
  { id: "servicos", nome: "Serviços" },
  { id: "saas", nome: "Software por assinatura" },
  { id: "negocio_local", nome: "Negócio local" },
  { id: "infoproduto", nome: "Cursos e infoprodutos" },
  { id: "industria", nome: "Indústria ou venda para empresas" },
  { id: "outro", nome: "Outro" },
] as const
export type TipoDeNegocio = (typeof TIPOS_DE_NEGOCIO)[number]["id"]

export type Dossie = {
  marca: string | null
  dominio: string | null
  site: string | null
  tipoDeNegocio: TipoDeNegocio | null
  segmento: string | null
  idioma: string | null
  local: string | null
  sobre: string | null
  produtos: string | null
  topicos: string[]
  vantagem: string | null
  clientesAlvo: string | null
  objetivos: string | null
}

export type DossieSalvo = Dossie & { empresa: string; origem: "site" | "conversa" | "manual" | null; atualizadoEm: string | null; administrador: boolean }

export type FalaDaConversa = { papel: "ia" | "pessoa"; texto: string }

export const useDossie = (empresa: string) => useApi<DossieSalvo>(`/api/empresas/${empresa}/dossie`)

export const salvarDossie = (empresa: string, edicao: Partial<Dossie> & { origem?: "site" | "conversa" | "manual" }) =>
  chamarApi<DossieSalvo>(`/api/empresas/${empresa}/dossie`, { method: "PUT", corpo: edicao })

/** A IA lê o site e devolve o dossiê preenchido para revisar (não salva). */
export const gerarDossie = (empresa: string, site: string) => chamarApi<{ dossie: Dossie; paginas: string[] }>(`/api/empresas/${empresa}/dossie/gerar`, { method: "POST", corpo: { site } })

/** Um passo de verdade da leitura do site: as páginas lidas e, depois, o resumo da IA (ou o erro). */
export type PassoDaGeracao = { passo: "site"; paginas: string[] } | { passo: "resumo"; dossie: Dossie; paginas: string[] } | { erro: string }

/**
 * A IA lê o site e devolve o dossiê, avisando cada passo quando ele termina (a API responde uma linha por passo,
 * `application/x-ndjson`). Não salva. O último aviso é o resumo ou o erro.
 */
export async function gerarDossiePorPassos(empresa: string, site: string, aoPasso: (p: PassoDaGeracao) => void, sinal?: AbortSignal): Promise<void> {
  const sessao = supabase ? (await supabase.auth.getSession()).data.session : null
  const headers: Record<string, string> = { "Content-Type": "application/json", Accept: "application/x-ndjson" }
  if (sessao) headers.Authorization = `Bearer ${sessao.access_token}`
  let r: Response
  try {
    r = await fetch(`/api/empresas/${empresa}/dossie/gerar`, { method: "POST", headers, body: JSON.stringify({ site }), signal: sinal })
  } catch {
    if (!sinal?.aborted) aoPasso({ erro: "sem_conexao" })
    return
  }
  // Erro antes de começar (IA desligada, site inválido): JSON comum.
  if (!r.ok || !r.body || !r.headers.get("Content-Type")?.includes("ndjson")) {
    const json = (await r.json().catch(() => null)) as { erro?: unknown; dossie?: Dossie; paginas?: string[] } | null
    if (r.ok && json?.dossie) return aoPasso({ passo: "resumo", dossie: json.dossie, paginas: json.paginas ?? [] })
    return aoPasso({ erro: typeof json?.erro === "string" ? json.erro : r.status === 401 ? "sem_sessao" : "erro_interno" })
  }
  const leitor = r.body.getReader()
  const decodificador = new TextDecoder()
  let resto = ""
  let terminou = false
  try {
    for (;;) {
      const { value, done } = await leitor.read()
      resto += decodificador.decode(value, { stream: !done })
      const linhas = resto.split("\n")
      resto = linhas.pop() ?? ""
      for (const l of linhas) {
        if (!l.trim()) continue
        const p = JSON.parse(l) as PassoDaGeracao
        if ("erro" in p || p.passo === "resumo") terminou = true
        aoPasso(p)
      }
      if (done) break
    }
  } catch {
    if (sinal?.aborted) return
  }
  if (!terminou && !sinal?.aborted) aoPasso({ erro: "ia_sem_resposta" })
}

/** Uma vez da conversa: a próxima pergunta da IA e o dossiê com o que a pessoa contou (não salva). */
export const conversarDossie = (empresa: string, mensagens: FalaDaConversa[], dossie: Partial<Dossie>) =>
  chamarApi<{ resposta: string; dossie: Dossie; pronto: boolean }>(`/api/empresas/${empresa}/dossie/conversa`, { method: "POST", corpo: { mensagens, dossie } })

/** O texto de cada erro da IA do dossiê. */
export const ERRO_DO_DOSSIE: Record<string, string> = {
  site_invalido: "Este endereço não parece um site. Confira e tente de novo (ex.: suaempresa.com.br).",
  site_inacessivel: "Não consegui abrir o site. Ele pode estar fora do ar ou bloquear leitura automática. Preencha pela conversa ou à mão.",
  ia_sem_configuracao: "A IA do espaço está desligada. Quem gerencia o espaço conecta a chave em Integrações › Inteligência artificial.",
  ia_limite_da_reserva: "A reserva de IA da The Growth acabou este mês. Conecte a sua chave em Integrações › Inteligência artificial.",
  ia_chave_recusada: "O fornecedor da IA recusou a chave. Quem gerencia o espaço conecta de novo em Integrações › Inteligência artificial.",
  ia_sem_saldo_openrouter: "A conta da IA está sem crédito no fornecedor. Quem gerencia o espaço resolve em Integrações › Inteligência artificial.",
  ia_modelo_indisponivel: "O modelo da IA não está disponível agora. Quem gerencia o espaço troca em Integrações › Inteligência artificial.",
  sem_permissao: "Só o Administrador da empresa edita o dossiê.",
  dados_invalidos: "Confira os campos: algum passou do tamanho.",
}
