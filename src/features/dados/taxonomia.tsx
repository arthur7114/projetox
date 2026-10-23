import { useState } from "react"

import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { textoDoErro } from "@/features/dashboards/textos"
import { rotuloDoTipo, salvarTaxonomia, sugerirTaxonomia, TIPOS_DE_CAMPANHA, useTaxonomia, type CampanhaDaTaxonomia, type TipoDeCampanha } from "@/lib/conta/dashboards"
import { TIPO } from "@/styles/tipo"

// A taxonomia das campanhas (PD-151 · PD-212 · Dados da empresa › Taxonomia): o nome normalizado de cada campanha e a
// tag com o tipo dela, na página inteira (até 22/10, um diálogo em Dashboards). "Sugerir com a IA" preenche (nada é
// gravado); a pessoa confere, ajusta e salva. O nome normalizado aparece nos dashboards; o tipo vira o filtro "Tipo de
// campanha". Nome vazio volta ao da Meta; a opção automática volta ao tipo pelo nome (o padrão de nomes · PD-213) ou,
// sem ele, ao que o objetivo da Meta diz.

type Rascunho = Record<string, { nome: string; tipo: TipoDeCampanha | "objetivo" }>

/** O tipo sem tag: pelo nome (o padrão de nomes), senão pelo objetivo da Meta Ads. */
const tipoAutomatico = (c: CampanhaDaTaxonomia) => c.tipoDoNome ?? c.tipoDoObjetivo
function rotuloAutomatico(c: CampanhaDaTaxonomia) {
  const t = tipoAutomatico(c)
  return `${c.tipoDoNome ? "Pelo nome" : "Pelo objetivo"}${t ? ` (${rotuloDoTipo(t)})` : ""}`
}

const ERROS: Record<string, string> = {
  ia_sem_configuracao: "A IA não está ligada neste espaço: ligue em Integrações › Inteligência artificial.",
  ia_limite_da_reserva: "A reserva de IA da plataforma acabou no mês: conecte a chave do espaço em Integrações.",
  ia_sem_resposta: "A IA não respondeu desta vez. Tente de novo.",
  sem_dado: "A Meta Ads ainda não trouxe campanhas.",
}

export function TaxonomiaDaEmpresa({ empresa, avisar }: { empresa: string; avisar: (texto: string) => void }) {
  const { dados, erro, recarregar } = useTaxonomia(empresa, true)
  const [rascunho, setRascunho] = useState<Rascunho>({})
  const [ocupado, setOcupado] = useState<"sugerir" | "salvar" | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)
  const campanhas = dados?.campanhas ?? []
  const valor = (c: CampanhaDaTaxonomia) => rascunho[c.id] ?? { nome: c.nome ?? "", tipo: c.tag && c.tipo ? c.tipo : "objetivo" }
  const mudar = (c: CampanhaDaTaxonomia, d: Partial<Rascunho[string]>) => setRascunho((r) => ({ ...r, [c.id]: { ...valor(c), ...d } }))
  const mudadas = Object.keys(rascunho).length
  const semTag = campanhas.filter((c) => !c.tag && !tipoAutomatico(c)).length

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
        novo[i.id] = { nome: i.nome, tipo: c && i.tipo === tipoAutomatico(c) ? "objetivo" : i.tipo }
      }
      return novo
    })
    setAviso(`A IA sugeriu ${r.dados.itens.length} ${r.dados.itens.length === 1 ? "nome" : "nomes"}. Confira e salve.`)
  }

  const salvar = async () => {
    const itens = Object.entries(rascunho).map(([id, v]) => ({ id, nome: v.nome.trim() || null, tipo: v.tipo === "objetivo" ? null : v.tipo }))
    if (!itens.length) return
    setOcupado("salvar")
    setAviso(null)
    const r = await salvarTaxonomia(empresa, itens)
    setOcupado(null)
    if (!r.ok) return setAviso(textoDoErro(r.erro))
    setRascunho({})
    void recarregar()
    avisar(`Taxonomia salva: ${r.dados.gravados} ${r.dados.gravados === 1 ? "campanha" : "campanhas"}.`)
  }

  return (
    <Card className="shadow-e1 ring-0">
      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex max-w-2xl flex-col gap-1">
            <h2 className={TIPO.secao}>Taxonomia das campanhas</h2>
            <p className="text-sm text-muted-foreground">
              Um nome no mesmo padrão para cada campanha e a tag com o tipo. Os dashboards mostram o nome normalizado e filtram pelo tipo.
              {semTag > 0 ? ` ${semTag} ${semTag === 1 ? "campanha está" : "campanhas estão"} sem tipo.` : ""}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" variant="outline" onClick={() => void sugerir()} disabled={!campanhas.length || ocupado !== null}>
              {ocupado === "sugerir" ? "Pensando nos nomes…" : "Sugerir com a IA"}
            </Button>
            <Button size="sm" onClick={() => void salvar()} disabled={ocupado !== null || !mudadas} aria-busy={ocupado === "salvar" || undefined}>
              {ocupado === "salvar" ? "Salvando…" : "Salvar a taxonomia"}
            </Button>
          </div>
        </div>
        {aviso && (
          <p role="status" className="text-xs text-muted-foreground">
            {aviso}
          </p>
        )}
        {!dados && !erro ? (
          <div className="flex flex-col gap-2" aria-busy>
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        ) : erro && !dados ? (
          <p role="alert" className="text-sm">
            {textoDoErro(erro, "Não foi possível ler as campanhas agora.")}{" "}
            <button type="button" className="font-medium text-link underline-offset-4 hover:underline" onClick={() => void recarregar()}>
              Tentar de novo
            </button>
          </p>
        ) : campanhas.length === 0 ? (
          <p className="text-sm text-muted-foreground">A Meta Ads ainda não trouxe campanhas.</p>
        ) : (
          <Table aria-label="Campanhas" className="table-fixed">
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="max-sm:hidden">Na Meta Ads</TableHead>
                <TableHead>Nome normalizado</TableHead>
                <TableHead className="w-56">Tipo</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {campanhas.map((c) => {
                const v = valor(c)
                return (
                  <TableRow key={c.id} data-mudada={rascunho[c.id] ? true : undefined}>
                    <TableCell className="max-sm:hidden">
                      <span className="block truncate text-muted-foreground" title={c.nomeDaMeta}>
                        {c.nomeDaMeta}
                      </span>
                    </TableCell>
                    <TableCell>
                      <Input value={v.nome} onChange={(e) => mudar(c, { nome: e.target.value })} maxLength={120} placeholder={c.nomeDaMeta} aria-label={`Nome normalizado de ${c.nomeDaMeta}`} className="h-8" />
                    </TableCell>
                    <TableCell>
                      <Select value={v.tipo} onValueChange={(t) => mudar(c, { tipo: (t ?? "objetivo") as TipoDeCampanha | "objetivo" })}>
                        <SelectTrigger size="sm" aria-label={`Tipo de ${c.nomeDaMeta}`} className="w-full">
                          <SelectValue>{(t: string) => (t === "objetivo" ? rotuloAutomatico(c) : (rotuloDoTipo(t) ?? t))}</SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="objetivo">{rotuloAutomatico(c)}</SelectItem>
                          {TIPOS_DE_CAMPANHA.map((t) => (
                            <SelectItem key={t.id} value={t.id}>
                              {t.rotulo}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  )
}
