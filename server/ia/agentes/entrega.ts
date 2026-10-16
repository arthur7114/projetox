import { createTool } from "@mastra/core/tools"
import { z } from "zod"

// As ferramentas que controlam a conversa com um agente do Marketing OS (PD-061 · PD-063 · PD-085) e o formato da entrega.
//
//   oferecer_opcoes        o agente perguntou algo com respostas prováveis: a tela mostra as opções para tocar (não gasta)
//   pronto_para_entregar   o agente tem o que precisa: a tela mostra "Gerar plano · 8 créditos" (só o botão gasta)
//   entregar               a entrega, no modo entrega (depois do botão): a API cobra o custo do agente quando ela chega
//
// Os schemas são generosos de propósito (o modelo erra limite de caracteres e uma validação recusada custaria mais uma
// chamada); `normalizarEntrega` corta e descarta o que passar, e a tela recebe sempre o formato abaixo.

const Kpi = z.object({ rotulo: z.string(), valor: z.string(), variacao: z.string().optional() })

const Bloco = z.object({
  tipo: z.enum(["texto", "lista", "tabela", "kpis"]),
  texto: z.string().optional().describe("tipo texto: um parágrafo, até 600 caracteres."),
  itens: z.array(z.string()).optional().describe("tipo lista: de 2 a 8 itens curtos."),
  numerada: z.boolean().optional().describe("tipo lista: true quando a ordem importa (passos, prioridade)."),
  colunas: z.array(z.string()).optional().describe("tipo tabela: de 2 a 6 colunas."),
  linhas: z.array(z.array(z.string())).optional().describe("tipo tabela: até 12 linhas, uma célula por coluna."),
  kpis: z.array(Kpi).optional().describe("tipo kpis: de 2 a 4 números com rótulo, valor formatado e variação (\"+12%\")."),
})

export const EsquemaDaEntrega = z.object({
  titulo: z.string().describe('Nome da entrega, até 60 caracteres: "Plano de mídia de outubro".'),
  resumo: z.string().describe("A conclusão em 1 ou 2 frases, até 280 caracteres."),
  nota: z.string().optional().describe("O que você assumiu porque faltou (período, campanha) ou o que a fonte não tem. Até 240 caracteres."),
  evidencia: z
    .object({
      dado: z.string().describe("Os números medidos que sustentam a entrega, com período e fonte. Até 600 caracteres."),
      interpretacao: z.string().optional().describe("O que os números mostram juntos. Até 400 caracteres."),
      hipotese: z.string().optional().describe("Explicação possível, nunca afirmada como causa. Até 400 caracteres."),
      recomendacao: z.string().optional().describe("A ação principal, com o dado que a apoia. Até 400 caracteres."),
    })
    .describe("Abre a entrega: DADO, INTERPRETAÇÃO, HIPÓTESE e RECOMENDAÇÃO."),
  secoes: z.array(z.object({ titulo: z.string(), blocos: z.array(Bloco) })).describe("As seções da entrega, de 2 a 7, cada uma com 1 a 4 blocos."),
  slides: z
    .array(z.object({ titulo: z.string().describe("A conclusão do slide."), topicos: z.array(z.string()).describe("De 2 a 4 tópicos."), fala: z.string().optional().describe("O que o apresentador diz.") }))
    .optional()
    .describe("Só em apresentações: de 5 a 10 slides."),
  pecas: z
    .array(
      z.object({
        formato: z.enum(["1:1", "4:5", "9:16", "1,91:1"]),
        titulo: z.string().describe("Até 40 caracteres."),
        apoio: z.string().describe("Até 90 caracteres."),
        chamada: z.string().optional().describe("O botão, até 20 caracteres."),
      }),
    )
    .optional()
    .describe("Só em imagens e design: de 3 a 6 composições de peça (não é imagem)."),
  proximosPassos: z.array(z.string()).describe("De 1 a 4 próximos passos, com prazo quando der."),
  sugestoes: z
    .object({
      ajuste: z.string().optional().describe('Um ajuste provável da entrega, como pedido curto: "Deixar em 5 slides".'),
      perguntas: z.array(z.string()).optional().describe("Até 2 perguntas curtas sobre a entrega ou os números."),
    })
    .optional(),
})

export type Kpi = { rotulo: string; valor: string; variacao?: string }
export type BlocoDaEntrega =
  | { tipo: "texto"; texto: string }
  | { tipo: "lista"; itens: string[]; numerada?: boolean }
  | { tipo: "tabela"; colunas: string[]; linhas: string[][] }
  | { tipo: "kpis"; kpis: Kpi[] }
export type Formato = "1:1" | "4:5" | "9:16" | "1,91:1"

