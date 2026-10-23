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

export type DadosDoPedidoDeServico = {
  para: string
  pedido: string
  empresa: string
  servico: string
  pessoa: string | null
  email: string | null
  necessidade: string
  contato: string | null
}

/** Aviso ao time da The Growth de um pedido de serviço (PD-094); o andamento volta ao cliente pelo banco. */
export function enviarPedidoDeServico(ambiente: Ambiente, d: DadosDoPedidoDeServico): Promise<boolean> {
  const quem = d.pessoa ?? "Alguém"
  const frase = `${quem} pediu ${d.servico} para a ${d.empresa}.`
  const contato = [d.contato, d.email && d.email !== d.contato ? d.email : null].filter(Boolean).join(" ou ")
  const sql = `select interno.andar_pedido_de_servico('${d.pedido}', 'proposta_enviada');`
  const paragrafos = d.necessidade.split(/\n+/).map((p) => `<p style="margin:0 0 8px;font-size:15px;line-height:1.5">${escapar(p)}</p>`).join("")
  const html = `<!doctype html>
<html lang="pt-BR"><body style="margin:0;padding:32px 16px;background:#f4f6f8;font-family:Inter,Arial,sans-serif;color:#0f1f2e">
  <div style="max-width:480px;margin:0 auto;background:#ffffff;border-radius:12px;padding:32px">
    <p style="margin:0 0 24px;font-weight:600;color:#023759">The Growth</p>
    <p style="margin:0 0 16px;font-size:16px;line-height:1.5">${escapar(frase)}</p>
    <p style="margin:0 0 8px;font-size:13px;color:#5b6b7a">O que precisa</p>
    ${paragrafos}
    <p style="margin:16px 0 0;font-size:15px;line-height:1.5">Responder para: ${escapar(contato || "sem contato informado")}</p>
    <p style="margin:24px 0 0;font-size:13px;line-height:1.5;color:#5b6b7a">Com a proposta enviada, atualize o pedido no SQL Editor do Supabase (quem pediu é avisado no sino):</p>
    <p style="margin:8px 0 0;font-family:monospace;font-size:13px">${escapar(sql)}</p>
  </div>
</body></html>`
  const texto = `${frase}\n\nO que precisa:\n${d.necessidade}\n\nResponder para: ${contato || "sem contato informado"}\n\nCom a proposta enviada, atualize o pedido no SQL Editor do Supabase (quem pediu é avisado no sino):\n${sql}`
  return enviar(ambiente, { para: d.para, assunto: `Pedido de serviço: ${d.servico} (${d.empresa})`, html, texto })
}

export type DadosDaFonteParada = { para: string; fonte: string; motivo: string }

/** Aviso ao time da The Growth de que a coleta do Monitor de GEO/AEO parou na fonte (PD-221). Uma vez por parada. */
export function enviarAvisoDeFonteParada(ambiente: Ambiente, d: DadosDaFonteParada): Promise<boolean> {
  const frase = `A coleta do Monitor de GEO/AEO parou: a ${d.fonte} recusou a conta (código ${d.motivo}).`
  const resto =
    "As respostas ficam na fila e o job tenta uma por hora quando há coleta aberta. Os clientes veem \"parada do nosso lado\" e o Rodar agora fica bloqueado. Depois de resolver na DataForSEO, libere no SQL Editor do Supabase: select public.geo_fonte_voltou('dataforseo');"
  const html = `<!doctype html>
<html lang="pt-BR"><body style="margin:0;padding:32px 16px;background:#f4f6f8;font-family:Inter,Arial,sans-serif;color:#0f1f2e">
  <div style="max-width:480px;margin:0 auto;background:#ffffff;border-radius:12px;padding:32px">
    <p style="margin:0 0 24px;font-weight:600;color:#023759">The Growth</p>
    <p style="margin:0 0 16px;font-size:16px;line-height:1.5">${escapar(frase)}</p>
    <p style="margin:0;font-size:15px;line-height:1.5">${escapar(resto)}</p>
  </div>
</body></html>`
  return enviar(ambiente, { para: d.para, assunto: `Coleta do GEO parada: ${d.fonte} (${d.motivo})`, html, texto: `${frase}\n\n${resto}` })
}

// ─── Relatórios e Resumos da IA (PD-092) ─────────────────────────────────────────────────────────────────────

/** Uma seção do relatório no e-mail: indicadores, linhas de texto ou uma tabela curta. */
export type SecaoDoEmail = {
  titulo: string
  subtitulo?: string
  kpis?: { rotulo: string; valor: string; nota?: string }[]
  linhas?: string[]
  tabela?: { colunas: string[]; linhas: string[][] }
}

