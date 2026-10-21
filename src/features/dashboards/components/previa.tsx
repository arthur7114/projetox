import { useId, useState } from "react"

import { SinalDeTrabalho } from "@/components/movimento/sinal-de-trabalho"
import { usePeriodoReal } from "@/components/shell/use-periodo-real"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { GradeDePecas } from "@/features/dashboards/components/pecas"
import { textoDoDadoAte, textoDoErro } from "@/features/dashboards/textos"
import { salvarDashboard, useDadosDoDashboard, type DashboardGerado } from "@/lib/conta/dashboards"
import type { EmpresaReal } from "@/lib/conta/empresa-aberta"

// A prévia que a IA entregou na conversa (contrato 16.2): as peças desenhadas com o dado real do período do topo, o
// nome editável e Salvar (não gasta crédito). Em "Pedir mudança" de um personalizado, salvar grava a nova versão dele.

export function Previa({ empresa, spec, substitui, pedido, onSalvo }: { empresa: EmpresaReal; spec: DashboardGerado; substitui: string | null; pedido: string; onSalvo: (id: string) => void }) {
  const { periodo, comparar, rotuloComparacao } = usePeriodoReal()
  const dados = useDadosDoDashboard(empresa.id, spec.pecas, periodo.de, periodo.ate, comparar)
  const [nome, setNome] = useState(spec.titulo)
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const dadoAte = textoDoDadoAte(dados.dados?.dadoAte ?? null)
  const id = useId()

  const salvar = async (e: React.FormEvent) => {
    e.preventDefault()
    if (salvando) return
    setSalvando(true)
    setErro(null)
    const r = await salvarDashboard(empresa.id, { titulo: nome.trim() || spec.titulo, descricao: spec.descricao || undefined, pedido: pedido || undefined, pecas: spec.pecas, substitui: substitui ?? undefined })
    setSalvando(false)
    if (!r.ok) return setErro(textoDoErro(r.erro, "Não foi possível salvar agora. Tente de novo."))
    onSalvo(r.dados.id)
  }

  return (
    // Raio concêntrico (typeui): o das peças (11,2 px) mais a folga de 12 px.
    <div className="flex w-full flex-col gap-3 rounded-[calc(var(--radius-xl)+--spacing(3))] border bg-muted/40 p-3" data-slot="previa-do-dashboard">
      {/* Enquanto o dado chega, a IA trabalhando; depois, a prévia monta peça a peça (PD-163). */}
      {dados.carregando ? (
        <SinalDeTrabalho fase={`Lendo a Meta Ads para ${spec.pecas.length === 1 ? "a peça" : `as ${spec.pecas.length} peças`}…`} className="px-1" />
      ) : (
        <p className="px-1 text-xs text-muted-foreground">
          Prévia com o dado de {periodo.rotulo}
          {dadoAte ? `, ${dadoAte}` : ""}. Quem abrir escolhe o período.
        </p>
      )}
      {dados.erro ? (
        <p role="alert" className="rounded-xl bg-card px-4 py-6 text-sm text-ink-2 shadow-e1">
          {textoDoErro(dados.erro, "Não foi possível ler os números da prévia agora.")}{" "}
          <button type="button" className="rounded-sm font-medium text-link underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none" onClick={dados.recarregar}>
            Tentar de novo
          </button>
        </p>
      ) : (
        <GradeDePecas pecas={spec.pecas} dados={dados.dados?.pecas ?? null} moeda={dados.dados?.moeda ?? "BRL"} comparacao={comparar === "nenhum" ? null : rotuloComparacao} carregando={dados.carregando} ate={dados.dados?.dadoAte?.dia ?? null} somenteLeitura entrada="montagem" />
      )}
      <form onSubmit={salvar} className="flex flex-wrap items-end gap-2">
        <div className="flex min-w-60 flex-1 flex-col gap-1">
          <Label htmlFor={id} className="text-xs text-muted-foreground">
            Nome
          </Label>
          <Input id={id} value={nome} maxLength={80} onChange={(e) => setNome(e.target.value)} className="bg-background" />
        </div>
        <Button type="submit" disabled={salvando}>
          {salvando ? "Salvando…" : substitui ? "Salvar alterações" : "Salvar dashboard"}
        </Button>
      </form>
      {erro && (
        <p role="alert" className="px-1 text-xs text-bad">
          {erro}
        </p>
      )}
    </div>
  )
}
