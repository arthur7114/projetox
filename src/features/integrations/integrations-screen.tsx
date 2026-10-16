import { IntegracoesDaEmpresaReal } from "@/features/integrations/integracoes-empresa-real"
import { empresaAberta } from "@/lib/conta/empresa-aberta"

// 14 Integrações (screen-contracts.md › 14 · PD-028 · PD-095): só a empresa aberta, sempre real (PD-087).
export function IntegrationsScreen() {
  return empresaAberta ? <IntegracoesDaEmpresaReal empresa={empresaAberta} /> : null
}
