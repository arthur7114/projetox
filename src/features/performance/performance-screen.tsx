import { DesempenhoDaEmpresaReal } from "@/features/performance/desempenho-empresa-real"
import { empresaAberta } from "@/lib/conta/empresa-aberta"

/** 02 Desempenho (PD-083 · PD-087): sempre a empresa aberta, lendo a Meta Ads de verdade. */
export function PerformanceScreen() {
  return empresaAberta ? <DesempenhoDaEmpresaReal empresa={empresaAberta} /> : null
}
