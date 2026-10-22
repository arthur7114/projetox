import { Ellipsis } from "lucide-react"
import { useState } from "react"

import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { rotuloDoTipo, TIPOS_DE_CAMPANHA, type TipoDeCampanha } from "@/lib/conta/dashboards"
import type { EmpresaReal } from "@/lib/conta/empresa-aberta"
import {
  arquivarMetrica,
  BASES,
  formulaEmTexto,
  rotuloDaBase,
  salvarMetrica,
  UNIDADES,
  unidadeSugerida,
  useMetricasDaEmpresa,
  type Base,
  type MetricaPersonalizada,
  type NovaMetrica,
} from "@/lib/conta/metricas-da-empresa"
import { TIPO } from "@/styles/tipo"

// Suas métricas (PD-213 · Dados da empresa › Métricas): a métrica por fórmula sobre as somas da Meta Ads, com o filtro
// por tipo de campanha e por nome. O Administrador cria, muda e arquiva; quem é da empresa lê. Arquivada, some das
// escolhas de Nova meta e as metas que já a usam continuam.

const ERRO: Record<string, string> = {
  ja_registrada: "Já existe uma métrica com esse nome.",
  limite_metricas: "A empresa chegou a 30 métricas. Arquive uma antes.",
  sem_permissao: "Só o Administrador da empresa cria e muda métricas.",
  dados_invalidos: "Confira a fórmula: com ÷ ou −, escolha as duas métricas.",
}

type Rascunho = NovaMetrica & { unidadeTocada: boolean }
const VAZIA: Rascunho = { nome: "", a: "resultados", operacao: null, b: null, unidade: "int", maiorMelhor: true, filtroTipo: null, filtroNome: null, unidadeTocada: false }

