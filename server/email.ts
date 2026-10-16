import type { Ambiente } from "./ambiente.js"

// E-mail do produto pela API do Resend (ADR-002 › Q74 A). Confirmação de conta e senha nova saem pelo Supabase Auth
// (SMTP do Resend, modelos em supabase/templates); o convite sai daqui, porque é da empresa, não do login.

type Mensagem = { para: string; assunto: string; html: string; texto: string }

async function enviar(ambiente: Ambiente, m: Mensagem): Promise<boolean> {
  if (!ambiente.email) return false
  try {
    const r = await fetch(ambiente.email.url, {
      method: "POST",
      headers: { Authorization: `Bearer ${ambiente.email.chave}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: ambiente.email.remetente, to: [m.para], subject: m.assunto, html: m.html, text: m.texto }),
    })
    if (!r.ok) console.error("email:", r.status, await r.text().catch(() => ""))
    return r.ok
  } catch (erro) {
    console.error("email:", erro)
    return false
  }
}

// E-mail não lê os tokens de src/styles: as cores da marca (brand.md) vão escritas no HTML.
const escapar = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] ?? c)

export type DadosDoConvite = { para: string; empresa: string; convidadoPor: string | null; perfil: "administrador" | "membro"; link: string }

export function enviarConvite(ambiente: Ambiente, d: DadosDoConvite): Promise<boolean> {
  const perfil = d.perfil === "administrador" ? "Administrador" : "Membro"
  const frase = d.convidadoPor ? `${d.convidadoPor} convidou você para a ${d.empresa} como ${perfil}.` : `Há um convite para você entrar na ${d.empresa} como ${perfil}.`
  const assunto = `Convite para a ${d.empresa} na The Growth`
  const html = `<!doctype html>
<html lang="pt-BR"><body style="margin:0;padding:32px 16px;background:#f4f6f8;font-family:Inter,Arial,sans-serif;color:#0f1f2e">
  <div style="max-width:480px;margin:0 auto;background:#ffffff;border-radius:12px;padding:32px">
    <p style="margin:0 0 24px;font-weight:600;color:#023759">The Growth</p>
    <p style="margin:0 0 16px;font-size:16px;line-height:1.5">${escapar(frase)}</p>
    <p style="margin:0 0 24px"><a href="${escapar(d.link)}" style="display:inline-block;background:#023759;color:#ffffff;text-decoration:none;padding:10px 16px;border-radius:8px;font-weight:600">Abrir o convite</a></p>
    <p style="margin:0;font-size:13px;line-height:1.5;color:#5b6b7a">O convite vale por 7 dias e é para ${escapar(d.para)}. Se não esperava por ele, ignore este e-mail.</p>
  </div>
</body></html>`
  const texto = `${frase}\n\nAbrir o convite: ${d.link}\n\nO convite vale por 7 dias e é para ${d.para}. Se não esperava por ele, ignore este e-mail.`
  return enviar(ambiente, { para: d.para, assunto, html, texto })
}

export type DadosDoPedido = { para: string; pedido: string; espaco: string; pacote: number; valor: number; pessoa: string | null }

/** Aviso ao time da The Growth de um pedido de créditos (Q87 A); a recarga é lançada no banco (`interno.lancar_recarga`). */
export function enviarPedidoDeCreditos(ambiente: Ambiente, d: DadosDoPedido): Promise<boolean> {
  const valor = d.valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })
  const frase = `${d.pessoa ?? "Alguém"} pediu ${d.pacote} créditos (${valor}) para o espaço ${d.espaco}.`
  const sql = `select interno.lancar_recarga('${d.pedido}');`
  const html = `<!doctype html>
<html lang="pt-BR"><body style="margin:0;padding:32px 16px;background:#f4f6f8;font-family:Inter,Arial,sans-serif;color:#0f1f2e">
  <div style="max-width:480px;margin:0 auto;background:#ffffff;border-radius:12px;padding:32px">
    <p style="margin:0 0 24px;font-weight:600;color:#023759">The Growth</p>
    <p style="margin:0 0 16px;font-size:16px;line-height:1.5">${escapar(frase)}</p>
    <p style="margin:0;font-size:13px;line-height:1.5;color:#5b6b7a">Depois do pagamento, lance a recarga no SQL Editor do Supabase:</p>
    <p style="margin:8px 0 0;font-family:monospace;font-size:13px">${escapar(sql)}</p>
  </div>
</body></html>`
  const texto = `${frase}\n\nDepois do pagamento, lance a recarga no SQL Editor do Supabase:\n${sql}`
  return enviar(ambiente, { para: d.para, assunto: `Pedido de ${d.pacote} créditos: ${d.espaco}`, html, texto })
}