/** A entrega como a tela desenha (`data-deliverable`) e a conversa guarda. */
export type Entrega = {
  titulo: string
  resumo: string
  nota?: string
  evidencia: { dado: string; interpretacao?: string; hipotese?: string; recomendacao?: string }
  secoes: { titulo: string; blocos: BlocoDaEntrega[] }[]
  slides?: { titulo: string; topicos: string[]; fala?: string }[]
  pecas?: { formato: Formato; titulo: string; apoio: string; chamada?: string }[]
  proximosPassos: string[]
  /** Fontes que a API leu (não o que o modelo disse): "Meta Ads · Conta X · 1–30 set · Contexto da empresa". */
  fontes: string
  /** O ajuste pedido para esta versão ("Deixar em 5 slides"), para o pedido não sumir. */
  ajuste?: string
}

const corte = (s: unknown, n: number): string => {
  const t = typeof s === "string" ? s.replace(/\s+/g, " ").trim() : ""
  return t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t
}
const textos = (xs: unknown, max: number, n: number): string[] => (Array.isArray(xs) ? xs.map((x) => corte(x, n)).filter(Boolean).slice(0, max) : [])

function bloco(b: unknown): BlocoDaEntrega | null {
  const x = (b ?? {}) as Record<string, unknown>
  switch (x.tipo) {
    case "texto": {
      const texto = corte(x.texto, 900)
      return texto ? { tipo: "texto", texto } : null
    }
    case "lista": {
      const itens = textos(x.itens, 10, 400)
      return itens.length ? { tipo: "lista", itens, ...(x.numerada === true ? { numerada: true } : {}) } : null
    }
    case "tabela": {
      const colunas = textos(x.colunas, 7, 40)
      if (colunas.length < 2) return null
      const linhas = (Array.isArray(x.linhas) ? x.linhas : [])
        .filter(Array.isArray)
        .slice(0, 15)
        .map((l) => colunas.map((_, i) => corte((l as unknown[])[i], 80)))
      return linhas.length ? { tipo: "tabela", colunas, linhas } : null
    }
    case "kpis": {
      const kpis = (Array.isArray(x.kpis) ? x.kpis : [])
        .map((k) => {
          const y = (k ?? {}) as Record<string, unknown>
          const variacao = corte(y.variacao, 20)
          return { rotulo: corte(y.rotulo, 40), valor: corte(y.valor, 30), ...(variacao ? { variacao } : {}) }
        })
        .filter((k) => k.rotulo && k.valor)
        .slice(0, 6)
      return kpis.length ? { tipo: "kpis", kpis } : null
    }
    default:
      return null
  }
}

const FORMATOS: Formato[] = ["1:1", "4:5", "9:16", "1,91:1"]

/** O que o modelo mandou em `entregar`, cortado e limpo. Nulo se não há o mínimo (título e algum conteúdo). */
export function normalizarEntrega(entrada: unknown, fontes: string, ajuste?: string): Entrega | null {
  const x = (entrada ?? {}) as Record<string, unknown>
  const ev = (x.evidencia ?? {}) as Record<string, unknown>
  const titulo = corte(x.titulo, 80)
  const secoes = (Array.isArray(x.secoes) ? x.secoes : [])
    .map((s) => {
      const y = (s ?? {}) as Record<string, unknown>
      const blocos = (Array.isArray(y.blocos) ? y.blocos : []).map(bloco).filter((b): b is BlocoDaEntrega => !!b).slice(0, 6)
      return { titulo: corte(y.titulo, 80), blocos }
    })
    .filter((s) => s.titulo && s.blocos.length)
    .slice(0, 8)
  const slides = (Array.isArray(x.slides) ? x.slides : [])
    .map((s) => {
      const y = (s ?? {}) as Record<string, unknown>
      const fala = corte(y.fala, 300)
      return { titulo: corte(y.titulo, 120), topicos: textos(y.topicos, 5, 200), ...(fala ? { fala } : {}) }
    })
    .filter((s) => s.titulo)
    .slice(0, 12)
  const pecas = (Array.isArray(x.pecas) ? x.pecas : [])
    .map((p) => {
      const y = (p ?? {}) as Record<string, unknown>
      const chamada = corte(y.chamada, 24)
      return { formato: FORMATOS.includes(y.formato as Formato) ? (y.formato as Formato) : "1:1", titulo: corte(y.titulo, 60), apoio: corte(y.apoio, 120), ...(chamada ? { chamada } : {}) }
    })
    .filter((p) => p.titulo)
    .slice(0, 8)
  const dado = corte(ev.dado, 700)
  if (!titulo || (!secoes.length && !slides.length && !pecas.length && !dado)) return null
  const opcional = (k: string, n: number) => {
    const t = corte(ev[k], n)
    return t ? { [k]: t } : {}
  }
  const nota = corte(x.nota, 300)
  return {
    titulo,
    resumo: corte(x.resumo, 320),
    ...(nota ? { nota } : {}),
    evidencia: { dado: dado || "As fontes não trazem número para esta entrega.", ...opcional("interpretacao", 500), ...opcional("hipotese", 500), ...opcional("recomendacao", 500) },
    secoes,
    ...(slides.length ? { slides } : {}),
    ...(pecas.length ? { pecas } : {}),
    proximosPassos: textos(x.proximosPassos, 5, 300),
    fontes,
    ...(ajuste ? { ajuste: corte(ajuste, 200) } : {}),
  }
}

