import { CampanhaDaEmpresaReal } from "@/features/performance/campanha-empresa-real"
import { empresaAberta } from "@/lib/conta/empresa-aberta"

/** 02.3 Detalhe da campanha (PD-083 · PD-087): sempre a empresa aberta, lendo a Meta Ads de verdade. */
export function CampaignDetailScreen() {
  return empresaAberta ? <CampanhaDaEmpresaReal empresa={empresaAberta} /> : null
}