export type DadosDoRelatorio = {
  para: string
  assunto: string
  /** "Executivo semanal". */
  titulo: string
  /** "Clínica Aurora, 9–15 out". */
  linha: string
  aviso?: string
  secoes: SecaoDoEmail[]
  /** "Meta Ads · Conta · 9–15 out". */
  fontes?: string
  /** Abrir na The Growth (a execução no aplicativo); sem o endereço do app, o e-mail vai sem o botão. */
  link?: string
  /** Envio de teste: só para quem pediu. */
  teste?: boolean
  /**
   * Quem pôs o endereço na lista e como sair dela (o rodapé de toda lista de e-mail): o nome de quem configurou, a
   * empresa, o link "Sair da lista" (também no cabeçalho List-Unsubscribe) e o e-mail de quem configurou, que recebe a
   * resposta. Ausente no teste, que vai só para quem pediu.
   */
  lista?: { quem: string | null; empresa: string; sair: string | null; responderPara: string | null }
}

const CINZA = "#5b6b7a"
const BORDA = "#e3e8ee"

function secaoEmHtml(s: SecaoDoEmail): string {
  const sub = s.subtitulo ? `<p style="margin:0 0 8px;font-size:13px;color:${CINZA}">${escapar(s.subtitulo)}</p>` : ""
  const kpis = s.kpis?.length
    ? `<table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse;margin:0 0 8px">${s.kpis
        .map(
          (k) => `<tr><td style="padding:8px 0;border-bottom:1px solid ${BORDA};font-size:14px">${escapar(k.rotulo)}` +
            (k.nota ? `<div style="margin-top:2px;font-size:12px;color:${CINZA}">${escapar(k.nota)}</div>` : "") +
            `</td><td style="padding:8px 0 8px 12px;border-bottom:1px solid ${BORDA};font-size:14px;font-weight:600;text-align:right;vertical-align:top;white-space:nowrap">${escapar(k.valor)}</td></tr>`,
        )
        .join("")}</table>`
    : ""
  const linhas = s.linhas?.length
    ? `<ul style="margin:0 0 8px;padding:0 0 0 18px">${s.linhas.map((l) => `<li style="margin:0 0 6px;font-size:14px;line-height:1.5">${escapar(l)}</li>`).join("")}</ul>`
    : ""
  const tabela = s.tabela?.linhas.length
    ? `<table cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse;margin:0 0 8px;font-size:12px">` +
      `<tr>${s.tabela.colunas.map((c, i) => `<th style="padding:6px 4px;border-bottom:1px solid ${BORDA};text-align:${i ? "right" : "left"};color:${CINZA};font-weight:600">${escapar(c)}</th>`).join("")}</tr>` +
      s.tabela.linhas
        .map((l) => `<tr>${l.map((c, i) => `<td style="padding:6px 4px;border-bottom:1px solid ${BORDA};text-align:${i ? "right" : "left"}">${escapar(c)}</td>`).join("")}</tr>`)
        .join("") +
      `</table>`
    : ""
  return `<h2 style="margin:24px 0 8px;font-size:16px;line-height:1.3">${escapar(s.titulo)}</h2>${sub}${kpis}${linhas}${tabela}`
}

function secaoEmTexto(s: SecaoDoEmail): string {
  const partes = [s.subtitulo ? `${s.titulo} (${s.subtitulo})` : s.titulo]
  for (const k of s.kpis ?? []) partes.push(`- ${k.rotulo}: ${k.valor}${k.nota ? ` (${k.nota})` : ""}`)
  for (const l of s.linhas ?? []) partes.push(`- ${l}`)
  if (s.tabela?.linhas.length) {
    partes.push(s.tabela.colunas.join(" | "))
    for (const l of s.tabela.linhas) partes.push(l.join(" | "))
  }
  return partes.join("\n")
}

/** Um e-mail de relatório pronto para o provedor: a mensagem, a resposta para quem configurou e o "cancelar inscrição". */
type MensagemDaLista = Mensagem & { responderPara?: string; sair?: string }

