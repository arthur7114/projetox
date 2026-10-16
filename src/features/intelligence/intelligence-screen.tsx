import { AchadosDaEmpresaReal } from "@/features/intelligence/achados-empresa-real"
import { empresaAberta } from "@/lib/conta/empresa-aberta"

/** 04 Achados (PD-083 · PD-087): o que as regras do banco encontraram na Meta Ads da empresa aberta. */
export function IntelligenceScreen() {
  return empresaAberta ? <AchadosDaEmpresaReal empresa={empresaAberta} /> : null
}
