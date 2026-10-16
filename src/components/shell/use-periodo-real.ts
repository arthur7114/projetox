import { useAskContext } from "@/components/shell/ask-context"
import { compararDaApi, periodoReal } from "@/lib/conta/periodo"

/** Período ▾ e comparação ▾ do topo como datas, numa empresa real (fase 3 · PD-033 · PD-082). */
export function usePeriodoReal() {
  const { header } = useAskContext()
  return { periodo: periodoReal(header.period), comparar: compararDaApi(header.comparison), rotuloComparacao: header.comparison }
}
