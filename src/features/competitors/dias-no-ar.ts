import { diasDesde, type Anuncio } from "@/lib/conta/mercado"

// Há quantos dias o anúncio de um concorrente está (ou ficou) no ar, para a barra de duração do cartão (Foreplay). Fora
// do arquivo do cartão por causa do Fast Refresh.

export function diasNoAr(a: Anuncio): number | null {
  const desde = a.inicio ?? a.primeiraVez.slice(0, 10)
  if (a.ativo) return diasDesde(desde)
  const fim = (a.saiuEm ?? a.fim)?.slice(0, 10)
  if (!fim) return null
  return Math.max(0, Math.round((new Date(`${fim}T12:00:00`).getTime() - new Date(`${desde}T12:00:00`).getTime()) / 86_400_000))
}

/** A régua da barra de duração numa lista: o anúncio mais antigo dela, com o mínimo de 30 dias. */
export const escalaDosDias = (lista: Anuncio[]) => Math.max(30, ...lista.map((a) => diasNoAr(a) ?? 0))
