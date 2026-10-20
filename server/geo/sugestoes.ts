import { lookup } from "node:dns/promises"
import { isIP } from "node:net"

import { z } from "zod"

import { escrever } from "../ia/leituras.js"
import type { IaPronta, Uso } from "../ia/modelo.js"
import { VOZ } from "../ia/textos.js"

// Perguntas sugeridas (PD-118), como a etapa "Prompts IA para rastrear" do Ubersuggest: a IA do espaço lê o dossiê da
// empresa (contrato da frente IA, Configurações e MCP; sem ele, o Contexto da empresa) e a página inicial do site, e
// devolve temas com 5 perguntas cada, do jeito que alguém pergunta a uma IA no Brasil. Nada é salvo: a pessoa marca o
// que quer acompanhar e a tela grava (`geo_adicionar_perguntas`).

const Sugestao = z.object({
  temas: z
    .array(
      z.object({
        nome: z.string().describe("O tema em poucas palavras, até 60 caracteres: uma necessidade ou categoria do cliente."),
        perguntas: z.array(z.string()).describe("5 perguntas sobre o tema, cada uma até 200 caracteres."),
      }),
    )
    .describe("Os temas pedidos, sem repetir."),
})

export type TemaSugerido = { nome: string; perguntas: string[] }

/** Endereço que não leva a rede interna: só http(s), porta padrão, nome público que não resolve para IP privado. */
async function enderecoPublico(bruto: string): Promise<URL | null> {
  let u: URL
  try {
    u = new URL(/^https?:\/\//i.test(bruto) ? bruto : `https://${bruto}`)
  } catch {
    return null
  }
  if (!["http:", "https:"].includes(u.protocol) || (u.port && !["80", "443"].includes(u.port)) || u.username || u.password) return null
  const host = u.hostname.toLowerCase()
  if (isIP(host) || !host.includes(".") || /(^|\.)(localhost|local|internal|lan|home|test)$/.test(host)) return null
  try {
    const ips = await lookup(host, { all: true })
    const privado = (ip: string) =>
      /^(10\.|127\.|0\.|169\.254\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.)/.test(ip) || /^(::1|fc|fd|fe80|::ffff:(10|127|192\.168|169\.254)\.)/i.test(ip)
    if (!ips.length || ips.some((x) => privado(x.address))) return null
  } catch {
    return null
  }
  return u
}

/** O texto da página inicial do site (sem tags), até 6 mil caracteres. Nulo se não abrir em 8 segundos. */
export async function textoDoSite(site: string | null | undefined): Promise<string | null> {
  if (!site) return null
  const u = await enderecoPublico(site)
  if (!u) return null
  try {
    // Sem seguir redirecionamento sozinho: o destino passaria pela mesma conferência.
    let r = await fetch(u, { redirect: "manual", signal: AbortSignal.timeout(8000), headers: { "User-Agent": "TheGrowthOS/1.0 (+monitor de GEO)", Accept: "text/html" } })
    if (r.status >= 300 && r.status < 400 && r.headers.get("location")) {
      const destino = await enderecoPublico(new URL(r.headers.get("location")!, u).toString())
      if (!destino) return null
      r = await fetch(destino, { redirect: "manual", signal: AbortSignal.timeout(8000), headers: { "User-Agent": "TheGrowthOS/1.0 (+monitor de GEO)", Accept: "text/html" } })
    }
    if (!r.ok || !(r.headers.get("content-type") ?? "").includes("html")) return null
    const html = (await r.text()).slice(0, 400_000)
    const titulo = /<title[^>]*>([^<]*)<\/title>/i.exec(html)?.[1] ?? ""
    const descricao = /<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["']/i.exec(html)?.[1] ?? ""
    const corpo = html
      .replace(/<(script|style|noscript|svg|iframe)[\s\S]*?<\/\1>/gi, " ")
      .replace(/<[^>]+>/g, " ")
      .replace(/&nbsp;/g, " ")
      .replace(/&amp;/g, "&")
      .replace(/&#?\w+;/g, " ")
      .replace(/\s+/g, " ")
      .trim()
    return `${titulo}\n${descricao}\n${corpo}`.slice(0, 6000)
  } catch {
    return null
  }
}

function sistema(): string {
  return [
    "Você sugere as perguntas que o Monitor de GEO/AEO da The Growth vai fazer ao ChatGPT, ao Gemini e ao Google com IA para medir se a marca da empresa aparece nas respostas.",
    "As perguntas são de quem ainda está escolhendo: um cliente no Brasil, em português, perguntando a uma IA qual comprar, contratar, onde, qual é melhor, quanto custa, como escolher. Escreva como a pessoa digitaria, em uma frase.",
    "Não cite a marca da empresa nas perguntas: o monitor mede se a IA lembra dela sozinha. Pode citar concorrentes em perguntas de comparação (no máximo uma por tema).",
    "Inclua o lugar quando o negócio é local. Varie a intenção dentro do tema: melhor opção, comparação, preço, confiança, problema que o produto resolve.",
    "Cada tema é uma necessidade ou categoria do cliente, não um setor da empresa.",
    "Entregue chamando a ferramenta sugerir_perguntas uma vez.",
    VOZ,
  ].join("\n")
}

const limpar = (s: string, n: number) => s.replace(/\s+/g, " ").trim().slice(0, n)

/**
 * Temas com 5 perguntas cada. `tema` pede só aquele tema (o "+ Adicionar tema" da tela); sem ele, 5 temas. `evitar` são
 * as perguntas que a empresa já tem.
 */
export async function sugerirPerguntas(
  ia: IaPronta,
  r: { empresa: string; contexto: Record<string, unknown>; site: string | null; concorrentes: string[]; tema?: string; evitar: string[] },
): Promise<{ temas: TemaSugerido[]; uso: Uso }> {
  const pedido = [
    `Empresa: ${r.empresa}`,
    `O que sabemos dela: ${JSON.stringify(r.contexto)}`,
    r.site ? `Texto da página inicial do site:\n${r.site}` : "O site não abriu: use só o que sabemos dela.",
    r.concorrentes.length ? `Concorrentes acompanhados: ${r.concorrentes.join(", ")}` : "",
    r.evitar.length ? `Perguntas que ela já acompanha (não repita): ${r.evitar.slice(0, 40).join(" | ")}` : "",
    r.tema ? `Sugira 1 tema, exatamente "${r.tema}", com 5 perguntas.` : "Sugira 5 temas, cada um com 5 perguntas.",
  ]
    .filter(Boolean)
    .join("\n\n")
  const e = await escrever(ia, "sugerir_perguntas", "Entrega os temas e as perguntas sugeridas.", Sugestao, sistema(), pedido)
  const vistas = new Set(r.evitar.map((x) => x.toLowerCase().trim()))
  const temas = (e.saida?.temas ?? [])
    .map((t) => ({
      nome: limpar(r.tema ?? t.nome, 80),
      perguntas: t.perguntas
        .map((q) => limpar(q, 300))
        .filter((q) => q.length >= 5 && !vistas.has(q.toLowerCase()) && (vistas.add(q.toLowerCase()), true))
        .slice(0, 5),
    }))
    .filter((t) => t.nome && t.perguntas.length)
    .slice(0, r.tema ? 1 : 6)
  return { temas, uso: e.uso }
}
