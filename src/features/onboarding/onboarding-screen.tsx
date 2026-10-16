import { Navigate, useSearchParams } from "react-router"

import { useConta } from "@/app/use-conta"
import { ComecePorAqui } from "@/features/onboarding/comece-por-aqui"
import { PrimeiroAcesso } from "@/features/onboarding/primeiro-acesso"
import { empresaAberta } from "@/lib/conta/empresa-aberta"
import { empresasDe } from "@/lib/conta/tipos"

// 11 Configuração inicial (screen-contracts.md › 11 · PD-019 · PD-080 · PD-087). Quem ainda não tem empresa cria a
// primeira (`PrimeiroAcesso`) e cai em Comece por aqui (`?passos=1`): a lista do que falta, com o estado de verdade de
// cada passo. Com empresa e sem `?passos=1`, criar outra fica em Configurações › Espaço de trabalho.
export function OnboardingScreen() {
  const conta = useConta()
  const [params] = useSearchParams()
  if (conta.modo !== "dentro" || !conta.eu) return null
  const minhas = empresasDe(conta.eu)
  if (minhas.length === 0) return <PrimeiroAcesso />
  const empresa = empresaAberta ?? minhas[0]
  if (params.get("passos") === "1") return <ComecePorAqui empresa={empresa} />
  return <Navigate to="/settings?secao=workspace" replace />
}
