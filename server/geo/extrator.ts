import { z } from "zod"

import { escrever } from "../ia/leituras.js"
import { custoEmUsd, usoVazio, type IaPronta, type Uso } from "../ia/modelo.js"
import { VOZ } from "../ia/textos.js"

// Extração das marcas de uma resposta (PD-120), em duas camadas:
//   1. no código, as marcas que a empresa acompanha (a dela e os concorrentes), pelo nome, pelos apelidos e pelo
//      domínio escrito no texto: o que é certo não depende da IA;
//   2. uma chamada estruturada à IA do espaço (ou à da plataforma · server/ia/configuracao.ts): as outras marcas que a
//      resposta cita, se cada uma é recomendada, o tom e se é concorrente ou canal (PD-228).
// Canal é o meio, não quem disputa o cliente: rede social, app de mensagem, buscador, assistente de IA de uso geral,
// ferramenta citada como meio (WhatsApp, Instagram, YouTube, Google, ChatGPT, Excel). Os conhecidos ficam numa lista no
// código, que vale mais que a IA; marca acompanhada nunca é canal; fora da lista, o que a resposta recomenda como opção
// é concorrente (a IA tendia a chamar de canal todo software citado: HubSpot, Zapier, Copilot Studio).
// Sem IA, fica só a camada 1, com a versão "-apelidos": quando a IA voltar, `geo_reprocessar` lê de novo do texto
// guardado, sem pagar a coleta. Mudou a regra ou a instrução, muda a versão.

export const EXTRATOR = "geo-2026-10-23b"
export const EXTRATOR_SEM_IA = `${EXTRATOR}-apelidos`

export type MarcaAcompanhada = { id: string; tipo: "propria" | "concorrente"; nome: string; apelidos: string[]; dominios: string[] }
export type Mencao = {
  marca: string | null
  nome: string
  recomendada: boolean
  tom: "positivo" | "neutro" | "negativo"
  trecho: string | null
  tipo: "marca" | "canal"
}
export type Negocio = { nome: string; segmento: string | null; descricao?: string | null }

/** Minúsculo e sem acento, para comparar nomes. */
export const normalizar = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim()

const escapar = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")

/** Os termos que acham a marca no texto: nome, apelidos e o domínio (com e sem o sufixo). */
function termos(m: MarcaAcompanhada): string[] {
  const t = [m.nome, ...m.apelidos, ...m.dominios]
  return [...new Set(t.map(normalizar).filter((x) => x.length >= 2))]
}

