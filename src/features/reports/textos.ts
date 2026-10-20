import type { Execucao } from "@/lib/conta/relatorios"

// Frases das execuções no Histórico e na execução aberta (PD-046: sem cadeia longa de "·").

/** "pela agenda" · "por Ana" · "teste para Ana". Pessoa sem nome no cadastro: "alguém da equipe" (nunca "por" solto). */
export function porQuem(x: Pick<Execucao, "por" | "pessoa" | "teste">): string {
  const nome = x.pessoa?.nome?.trim().split(/\s+/)[0] || "alguém da equipe"
  if (x.teste) return `teste para ${nome}`
  return x.por === "agenda" ? "pela agenda" : `por ${nome}`
}

/** As entregas numa frase: "No aplicativo e 2 e-mails" · "No aplicativo (e-mail não ligado)". */
export function resumoDasEntregas(x: Pick<Execucao, "estado" | "entregas">): string {
  if (x.estado !== "ok") return "Não entregue"
  const emails = x.entregas.filter((e) => e.canal === "email")
  if (!emails.length) return "No aplicativo"
  if (emails.every((e) => e.estado === "nao_configurado")) return "No aplicativo (e-mail não ligado)"
  const ok = emails.filter((e) => e.estado === "ok").length
  const n = (k: number) => `${k} ${k === 1 ? "e-mail" : "e-mails"}`
  return ok === emails.length ? `No aplicativo e ${n(ok)}` : `No aplicativo e ${ok} de ${n(emails.length)}`
}
