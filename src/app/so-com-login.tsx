import type { ComponentType } from "react"
import { Navigate } from "react-router"

import { loginAtivo } from "@/lib/conta/cliente"

/** Tela de conta só existe com banco neste deploy; sem ele, o endereço leva ao Início (PD-078). */
export function soComLogin(Tela: ComponentType): ComponentType {
  if (loginAtivo) return Tela
  return function SemLogin() {
    return <Navigate to="/" replace />
  }
}