export function SuasMetricas({ empresa, avisar }: { empresa: EmpresaReal; avisar: (texto: string) => void }) {
  const { dados, erro, recarregar } = useMetricasDaEmpresa(empresa.id)
  const [editando, setEditando] = useState<{ id?: string; r: Rascunho } | null>(null)
  const admin = empresa.perfil === "administrador"
  const v = empresa.vocabulario

  const arquivar = async (m: MetricaPersonalizada) => {
    const r = await arquivarMetrica(empresa.id, m.id)
    if (!r.ok) return avisar(ERRO[r.erro] ?? "Não foi possível arquivar agora. Tente de novo.")
    await recarregar()
    avisar(m.metas ? `${m.nome} arquivada. As ${m.metas === 1 ? "metas que a usam continuam" : `${m.metas} metas que a usam continuam`}.` : `${m.nome} arquivada.`)
  }

  return (
    <section aria-labelledby="suas-metricas" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex max-w-2xl flex-col gap-1">
          <h3 id="suas-metricas" className={TIPO.tituloDoCartao}>
            Suas métricas
          </h3>
          <p className="text-sm text-muted-foreground">Uma conta sobre os números da Meta Ads, como &quot;leads das campanhas de implante&quot; ou &quot;investimento por clique no link&quot;. Aparecem em Nova meta.</p>
        </div>
        {admin && (
          <Button size="sm" variant="outline" onClick={() => setEditando({ r: VAZIA })}>
            Nova métrica
          </Button>
        )}
      </div>
      {!dados ? (
        erro ? (
          <p role="alert" className="text-sm">
            Não foi possível ler as métricas agora.{" "}
            <button type="button" className="font-medium text-link underline-offset-4 hover:underline" onClick={() => void recarregar()}>
              Tentar de novo
            </button>
          </p>
        ) : (
          <Skeleton className="h-16 w-full" />
        )
      ) : dados.metricas.length === 0 ? (
        <p className="rounded-xl border border-dashed border-brand-slate/60 px-4 py-4 text-sm text-ink-2">{admin ? "Nenhuma métrica sua ainda. Crie a primeira em Nova métrica." : "Nenhuma métrica da empresa ainda. O Administrador cria em Nova métrica."}</p>
      ) : (
        <Table aria-label="Suas métricas" className="table-fixed">
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="w-28 sm:w-44">Métrica</TableHead>
              <TableHead>Como calcula</TableHead>
              <TableHead className="w-24 max-sm:hidden">Melhor</TableHead>
              <TableHead className="w-32 max-md:hidden">Usada em</TableHead>
              {admin && (
                <TableHead className="w-10">
                  <span className="sr-only">Ações</span>
                </TableHead>
              )}
            </TableRow>
          </TableHeader>
          <TableBody>
            {dados.metricas.map((m) => (
              <TableRow key={m.id}>
                <TableCell className="font-medium whitespace-normal">{m.nome}</TableCell>
                <TableCell className="text-sm whitespace-normal text-ink-2">{formulaEmTexto(m, v)}</TableCell>
                <TableCell className="text-muted-foreground max-sm:hidden">{m.maiorMelhor ? "Maior" : "Menor"}</TableCell>
                <TableCell className="text-muted-foreground max-md:hidden">{m.metas ? `${m.metas} ${m.metas === 1 ? "meta" : "metas"}` : "Nenhuma meta"}</TableCell>
                {admin && (
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger render={<Button variant="ghost" size="icon-xs" aria-label={`Mais ações de ${m.nome}`} />}>
                        <Ellipsis aria-hidden />
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => setEditando({ id: m.id, r: { ...m, unidadeTocada: true } })}>Editar</DropdownMenuItem>
                        <DropdownMenuItem variant="destructive" onClick={() => void arquivar(m)}>
                          Arquivar
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
      {editando && (
        <MetricaDialog
          key={editando.id ?? "nova"}
          empresa={empresa}
          id={editando.id}
          inicial={editando.r}
          onClose={() => setEditando(null)}
          onSalva={async (m) => {
            setEditando(null)
            await recarregar()
            avisar(editando.id ? `${m.nome} atualizada.` : `${m.nome} criada. Ela já aparece em Nova meta.`)
          }}
        />
      )}
    </section>
  )
}

function MetricaDialog({ empresa, id, inicial, onClose, onSalva }: { empresa: EmpresaReal; id?: string; inicial: Rascunho; onClose: () => void; onSalva: (m: MetricaPersonalizada) => void }) {
  const [r, setR] = useState<Rascunho>(inicial)
  const [erro, setErro] = useState<string | null>(null)
  const [salvando, setSalvando] = useState(false)
  const v = empresa.vocabulario
  // Mudou a fórmula e a pessoa não escolheu a unidade: a unidade segue a fórmula.
  const formula = (d: Partial<Rascunho>) =>
    setR((x) => {
      const n = { ...x, ...d }
      if (n.operacao && !n.b) n.b = n.a === "investimento" ? "resultados" : "investimento"
      if (!n.operacao) n.b = null
      return n.unidadeTocada ? n : { ...n, unidade: unidadeSugerida(n.a, n.operacao, n.b) }
    })
  const salvar = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!r.nome.trim()) return setErro("Dê um nome à métrica.")
    setSalvando(true)
    setErro(null)
    const m: NovaMetrica = { nome: r.nome.trim(), a: r.a, operacao: r.operacao, b: r.b, unidade: r.unidade, maiorMelhor: r.maiorMelhor, filtroTipo: r.filtroTipo, filtroNome: r.filtroNome?.trim() || null }
    const res = await salvarMetrica(empresa.id, m, id)
    setSalvando(false)
    if (!res.ok) return setErro(ERRO[res.erro] ?? "Não foi possível salvar agora. Tente de novo.")
    onSalva(res.dados)
  }
  const base = (valor: Base, mudar: (b: Base) => void, rotulo: string) => (
    <Select value={valor} onValueChange={(x) => mudar(x as Base)}>
      <SelectTrigger aria-label={rotulo} className="w-full">
        <SelectValue>{(x: string) => rotuloDaBase(x as Base, v)}</SelectValue>
      </SelectTrigger>
      <SelectContent>
        {BASES.filter((b) => b !== "receita" || v === "venda").map((b) => (
          <SelectItem key={b} value={b}>
            {rotuloDaBase(b, v)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <form onSubmit={(e) => void salvar(e)} noValidate className="flex flex-col gap-4">
          <DialogHeader>
            <DialogTitle>{id ? "Editar métrica" : "Nova métrica"}</DialogTitle>
            <DialogDescription>A conta roda sobre os números da Meta Ads, no período de cada tela.</DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="metrica-nome">Nome</Label>
            <Input id="metrica-nome" value={r.nome} onChange={(e) => setR((x) => ({ ...x, nome: e.target.value }))} maxLength={60} placeholder="Ex.: Leads de implante" autoFocus />
          </div>
          <fieldset className="flex flex-col gap-1.5">
            <legend className="mb-1.5 text-sm font-medium">Conta</legend>
            <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-[minmax(0,1fr)_6rem_minmax(0,1fr)]">
              {base(r.a, (a) => formula({ a }), "Primeira métrica")}
              <Select value={r.operacao ?? "nenhuma"} onValueChange={(o) => formula({ operacao: o === "nenhuma" ? null : (o as "dividir" | "subtrair") })}>
                <SelectTrigger aria-label="Operação" className="w-full">
                  <SelectValue>{(o: string) => (o === "dividir" ? "÷" : o === "subtrair" ? "−" : "só ela")}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="nenhuma">só ela</SelectItem>
                  <SelectItem value="dividir">÷ dividir</SelectItem>
                  <SelectItem value="subtrair">− menos</SelectItem>
                </SelectContent>
              </Select>
              {r.operacao && r.b ? base(r.b, (b) => formula({ b }), "Segunda métrica") : <span aria-hidden />}
            </div>
          </fieldset>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="metrica-tipo">Só as campanhas do tipo</Label>
              <Select value={r.filtroTipo ?? "todas"} onValueChange={(t) => setR((x) => ({ ...x, filtroTipo: t === "todas" ? null : (t as TipoDeCampanha) }))}>
                <SelectTrigger id="metrica-tipo" className="w-full">
                  <SelectValue>{(t: string) => (t === "todas" ? "Todos os tipos" : (rotuloDoTipo(t) ?? t))}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todas">Todos os tipos</SelectItem>
                  {TIPOS_DE_CAMPANHA.map((t) => (
                    <SelectItem key={t.id} value={t.id}>
                      {t.rotulo}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="metrica-nome-contem">Com no nome</Label>
              <Input id="metrica-nome-contem" value={r.filtroNome ?? ""} onChange={(e) => setR((x) => ({ ...x, filtroNome: e.target.value }))} maxLength={60} placeholder="Ex.: implante" />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="metrica-unidade">Unidade</Label>
              <Select value={r.unidade} onValueChange={(u) => setR((x) => ({ ...x, unidade: u as Rascunho["unidade"], unidadeTocada: true }))}>
                <SelectTrigger id="metrica-unidade" className="w-full">
                  <SelectValue>{(u: string) => UNIDADES.find((x) => x.id === u)?.rotulo ?? u}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {UNIDADES.map((u) => (
                    <SelectItem key={u.id} value={u.id}>
                      {u.rotulo}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="metrica-melhor">Melhor quando</Label>
              <Select value={r.maiorMelhor ? "maior" : "menor"} onValueChange={(m) => setR((x) => ({ ...x, maiorMelhor: m === "maior" }))}>
                <SelectTrigger id="metrica-melhor" className="w-full">
                  <SelectValue>{(m: string) => (m === "maior" ? "Maior" : "Menor")}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="maior">Maior</SelectItem>
                  <SelectItem value="menor">Menor</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <p className="rounded-lg bg-muted/60 px-3 py-2 text-xs text-ink-2" aria-live="polite">
            {r.nome.trim() || "A métrica"}: {formulaEmTexto(r, v)}
          </p>
          {erro && (
            <p role="alert" className="text-xs text-destructive">
              {erro}
            </p>
          )}
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" disabled={salvando} aria-busy={salvando || undefined}>
              {salvando ? "Salvando…" : id ? "Salvar" : "Criar métrica"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
