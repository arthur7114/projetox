import { MetasDaEmpresaReal } from "@/features/goals/metas-empresa-real"
import { empresaAberta } from "@/lib/conta/empresa-aberta"

/** 07 Metas (PD-083 · PD-087): as metas do mês da empresa aberta, no banco. */
export function GoalsScreen() {
  return empresaAberta ? <MetasDaEmpresaReal empresa={empresaAberta} /> : null
}