/** As sugestões que vieram com a entrega: o ajuste provável e até 2 perguntas. */
export function sugestoesDaEntrega(entrada: unknown): { ajuste?: string; perguntas: string[] } {
  const s = ((entrada ?? {}) as { sugestoes?: { ajuste?: unknown; perguntas?: unknown } }).sugestoes ?? {}
  const ajuste = corte(s.ajuste, 80)
  return { ...(ajuste ? { ajuste } : {}), perguntas: textos(s.perguntas, 2, 90) }
}

/** A entrega em texto, para o histórico que vai ao modelo (a última inteira; as anteriores só título e resumo). */
export function entregaEmTexto(e: Entrega, inteira: boolean): string {
  if (!inteira) return `[Entrega anterior: ${e.titulo}. ${e.resumo}]`
  const blocoEmTexto = (b: BlocoDaEntrega) =>
    b.tipo === "texto" ? b.texto : b.tipo === "lista" ? b.itens.map((i) => `- ${i}`).join("\n") : b.tipo === "tabela" ? [b.colunas.join(" | "), ...b.linhas.map((l) => l.join(" | "))].join("\n") : b.kpis.map((k) => `${k.rotulo}: ${k.valor}${k.variacao ? ` (${k.variacao})` : ""}`).join("; ")
  return [
    `[Entrega: ${e.titulo}]`,
    e.resumo,
    e.nota && `Nota: ${e.nota}`,
    `Dado: ${e.evidencia.dado}`,
    e.evidencia.interpretacao && `Interpretação: ${e.evidencia.interpretacao}`,
    e.evidencia.hipotese && `Hipótese: ${e.evidencia.hipotese}`,
    e.evidencia.recomendacao && `Recomendação: ${e.evidencia.recomendacao}`,
    ...e.secoes.map((s) => `## ${s.titulo}\n${s.blocos.map(blocoEmTexto).join("\n")}`),
    ...(e.slides ?? []).map((s, i) => `Slide ${i + 1}: ${s.titulo}\n${s.topicos.map((t) => `- ${t}`).join("\n")}`),
    ...(e.pecas ?? []).map((p) => `Peça ${p.formato}: ${p.titulo} / ${p.apoio}${p.chamada ? ` / ${p.chamada}` : ""}`),
    e.proximosPassos.length ? `Próximos passos:\n${e.proximosPassos.map((p) => `- ${p}`).join("\n")}` : "",
    `Fontes: ${e.fontes}`,
  ]
    .filter(Boolean)
    .join("\n")
}

/** As três ferramentas de controle. Nenhuma lê o banco: a API lê a chamada no stream e escreve a parte da tela. */
export function ferramentasDaConversa() {
  const oferecer_opcoes = createTool({
    id: "oferecer_opcoes",
    description: "Depois de perguntar algo com respostas prováveis (qual campanha, qual objetivo), oferece de 2 a 5 opções curtas para a pessoa tocar. Não gasta crédito.",
    inputSchema: z.object({ opcoes: z.array(z.string()).describe("De 2 a 5 opções, até 60 caracteres cada, como a pessoa escreveria.") }),
    execute: async () => ({ ok: true }),
  })
  const pronto_para_entregar = createTool({
    id: "pronto_para_entregar",
    description: "Você tem o que precisa para a entrega: a tela mostra o botão com o preço, e só ele gera. Chame uma vez, depois de dizer em 1 ou 2 frases o que vai entregar.",
    inputSchema: z.object({
      resumo: z.string().describe('O que vai sair, em uma frase curta: "Plano de mídia de outubro com a redistribuição entre as 4 campanhas ativas".'),
      ajuste: z.string().optional().describe("Depois de uma entrega: o ajuste pedido, como a pessoa disse."),
    }),
    execute: async () => ({ ok: true }),
  })
  const entregar = createTool({
    id: "entregar",
    description: "Entrega o resultado, inteiro, no formato da entrega. Chame uma vez, no fim, depois de ler os dados.",
    inputSchema: EsquemaDaEntrega,
    execute: async () => ({ ok: true }),
  })
  return { oferecer_opcoes, pronto_para_entregar, entregar }
}
