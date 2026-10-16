import { lerEmails, MAXIMO_DE_EMAILS, type Agenda, type Frequencia } from "@/lib/conta/relatorios"

// O rascunho da agenda e da entrega nos diálogos de Relatórios (`components/agenda-e-entrega.tsx`) e o que vai para a API.

export type RascunhoDaAgenda = { freq: "nenhuma" | Frequencia; dia: number; hora: string }
export type RascunhoDaEntrega = { email: boolean; emails: string }

export function agendaDoRascunho(r: RascunhoDaAgenda): Agenda | null {
  if (r.freq === "nenhuma") return null
  if (r.freq === "diaria") return { freq: "diaria", hora: r.hora }
  if (r.freq === "semanal") return { freq: "semanal", dia: Math.min(7, Math.max(1, r.dia)), hora: r.hora }
  return { freq: "mensal", dia: Math.min(28, Math.max(1, r.dia)), hora: r.hora }
}

export function rascunhoDaAgenda(a: Agenda | null, semAgenda: boolean): RascunhoDaAgenda {
  if (!a) return semAgenda ? { freq: "nenhuma", dia: 1, hora: "08:00" } : { freq: "semanal", dia: 1, hora: "08:00" }
  return { freq: a.freq, dia: a.freq === "diaria" ? 1 : a.dia, hora: a.hora }
}

export const rascunhoDaEntrega = (emails: string[]): RascunhoDaEntrega => ({ email: emails.length > 0, emails: emails.join(", ") })

/** Os e-mails que vão para a API e o erro do campo (nulo quando está tudo certo). */
export function lerEntrega(r: RascunhoDaEntrega): { emails: string[]; erro: string | null } {
  if (!r.email) return { emails: [], erro: null }
  const { validos, invalidos } = lerEmails(r.emails)
  if (invalidos.length) return { emails: validos, erro: invalidos.length === 1 ? `Confira o e-mail ${invalidos[0]}.` : `Confira os e-mails ${invalidos.join(", ")}.` }
  if (!validos.length) return { emails: [], erro: "Informe ao menos um e-mail ou desmarque o envio por e-mail." }
  if (validos.length > MAXIMO_DE_EMAILS) return { emails: validos, erro: `No máximo ${MAXIMO_DE_EMAILS} e-mails por relatório.` }
  return { emails: validos, erro: null }
}
