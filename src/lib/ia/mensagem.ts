import type { FileUIPart, UIMessage } from "ai"

import type { Widget } from "@shared/widgets/esquema"

import type { Answer, Feedback } from "@/lib/ia/resposta"

// A mensagem do Perguntar à IA (contrato 05): o formato que o servidor emite (server/rotas/ia.ts), que a conversa no
// banco guarda e que a tela desenha. A pergunta leva texto e, com a PD-089, imagens (`file` com `anexo:<id>`); a
// resposta leva as consultas (`tool-*`), a resposta no padrão de evidência, onde conferir e as próximas perguntas.

/** Partes de dado da resposta: a evidência (PD-016), as próximas perguntas e os widgets da biblioteca (PD-104). */
export type PartesDeDadoDaIa = {
  answer: Answer
  suggestions: { items: string[] }
  widget: Widget
}

/** `at`: a hora da mensagem · `feedback`: Útil / Não útil da resposta (Q44 A · PD-056), guardado na própria mensagem. */
export type MetaDaMensagem = { at?: string; feedback?: Feedback }

export type MensagemDaIa = UIMessage<MetaDaMensagem, PartesDeDadoDaIa>

type Parte = MensagemDaIa["parts"][number]

/** O texto da mensagem, sem as imagens. */
export const textoDaMensagem = (m: MensagemDaIa): string =>
  m.parts
    .map((p) => (p.type === "text" ? p.text : ""))
    .join(" ")
    .trim()

/** As imagens anexadas à mensagem (PD-089), na ordem em que foram enviadas. */
export const imagensDaMensagem = (m: MensagemDaIa): FileUIPart[] => m.parts.filter((p: Parte): p is FileUIPart => p.type === "file" && p.mediaType.startsWith("image"))
