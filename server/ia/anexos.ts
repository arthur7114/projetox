import type { SupabaseClient } from "@supabase/supabase-js"

// Partes de uma mensagem da tela (UIMessage) → conteúdo para o modelo, com as imagens anexadas (PD-089). A tela manda a
// parte `file` com `url: "anexo:<id>"`; aqui os bytes saem do banco com a sessão de quem enviou (só ela lê) e vão ao
// modelo como imagem. Anexo que não existe (ou de outra pessoa) é ignorado.

export const REF_DO_ANEXO = /^anexo:([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i

type Parte = { type?: string; text?: string; url?: string; mediaType?: string }

/** Ids dos anexos de uma mensagem, na ordem (até 4). */
export function anexosDe(parts: unknown[]): string[] {
  return (parts as Parte[])
    .filter((p) => p?.type === "file" && typeof p.url === "string")
    .map((p) => REF_DO_ANEXO.exec(p.url!)?.[1])
    .filter((id): id is string => !!id)
    .slice(0, 4)
}

export type ConteudoDoUsuario = string | ({ type: "text"; text: string } | { type: "image"; image: string; mediaType: string })[]

/** O texto com as imagens anexadas, como o modelo recebe. Sem imagem, só o texto. */
export async function comAnexos(db: SupabaseClient, texto: string, parts: unknown[], rpc: "anexo" | "ia_anexo" = "anexo"): Promise<ConteudoDoUsuario> {
  const ids = anexosDe(parts)
  if (!ids.length) return texto
  const imagens = await Promise.all(
    ids.map(async (id) => {
      const { data, error } = await db.rpc(rpc, { p_anexo: id })
      if (error || !data) return null
      const a = data as { tipo: string; base64: string }
      return { type: "image" as const, image: a.base64, mediaType: a.tipo }
    }),
  )
  const validas = imagens.filter((x): x is NonNullable<typeof x> => !!x)
  if (!validas.length) return texto
  return [...validas, { type: "text" as const, text: texto }]
}

/** Quantas imagens a mensagem anexou (para a instrução dizer que o número do print é dado do print). */
export const temAnexo = (parts: unknown[]) => anexosDe(parts).length > 0
