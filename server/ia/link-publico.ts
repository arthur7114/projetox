import { Agent } from "@mastra/core/agent"

import { comCache, criarModelo, OPCOES, somarUso, type IaPronta, type PassoDoModelo, type Uso } from "./modelo.js"
import { nomes, VOZ, type Vocabulario } from "./textos.js"

// O chat do link público (PD-146): quem recebe o dashboard pergunta sobre ele, e a IA do dono do link (a do espaço)
// responde só com o que o dashboard mostra no período do link. Sem ferramenta e sem banco: o dado vai pronto no system
// prompt (server/dashboards/leitura.ts › dashboardEmTexto). Quem pergunta não tem login nem é da empresa: nada de
// segredo da conta, nada de outro período, nada de conselho fora dos números.

export type ContextoDoLink = {
  empresa: string
  titulo: string
  periodo: string
  comparacao: string
  vocabulario: Vocabulario
  /** O dado das peças no período, em texto. */
  dado: string
  /** A leitura curta que a página já mostra. */
  leitura: string | null
}

export type TurnoDoLink = { role: "user" | "assistant"; content: string }

/** Tamanho de uma pergunta (a rota recusa acima disso) e de cada turno anterior que volta ao modelo. */
export const TAMANHO_DA_PERGUNTA = 500

function instrucoes(c: ContextoDoLink): string {
  const n = nomes(c.vocabulario)
  return [
    `Você responde perguntas sobre o dashboard "${c.titulo}" da empresa ${c.empresa}, que alguém compartilhou por link. Quem pergunta pode não ser da empresa e só vê este dashboard.`,
    `O período é ${c.periodo}, comparado com ${c.comparacao}. A fonte é a Meta Ads. O resultado desta empresa se chama ${n.Resultado} e o custo dele, ${n.Custo}.`,
    "",
    "O que o dashboard mostra (o único dado que você tem):",
    c.dado || "O dashboard ainda não tem número no período.",
    ...(c.leitura ? ["", `Leitura que a página mostra: ${c.leitura}`] : []),
    "",
    "Regras:",
    "- Responda só com os números acima, citando-os como estão. Não invente número, período, campanha nem meta que não estejam ali.",
    "- Se a pergunta pede algo que o dashboard não mostra (outro período, outra fonte, dado da conta, senha, contato), diga que o link mostra só este dashboard e sugira pedir a quem compartilhou.",
    "- Explique o que os números dizem em linguagem simples: o que subiu, o que caiu, o que puxou o resultado. Pode sugerir o que observar, sem prometer resultado.",
    "- Até 5 frases curtas, em português, sem tabela. Markdown simples (negrito) só se ajudar.",
    VOZ,
  ].join("\n")
}

/** A resposta em texto; o uso de cada chamada soma em `uso`, que a rota registra na medição (PD-131). */
export async function responderNoLink(ia: IaPronta, c: ContextoDoLink, historico: TurnoDoLink[], pergunta: string, uso: Uso, abortSignal?: AbortSignal): Promise<string> {
  const agente = new Agent({
    id: "leitor-do-link",
    name: "Leitor do link",
    instructions: comCache(instrucoes(c)),
    model: criarModelo(ia),
  })
  const corte = (t: string) => (t.length > TAMANHO_DA_PERGUNTA * 3 ? `${t.slice(0, TAMANHO_DA_PERGUNTA * 3)}…` : t)
  const mensagens = [...historico.slice(-6).map((t) => ({ role: t.role, content: corte(t.content) })), { role: "user" as const, content: pergunta }]
  const r = await agente.generate(mensagens as never, {
    maxSteps: 1,
    providerOptions: OPCOES,
    // O teto conta também o que o modelo pensa antes de escrever: com 1.200, o Haiku 5.5 gastava tudo pensando e a
    // resposta voltava vazia. A resposta em si é curta (até 5 frases, e a rota corta em 2.500 caracteres).
    modelSettings: { maxOutputTokens: 4000 },
    abortSignal,
    onStepFinish: (passo: PassoDoModelo) => somarUso(uso, passo),
  })
  return ((r as { text?: string }).text ?? "").trim()
}
