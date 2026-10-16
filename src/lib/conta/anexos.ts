import type { FileUIPart } from "ai"
import { useEffect, useState } from "react"

import { chamarApi } from "@/lib/conta/api"
import { supabase } from "@/lib/conta/cliente"

// Anexos de imagem nas conversas (PD-089): a pessoa cola, arrasta ou escolhe um print; a tela reduz a imagem (lado maior
// até 1.600 px, JPEG), envia à API e a mensagem leva só a referência `anexo:<id>`. A API manda os bytes ao modelo; a
// conversa no banco guarda a referência, e a tela busca a imagem com a sessão para mostrar.

export const TIPOS_DE_IMAGEM = "image/png,image/jpeg,image/webp,image/gif"
/** Antes de reduzir: o que o navegador aceita abrir (um print 4K passa). */
export const TAMANHO_MAXIMO = 15 * 1024 * 1024
export const MAXIMO_DE_ANEXOS = 4

const LADO_MAXIMO = 1600

/** Reduz a imagem para caber no envio e na leitura do modelo, sem perder a legibilidade de número em print. */
export async function reduzirImagem(blob: Blob): Promise<{ base64: string; tipo: "image/jpeg" | "image/png" }> {
  const bitmap = await createImageBitmap(blob)
  const escala = Math.min(1, LADO_MAXIMO / Math.max(bitmap.width, bitmap.height))
  const largura = Math.max(1, Math.round(bitmap.width * escala))
  const altura = Math.max(1, Math.round(bitmap.height * escala))
  const canvas = document.createElement("canvas")
  canvas.width = largura
  canvas.height = altura
  const ctx = canvas.getContext("2d")
  if (!ctx) throw new Error("sem canvas")
  // Fundo branco: PNG com transparência vira JPEG sem fundo preto.
  ctx.fillStyle = "#ffffff"
  ctx.fillRect(0, 0, largura, altura)
  ctx.drawImage(bitmap, 0, 0, largura, altura)
  bitmap.close()
  const saida = await new Promise<Blob>((ok, falha) => canvas.toBlob((b) => (b ? ok(b) : falha(new Error("sem imagem"))), "image/jpeg", 0.9))
  const bytes = new Uint8Array(await saida.arrayBuffer())
  let binario = ""
  for (let i = 0; i < bytes.length; i += 0x8000) binario += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return { base64: btoa(binario), tipo: "image/jpeg" }
}

export type ResultadoDoAnexo = { ok: true; parte: FileUIPart } | { ok: false; erro: string }

/** Envia uma imagem (Blob, ou a parte do PromptInput com data URL) e devolve a parte `file` com a referência. */
export async function enviarAnexo(empresa: string, arquivo: Blob | FileUIPart, nome?: string): Promise<ResultadoDoAnexo> {
  try {
    const blob = arquivo instanceof Blob ? arquivo : await (await fetch(arquivo.url)).blob()
    if (blob.size > TAMANHO_MAXIMO) return { ok: false, erro: "anexo_grande" }
    const { base64, tipo } = await reduzirImagem(blob)
    const filename = nome ?? (arquivo instanceof Blob ? undefined : arquivo.filename) ?? "imagem.jpg"
    const r = await chamarApi<{ id: string }>(`/api/empresas/${empresa}/anexos`, { method: "POST", corpo: { tipo, nome: filename, base64 } })
    if (!r.ok) return { ok: false, erro: r.erro }
    return { ok: true, parte: { type: "file", mediaType: tipo, filename, url: `anexo:${r.dados.id}` } }
  } catch {
    return { ok: false, erro: "anexo_ilegivel" }
  }
}

/** Envia as partes de arquivo do PromptInput (só imagens, até 4) e devolve as referências na mesma ordem. */
export async function enviarAnexos(empresa: string, files: FileUIPart[]): Promise<{ partes: FileUIPart[]; erro?: string }> {
  const imagens = files.filter((f) => f.mediaType?.startsWith("image/")).slice(0, MAXIMO_DE_ANEXOS)
  const resultados = await Promise.all(imagens.map((f) => enviarAnexo(empresa, f)))
  const erro = resultados.find((r): r is { ok: false; erro: string } => !r.ok)?.erro
  return { partes: resultados.filter((r): r is { ok: true; parte: FileUIPart } => r.ok).map((r) => r.parte), erro }
}

export const TEXTO_DO_ERRO_DE_ANEXO: Record<string, string> = {
  anexo_grande: "A imagem passa de 15 MB. Envie um print menor.",
  anexo_ilegivel: "Não deu para ler a imagem. Tente PNG ou JPG.",
  limite_de_anexos: "O limite de imagens foi atingido. Envie a mensagem sem imagem.",
  max_files: `Até ${MAXIMO_DE_ANEXOS} imagens por mensagem.`,
  max_file_size: "A imagem passa de 15 MB. Envie um print menor.",
  accept: "Só imagens (PNG, JPG, WEBP ou GIF).",
}

// Uma busca por anexo, compartilhada entre as mensagens que mostram a mesma imagem. Falha não fica no cache: a próxima
// montagem tenta de novo.
const urls = new Map<string, Promise<string | null>>()

async function baixar(id: string): Promise<string | null> {
  const sessao = supabase ? (await supabase.auth.getSession()).data.session : null
  try {
    const r = await fetch(`/api/anexos/${id}`, { headers: sessao ? { Authorization: `Bearer ${sessao.access_token}` } : {} })
    if (!r.ok) return null
    return URL.createObjectURL(await r.blob())
  } catch {
    return null
  }
}

/** A imagem da parte `file`: a referência `anexo:<id>` vira um blob buscado com a sessão; `falhou` quando não veio. */
export function useAnexo(url: string | undefined): { url: string | null; falhou: boolean } {
  const id = url?.startsWith("anexo:") ? url.slice(6) : null
  const [resolvida, setResolvida] = useState<{ id: string; url: string | null } | null>(null)
  useEffect(() => {
    if (!id) return
    let vivo = true
    let p = urls.get(id)
    if (!p) {
      p = baixar(id)
      urls.set(id, p)
    }
    p.then((u) => {
      if (!u) urls.delete(id)
      if (vivo) setResolvida({ id, url: u })
    })
    return () => {
      vivo = false
    }
  }, [id])
  if (!url) return { url: null, falhou: false }
  if (!id) return { url, falhou: false }
  if (resolvida?.id !== id) return { url: null, falhou: false }
  return { url: resolvida.url, falhou: resolvida.url === null }
}

/** Endereço para mostrar a parte `file` (nulo enquanto carrega ou quando falhou). */
export function useUrlDoAnexo(url: string | undefined): string | null {
  return useAnexo(url).url
}
