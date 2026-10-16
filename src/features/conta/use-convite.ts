import { useEffect, useState } from "react"

import { chamarApi } from "@/lib/conta/api"
import type { Perfil } from "@/lib/conta/tipos"

/** O que `POST /api/convites/ver` devolve (função `ver_convite` do banco), sem login. */
export type ConviteVisto = {
  empresa: string
  convidado_por: string | null
  perfil: Perfil
  email: string
  estado: "pendente" | "aceito" | "cancelado" | "vencido"
}

export type LeituraDoConvite = { carregando: boolean; convite: ConviteVisto | null; erro: string | null }

/** Lê o convite pelo token do link; sem token, nada. */
export function useConviteDaUrl(token: string | null | undefined): LeituraDoConvite {
  const [estado, setEstado] = useState<LeituraDoConvite>({ carregando: Boolean(token), convite: null, erro: null })
  useEffect(() => {
    if (!token) return
    let vivo = true
    chamarApi<ConviteVisto>("/api/convites/ver", { method: "POST", corpo: { token } }).then((r) => {
      if (vivo) setEstado(r.ok ? { carregando: false, convite: r.dados, erro: null } : { carregando: false, convite: null, erro: r.erro })
    })
    return () => {
      vivo = false
    }
  }, [token])
  return token ? estado : { carregando: false, convite: null, erro: null }
}
