import { InicioDaEmpresaReal } from "@/features/home/inicio-empresa-real"
import { empresaAberta } from "@/lib/conta/empresa-aberta"

/** 01 Início (PD-083 · PD-087): sempre a empresa aberta, lendo a Meta Ads de verdade. */
export function HomeScreen() {
  return empresaAberta ? <InicioDaEmpresaReal empresa={empresaAberta} /> : null
}