/** O relatório ou o resumo da IA em e-mail: HTML simples com a marca, o texto alternativo e o link para o aplicativo. */
function mensagemDoRelatorio(d: DadosDoRelatorio): MensagemDaLista {
  const teste = d.teste ? `<p style="margin:0 0 16px;font-size:13px;color:${CINZA}">Envio de teste: só você recebeu.</p>` : ""
  const aviso = d.aviso ? `<p style="margin:0 0 16px;font-size:13px;color:${CINZA}">${escapar(d.aviso)}</p>` : ""
  const botao = d.link
    ? `<p style="margin:24px 0 0"><a href="${escapar(d.link)}" style="display:inline-block;background:#023759;color:#ffffff;text-decoration:none;padding:10px 16px;border-radius:8px;font-weight:600">Abrir na The Growth</a></p>`
    : ""
  const fontes = d.fontes ? `<p style="margin:24px 0 0;font-size:12px;color:${CINZA}">Fontes: ${escapar(d.fontes)}</p>` : ""
  const l = d.lista
  const porque = l ? `Você recebe este e-mail porque ${l.quem ?? `a equipe da ${l.empresa}`} pôs ${d.para} na entrega de “${d.titulo}”, da ${l.empresa}.` : ""
  const comoSair = l ? (l.sair ? "" : l.responderPara ? " Para sair da lista, responda a este e-mail." : " Para sair da lista, fale com quem configurou o envio.") : ""
  const rodape = l
    ? `<p style="margin:24px 0 0;padding:16px 0 0;border-top:1px solid ${BORDA};font-size:12px;line-height:1.5;color:${CINZA}">${escapar(porque + comoSair)}` +
      (l.sair ? ` <a href="${escapar(l.sair)}" style="color:${CINZA}">Sair da lista</a>` : "") +
      `</p>`
    : ""
  const html = `<!doctype html>
<html lang="pt-BR"><body style="margin:0;padding:32px 16px;background:#f4f6f8;font-family:Inter,Arial,sans-serif;color:#0f1f2e">
  <div style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:12px;padding:32px">
    <p style="margin:0 0 24px;font-weight:600;color:#023759">The Growth</p>
    <h1 style="margin:0 0 4px;font-size:20px;line-height:1.3">${escapar(d.titulo)}</h1>
    <p style="margin:0 0 16px;font-size:14px;color:${CINZA}">${escapar(d.linha)}</p>
    ${teste}${aviso}${d.secoes.map(secaoEmHtml).join("")}${fontes}${botao}${rodape}
  </div>
</body></html>`
  const texto = [
    d.titulo,
    d.linha,
    d.teste ? "Envio de teste: só você recebeu." : "",
    d.aviso ?? "",
    ...d.secoes.map(secaoEmTexto),
    d.fontes ? `Fontes: ${d.fontes}` : "",
    d.link ? `Abrir na The Growth: ${d.link}` : "",
    l ? `${porque}${comoSair}${l.sair ? ` Sair da lista: ${l.sair}` : ""}` : "",
  ]
    .filter(Boolean)
    .join("\n\n")
  return {
    para: d.para,
    assunto: d.assunto,
    html,
    texto,
    ...(l?.responderPara ? { responderPara: l.responderPara } : {}),
    ...(l?.sair ? { sair: l.sair } : {}),
  }
}

// O limite padrão do Resend é de 2 chamadas por segundo por conta. Os relatórios saem num lote por execução
// (`POST /emails/batch`, um e-mail por pessoa na mesma chamada), e as chamadas deste processo andam espaçadas (a agenda
// roda três execuções ao mesmo tempo). 429 e 5xx tentam de novo no `retry-after`; a chave de idempotência da execução
// garante que a nova tentativa não manda o mesmo lote duas vezes.
const INTERVALO_DO_RESEND_MS = 600
const TENTATIVAS = 4
let proximaChamada = 0
const esperar = (ms: number) => new Promise<void>((pronto) => setTimeout(pronto, ms))

async function vezNoResend(): Promise<void> {
  const agora = Date.now()
  const minha = Math.max(agora, proximaChamada)
  proximaChamada = minha + INTERVALO_DO_RESEND_MS
  if (minha > agora) await esperar(minha - agora)
}

/** Quanto esperar antes de tentar de novo: o `retry-after` do provedor (até 10 s) ou 1, 2, 4 s. */
function espera(r: Response | null, tentativa: number): number {
  const pedido = Number(r?.headers.get("retry-after"))
  return Math.min(10_000, Number.isFinite(pedido) && pedido > 0 ? pedido * 1000 : 1000 * 2 ** tentativa)
}

/**
 * Os e-mails de uma execução de relatório num lote só (até 100 por chamada; a lista tem até 10), com nova tentativa no
 * 429 e no 5xx. `chave` é a da execução (idempotência no Resend). Devolve se o lote saiu: o Resend aceita ou recusa o
 * lote inteiro.
 */
export async function enviarRelatorios(ambiente: Ambiente, lote: DadosDoRelatorio[], chave: string): Promise<boolean> {
  if (!ambiente.email || !lote.length) return false
  const corpo = JSON.stringify(
    lote.map(mensagemDoRelatorio).map((m) => ({
      from: ambiente.email!.remetente,
      to: [m.para],
      subject: m.assunto,
      html: m.html,
      text: m.texto,
      ...(m.responderPara ? { reply_to: m.responderPara } : {}),
      ...(m.sair ? { headers: { "List-Unsubscribe": `<${m.sair}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" } } : {}),
    })),
  )
  const url = `${ambiente.email.url.replace(/\/+$/, "")}/batch`
  for (let tentativa = 0; tentativa < TENTATIVAS; tentativa++) {
    await vezNoResend()
    let r: Response | null = null
    try {
      r = await fetch(url, {
        method: "POST",
        headers: { Authorization: `Bearer ${ambiente.email.chave}`, "Content-Type": "application/json", "Idempotency-Key": chave },
        body: corpo,
      })
      if (r.ok) return true
      const texto = await r.text().catch(() => "")
      if (r.status !== 429 && r.status < 500) {
        console.error("email: lote", r.status, texto)
        return false
      }
      console.error("email: lote", r.status, texto, `(tentativa ${tentativa + 1} de ${TENTATIVAS})`)
    } catch (erro) {
      console.error("email: lote", erro, `(tentativa ${tentativa + 1} de ${TENTATIVAS})`)
    }
    if (tentativa < TENTATIVAS - 1) await esperar(espera(r, tentativa))
  }
  return false
}
