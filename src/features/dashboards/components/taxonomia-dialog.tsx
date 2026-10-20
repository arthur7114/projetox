import { useState } from "react"

import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { textoDoErro } from "@/features/dashboards/textos"
import { rotuloDoTipo, salvarTaxonomia, sugerirTaxonomia, TIPOS_DE_CAMPANHA, useTaxonomia, type CampanhaDaTaxonomia, type TipoDeCampanha } from "@/lib/conta/dashboards"

// A taxonomia das campanhas (requisitos do William, página 8 · PD-151 · contrato 16): o nome normalizado de cada
// campanha e a tag com o tipo dela. "Sugerir com a IA" preenche os campos (nada é gravado); a pessoa confere, ajusta e
// salva. O nome normalizado aparece nos dashboards; o tipo vira o filtro "Tipo de campanha". Nome vazio volta ao da Meta;
// "Pelo objetivo" volta ao tipo que a Meta diz.

type Rascunho = Record<string, { nome: string; tipo: TipoDeCampanha | "objetivo" }>

const ERROS: Record<string, string> = {
  ia_sem_configuracao: "A IA não está ligada neste espaço: ligue em Integrações › Inteligência artificial.",
  ia_limite_da_reserva: "A reserva de IA da plataforma acabou no mês: conecte a chave do espaço em Integrações.",
  ia_sem_resposta: "A IA não respondeu desta vez. Tente de novo.",
  sem_dado: "A Meta Ads ainda não trouxe campanhas.",
}

export function TaxonomiaDialog({ empresa, open, onOpenChange, onSalvo }: { empresa: string; open: boolean; onOpenChange: (o: boolean) => void; onSalvo: (n: number) => void }) {
  const { dados, erro, recarregar } = useTaxonomia(empresa, open)
  const [rascunho, setRascunho] = useState<Rascunho>({})
  const [ocupado, setOcupado] = useState<"sugerir" | "salvar" | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)
  const campanhas = dados?.campanhas ?? []
  const valor = (c: CampanhaDaTaxonomia) => rascunho[c.id] ?? { nome: c.nome ?? "", tipo: c.tag && c.tipo ? c.tipo : "objetivo" }
  const mudar = (c: CampanhaDaTaxonomia, d: Partial<Rascunho[string]>) => setRascunho((r) => ({ ...r, [c.id]: { ...valor(c), ...d } }))

  const sugerir = async () => {
    setOcupado("sugerir")
    setAviso(null)
    const r = await sugerirTaxonomia(empresa)
    setOcupado(null)
    if (!r.ok) return setAviso(ERROS[r.erro] ?? textoDoErro(r.erro))
    setRascunho((atual) => {
      const novo = { ...atual }
      for (const i of r.dados.itens) {
        const c = campanhas.find((x) => x.id === i.id)
        novo[i.id] = { nome: i.nome, tipo: c && i.tipo === c.tipoDoObjetivo ? "objetivo" : i.tipo }
      }
      return novo
    })
    setAviso(`A IA sugeriu ${r.dados.itens.length} ${r.dados.itens.length === 1 ? "nome" : "nomes"}. Confira e salve.`)
  }

  const salvar = async () => {
    const itens = Object.entries(rascunho).map(([id, v]) => ({ id, nome: v.nome.trim() || null, tipo: v.tipo === "objetivo" ? null : v.tipo }))
    if (!itens.length) return onOpenChange(false)
    setOcupado("salvar")
    setAviso(null)
    const r = await salvarTaxonomia(empresa, itens)
    setOcupado(null)
    if (!r.ok) return setAviso(textoDoErro(r.erro))
    setRascunho({})
    void recarregar()
    onSalvo(r.dados.gravados)
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!o) {
          setRascunho({})
          setAviso(null)
        }
        onOpenChange(o)
      }}
    >
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Taxonomia das campanhas</DialogTitle>
          <DialogDescription>Um nome no mesmo padrão para cada campanha e a tag com o tipo. Os dashboards mostram o nome normalizado e filtram pelo tipo.</DialogDescription>
        </DialogHeader>
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="outline" onClick={() => void sugerir()} disabled={!campanhas.length || ocupado !== null}>
            {ocupado === "sugerir" ? "Pensando nos nomes…" : "Sugerir com a IA"}
          </Button>
          {aviso && (
            <span role="status" className="text-xs text-muted-foreground">
              {aviso}
            </span>
          )}
        </div>
        {!dados && !erro ? (
          <div className="flex flex-col gap-2" aria-busy>
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        ) : erro && !dados ? (
          <p role="alert" className="text-sm text-muted-foreground">
            {textoDoErro(erro, "Não foi possível ler as campanhas agora.")}
          </p>
        ) : campanhas.length === 0 ? (
          <p className="text-sm text-muted-foreground">A Meta Ads ainda não trouxe campanhas.</p>
        ) : (
          <ul aria-label="Campanhas" className="flex flex-col divide-y divide-border/70">
            {campanhas.map((c) => {
              const v = valor(c)
              return (
                <li key={c.id} className="grid grid-cols-1 gap-2 py-2.5 sm:grid-cols-[minmax(0,1fr)_12rem] sm:items-end">
                  <label className="flex min-w-0 flex-col gap-1 text-sm">
                    <span className="truncate text-xs text-muted-foreground" title={c.nomeDaMeta}>
                      Na Meta: {c.nomeDaMeta}
                    </span>
                    <Input value={v.nome} onChange={(e) => mudar(c, { nome: e.target.value })} maxLength={120} placeholder={c.nomeDaMeta} aria-label={`Nome normalizado de ${c.nomeDaMeta}`} className="h-8" />
                  </label>
                  <Select value={v.tipo} onValueChange={(t) => mudar(c, { tipo: (t ?? "objetivo") as TipoDeCampanha | "objetivo" })}>
                    <SelectTrigger size="sm" aria-label={`Tipo de ${c.nomeDaMeta}`} className="w-full">
                      <SelectValue>{(t: string) => (t === "objetivo" ? `Pelo objetivo${c.tipoDoObjetivo ? ` (${rotuloDoTipo(c.tipoDoObjetivo)})` : ""}` : (rotuloDoTipo(t) ?? t))}</SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="objetivo">Pelo objetivo{c.tipoDoObjetivo ? ` (${rotuloDoTipo(c.tipoDoObjetivo)})` : ""}</SelectItem>
                      {TIPOS_DE_CAMPANHA.map((t) => (
                        <SelectItem key={t.id} value={t.id}>
                          {t.rotulo}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </li>
              )
            })}
          </ul>
        )}
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={() => void salvar()} disabled={ocupado !== null || !Object.keys(rascunho).length}>
            {ocupado === "salvar" ? "Salvando…" : "Salvar a taxonomia"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
