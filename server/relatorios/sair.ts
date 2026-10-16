import { createHmac, hkdfSync, timingSafeEqual } from "node:crypto"

import type { Ambiente } from "../ambiente.js"

// "Sair da lista" do e-mail de relatório (padrão de lista de e-mail: link no rodapé e o cabeçalho List-Unsubscribe).
// O link leva o relatório, o endereço e um token (HMAC com uma subchave só desta função, derivada da chave do servidor
// por HKDF: a chave que cifra os tokens da Meta e do OpenRouter não assina nada aqui): ninguém tira da lista o
// endereço de outra pessoa. Abrir o link mostra uma página que pede a confirmação (o leitor de links do provedor de
// e-mail abre links sozinho); a saída é o POST, que é também o que o cliente de e-mail manda no "cancelar inscrição"
// (RFC 8058).

const escapar = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] ?? c)

const subchaves = new Map<string, Buffer>()
function subchave(chave: string): Buffer {
  let k = subchaves.get(chave)
  if (!k) {
    k = Buffer.from(hkdfSync("sha256", chave, "", "relatorios:sair:v1", 32))
    subchaves.set(chave, k)
  }
  return k
}

function tokenDeSaida(chave: string, relatorio: string, email: string): string {
  return createHmac("sha256", subchave(chave)).update(`${relatorio}:${email.toLowerCase()}`).digest("base64url")
}

export function conferirTokenDeSaida(chave: string, relatorio: string, email: string, token: string): boolean {
  const esperado = Buffer.from(tokenDeSaida(chave, relatorio, email))
  const recebido = Buffer.from(token)
  return esperado.length === recebido.length && timingSafeEqual(esperado, recebido)
}

/** O caminho do link (com a consulta); nulo sem a chave do servidor. */
export function caminhoDeSaida(ambiente: Ambiente, relatorio: string, email: string): string | null {
  const chave = ambiente.fontes?.chaveDosTokens
  if (!chave) return null
  return `/api/relatorios/sair?${new URLSearchParams({ r: relatorio, e: email, t: tokenDeSaida(chave, relatorio, email) }).toString()}`
}

/** O link completo do rodapé e do cabeçalho; nulo sem o endereço do app. */
export function linkDeSaida(ambiente: Ambiente, relatorio: string, email: string): string | null {
  const caminho = caminhoDeSaida(ambiente, relatorio, email)
  return caminho && ambiente.appUrl ? `${ambiente.appUrl}${caminho}` : null
}

/** A página simples da saída, com a marca; `acao` é o endereço do POST que confirma (só na primeira página). */
export function paginaDeSaida(p: { titulo: string; texto: string; acao?: string }): string {
  const botao = p.acao
    ? `<form method="post" action="${escapar(p.acao)}" style="margin:24px 0 0"><button type="submit" style="font:inherit;font-weight:600;background:#2563eb;color:#ffffff;border:0;border-radius:6px;padding:10px 16px;cursor:pointer">Sair da lista</button></form>`
    : ""
  return `<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${escapar(p.titulo)}</title></head>
<body style="margin:0;padding:32px 16px;background:#f4f6f8;font-family:Inter,Arial,sans-serif;color:#0f1f2e">
  <main style="max-width:480px;margin:0 auto;background:#ffffff;border-radius:12px;padding:32px">
    <p style="margin:0 0 24px;font-weight:600;color:#023759">The Growth</p>
    <h1 style="margin:0 0 8px;font-size:20px;line-height:1.3">${escapar(p.titulo)}</h1>
    <p style="margin:0;font-size:15px;line-height:1.5">${escapar(p.texto)}</p>
    ${botao}
  </main>
</body></html>`
}
