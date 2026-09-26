import { useState } from "react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useMql } from "@/lib/mql"
import type { MqlCriterion } from "@/mocks/crm"

const ORIGENS: MqlCriterion["origem"][] = ["Formulário do site", "CRM"]

/**
 * Lead qualificado (MQL) da empresa (PD-065 · contrato 12): de onde vem e a regra em uma frase. Sem critério o MQL não
 * aparece no Início; com um critério novo, conta a partir do próximo lead (não há histórico para inventar).
 */
export function MqlSection({ avisar }: { avisar: (m: string) => void }) {
  const { criterio, setCriterio } = useMql()
  const [editando, setEditando] = useState(false)
  const [origem, setOrigem] = useState<MqlCriterion["origem"]>(criterio?.origem ?? "Formulário do site")
  const [regra, setRegra] = useState(criterio?.regra ?? "")
  const [erro, setErro] = useState<string | null>(null)

  if (!editando)
    return (
      <div id="mql" className="flex flex-col items-start gap-1">
        {criterio ? (
          <>
            <span>
              {criterio.origem}: {criterio.regra.charAt(0).toLowerCase() + criterio.regra.slice(1)}
            </span>
            {criterio.novo && <span className="text-xs text-muted-foreground">Conta a partir do próximo lead.</span>}
          </>
        ) : (
          <span className="text-muted-foreground">Sem critério: o Início não mostra MQL.</span>
        )}
        <Button variant="outline" size="xs" className="mt-1" onClick={() => setEditando(true)}>
          {criterio ? "Editar critério" : "Definir critério"}
        </Button>
      </div>
    )

  return (
    <form
      id="mql"
      noValidate
      className="flex max-w-lg flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault()
        if (!regra.trim()) {
          setErro("Escreva a regra em uma frase, como “escolheu o tratamento e a unidade”.")
          document.getElementById("mql-regra")?.focus()
          return
        }
        const mesmo = criterio && !criterio.novo && criterio.origem === origem && criterio.regra === regra.trim()
        setCriterio(mesmo ? criterio : { origem, regra: regra.trim(), novo: true })
        setEditando(false)
        avisar(mesmo ? "Critério de MQL mantido." : "Critério de MQL salvo. Conta a partir do próximo lead.")
      }}
    >
      <div className="grid grid-cols-[6rem_minmax(0,1fr)] items-center gap-3">
        <Label htmlFor="mql-origem" className="text-muted-foreground">
          De onde vem
        </Label>
        <Select value={origem} onValueChange={(v) => setOrigem((v as MqlCriterion["origem"]) ?? "Formulário do site")}>
          <SelectTrigger id="mql-origem" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {ORIGENS.map((o) => (
              <SelectItem key={o} value={o}>
                {o}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Label htmlFor="mql-regra" className="self-start pt-2 text-muted-foreground">
          Regra
        </Label>
        <div className="flex flex-col gap-1">
          <Input id="mql-regra" value={regra} onChange={(e) => setRegra(e.target.value)} placeholder="Ex.: escolheu o tratamento e a unidade" aria-invalid={!!erro} aria-describedby={erro ? "mql-erro" : "mql-nota"} />
          <span id={erro ? "mql-erro" : "mql-nota"} className={erro ? "text-xs text-destructive" : "text-xs text-muted-foreground"}>
            {erro ?? (origem === "CRM" ? "A etapa do CRM que marca o lead como qualificado." : "O campo do formulário que separa quem está pronto para conversar.")}
          </span>
        </div>
      </div>
      <div className="flex gap-2">
        <Button type="submit" size="sm">
          Salvar
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={() => setEditando(false)}>
          Cancelar
        </Button>
      </div>
    </form>
  )
}