/** O trecho em volta da primeira vez que o termo aparece (até 240 caracteres). */
function trechoEm(texto: string, inicio: number, tamanho: number): string {
  const de = Math.max(0, texto.lastIndexOf("\n", inicio) + 1, inicio - 120)
  const fimDaLinha = texto.indexOf("\n", inicio + tamanho)
  const ate = Math.min(texto.length, fimDaLinha === -1 ? texto.length : fimDaLinha, inicio + tamanho + 120)
  return texto.slice(de, ate).replace(/[*_#>`]/g, "").replace(/\s+/g, " ").trim().slice(0, 240)
}

/** Camada 1: as marcas acompanhadas que aparecem no texto, com o trecho. */
export function acharPorApelido(texto: string, marcas: MarcaAcompanhada[]): Mencao[] {
  const base = normalizar(texto)
  // `normalizar` tira acento sem mudar o tamanho do texto na maioria dos casos; o trecho sai do texto normalizado
  // quando a posição não bate.
  const mesmoTamanho = base.length === texto.toLowerCase().replace(/\s+/g, " ").trim().length
  const achadas: Mencao[] = []
  for (const m of marcas) {
    let melhor: { i: number; n: number } | null = null
    for (const t of termos(m)) {
      // Palavra inteira: "Norte" não acha "nortear"; domínio acha "norte.com.br".
      const re = new RegExp(`(^|[^\\p{L}\\p{N}])${escapar(t)}(?=$|[^\\p{L}\\p{N}])`, "u")
      const r = re.exec(base)
      if (r && (!melhor || r.index < melhor.i)) melhor = { i: r.index + r[1].length, n: t.length }
    }
    if (!melhor) continue
    const fonte = mesmoTamanho ? texto.replace(/\s+/g, " ").trim() : base
    achadas.push({ marca: m.id, nome: m.nome, recomendada: false, tom: "neutro", trecho: trechoEm(fonte, melhor.i, melhor.n), tipo: "marca" })
  }
  return achadas
}

// Canais conhecidos, já normalizados: a citação com esse nome é canal, diga a IA o que disser. As redes e os apps de
// mensagem valem também como começo do nome ("Instagram Direct", "WhatsApp Business API"); os outros só inteiros, porque
// "Microsoft Copilot Studio" ou "ChatGPT Enterprise" vendidos como plataforma podem concorrer.
const REDES = ["whatsapp", "instagram", "facebook", "messenger", "youtube", "tiktok", "linkedin", "telegram", "pinterest", "kwai"]
const CANAIS = new Set([
  ...REDES, "twitter", "x (twitter)", "threads", "reddit", "snapchat", "discord", "quora", "wikipedia", "medium", "spotify",
  "google", "google meu negocio", "google maps", "google ads", "meta ads", "gmail", "bing", "yahoo", "duckduckgo",
  "chatgpt", "openai", "openai (chatgpt)", "gemini", "google gemini", "copilot", "microsoft copilot", "claude", "anthropic",
  "anthropic (claude)", "perplexity", "meta ai", "deepseek", "llama", "excel", "microsoft excel", "google sheets",
  "planilhas google", "google planilhas", "planilhas", "google docs", "google drive", "google workspace", "microsoft 365",
  "office 365", "e-mail", "email", "sms", "outlook", "zoom", "google meet", "meet", "microsoft teams", "slack",
])

/** O nome é de um canal conhecido (a lista acima; as redes também como começo do nome). */
export function eCanal(nome: string): boolean {
  const n = normalizar(nome)
  return CANAIS.has(n) || REDES.some((c) => n.startsWith(`${c} `))
}

const Extracao = z.object({
  marcas: z
    .array(
      z.object({
        nome: z.string().describe("O nome da marca, empresa, loja, produto de marca ou site como a resposta escreve. Até 80 caracteres."),
        recomendada: z.boolean().describe("true quando a resposta indica, sugere ou põe a marca entre as melhores opções."),
        tom: z.enum(["positivo", "neutro", "negativo"]).describe("Como a resposta fala da marca."),
        trecho: z.string().describe("A frase da resposta que cita a marca, copiada. Até 200 caracteres."),
        tipo: z
          .enum(["concorrente", "canal"])
          .describe(
            "concorrente: empresa, produto ou serviço que a resposta apresenta como opção para quem pergunta, ou que vende o mesmo tipo de coisa que a empresa. canal: só o meio ou a infraestrutura de uso geral, citado sem ser opção no lugar da empresa (rede social, app de mensagem, buscador, assistente de IA de uso geral, suíte de escritório, marketplace, veículo de imprensa, o sistema em que a solução se conecta). Na dúvida, concorrente.",
          ),
      }),
    )
    .describe("Todas as marcas citadas, sem repetir. Até 25."),
})

function sistema(): string {
  return [
    "Você lê respostas de assistentes de IA (ChatGPT, Gemini e o Google com IA) para o Monitor de GEO/AEO da The Growth.",
    "Liste cada marca citada na resposta: empresas, lojas, marcas de produto, aplicativos, plataformas e sites. Não liste categorias genéricas ('lojas de departamento'), pessoas sem marca nem lugares.",
    "Use para as marcas acompanhadas exatamente o nome que vem na lista; para as outras, o nome como a resposta escreve.",
    "Para cada uma diga se a resposta a recomenda (indica, sugere, põe entre as melhores opções) e o tom com que fala dela.",
    "Diga também o tipo, olhando o negócio da empresa e a pergunta: concorrente é toda empresa, produto ou serviço que a resposta oferece como opção a quem pergunta, mesmo de outro porte ou nicho vizinho; canal é só o meio ou a infraestrutura de uso geral que aparece de passagem (WhatsApp, Instagram, YouTube, Google, ChatGPT, Excel, o CRM onde a solução se conecta, um veículo de imprensa). Na dúvida, concorrente.",
    "Entregue chamando a ferramenta extrair_marcas uma vez. Resposta sem marca nenhuma: entregue a lista vazia.",
    VOZ,
  ].join("\n")
}

const cortar = (s: string | null | undefined, n: number) => {
  const t = (s ?? "").replace(/\s+/g, " ").trim()
  return t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t
}

export type Extraida = { mencoes: Mencao[]; extrator: string; custoUsd: number; uso: Uso }

/**
 * As menções de uma resposta: a camada 1 sempre e, com IA, a camada 2 por cima. A IA confirma ou acrescenta as marcas
 * acompanhadas (pelo nome ou apelido) e traz as outras; o que a camada 1 achou nunca sai.
 */
export async function extrair(
  ia: IaPronta | null,
  r: { pergunta: string; texto: string; marcas: MarcaAcompanhada[]; marcasDoApp?: string[]; negocio?: Negocio | null },
): Promise<Extraida> {
  const certas = acharPorApelido(r.texto, r.marcas)
  if (!ia) return { mencoes: certas, extrator: EXTRATOR_SEM_IA, custoUsd: 0, uso: usoVazio() }

  const acompanhadas = r.marcas.map((m) => ({ nome: m.nome, apelidos: m.apelidos, tipo: m.tipo === "propria" ? "a empresa" : "concorrente" }))
  const negocio = r.negocio
    ? [`Empresa: ${r.negocio.nome}`, r.negocio.segmento ? `segmento ${r.negocio.segmento}` : "", cortar(r.negocio.descricao, 400)].filter(Boolean).join(" · ")
    : ""
  const pedido = [
    negocio,
    `Pergunta feita à IA: ${r.pergunta}`,
    `Marcas acompanhadas: ${JSON.stringify(acompanhadas)}`,
    r.marcasDoApp?.length ? `Marcas que o app destacou: ${r.marcasDoApp.slice(0, 30).join(", ")}` : "",
    "Resposta:",
    r.texto.slice(0, 16000),
  ]
    .filter(Boolean)
    .join("\n\n")
  const e = await escrever(ia, "extrair_marcas", "Entrega as marcas citadas na resposta.", Extracao, sistema(), pedido)
  const custoUsd = custoEmUsd(e.uso, ia.modelo)
  if (!e.saida) return { mencoes: certas, extrator: EXTRATOR_SEM_IA, custoUsd, uso: e.uso }

  // Cada nome e apelido normalizado → a marca acompanhada.
  const porNome = new Map<string, MarcaAcompanhada>()
  for (const m of r.marcas) for (const t of [m.nome, ...m.apelidos]) porNome.set(normalizar(t), m)
  const porMarca = new Map(certas.map((x) => [x.marca!, x]))
  const outras = new Map<string, Mencao>()
  for (const i of e.saida.marcas.slice(0, 25)) {
    const nome = cortar(i.nome, 80)
    if (!nome) continue
    const m = porNome.get(normalizar(nome))
    const tipo = m ? "marca" : eCanal(nome) ? "canal" : i.recomendada ? "marca" : i.tipo === "canal" ? "canal" : "marca"
    const mencao: Mencao = { marca: m?.id ?? null, nome: m?.nome ?? nome, recomendada: i.recomendada, tom: i.tom, trecho: cortar(i.trecho, 240) || null, tipo }
    if (m) porMarca.set(m.id, { ...mencao, trecho: porMarca.get(m.id)?.trecho ?? mencao.trecho })
    else if (!outras.has(normalizar(nome))) outras.set(normalizar(nome), mencao)
  }
  return { mencoes: [...porMarca.values(), ...outras.values()], extrator: EXTRATOR, custoUsd, uso: e.uso }
}
