import { AchadoDaEmpresaReal } from "@/features/intelligence/achado-empresa-real"
import { empresaAberta } from "@/lib/conta/empresa-aberta"

/** 04.1 Detalhe do achado (PD-083 · PD-087): a detecção, o dado e a leitura da IA, com a triagem no banco. */
export function InsightDetailScreen() {
  return empresaAberta ? <AchadoDaEmpresaReal empresa={empresaAberta} /> : null
}
