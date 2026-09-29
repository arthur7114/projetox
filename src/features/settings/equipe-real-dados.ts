import { useCallback, useEffect, useState } from "react"

import { chamarApi } from "@/lib/conta/api"
import type { Perfil } from "@/lib/conta/tipos"

// Equipe de uma empresa real (`GET /api/empresas/:id/equipe` · função `equipe` do banco).

export type MembroReal = { pessoa: string; nome: string; email: string; perfil: Perfil; voce: boolean; emOutraEmpresa: boolean }
export type ConviteReal = { id: string; email: string; perfil: Perfil; enviadoEm: string; vencido: boolean }
export type EquipeReal = { membros: MembroReal[]; convites: ConviteReal[]; vagas: { pessoas: number; limitePessoas: number; empresas: number; limiteEmpresas: number } }

/** Equipe da empresa, lida da API; `recarregar` depois de cada ação. */
export function useEquipeReal(empresaId: string) {
  const [equipe, setEquipe] = useState<EquipeReal | null>(null)
  const [erro, setErro] = useState(false)
  const recarregar = useCallback(async () => {
    const r = await chamarApi<EquipeReal>(`/api/empresas/${empresaId}/equipe`)
    if (r.ok) setEquipe(r.dados)
    setErro(!r.ok)
  }, [empresaId])
  useEffect(() => {
    let vivo = true
    chamarApi<EquipeReal>(`/api/empresas/${empresaId}/equipe`).then((r) => {
      if (!vivo) return
      if (r.ok) setEquipe(r.dados)
      setErro(!r.ok)
    })
    return () => {
      vivo = false
    }
  }, [empresaId])
  return { equipe, erro, recarregar }
}
