import { MoreHorizontal } from "lucide-react"
import { useEffect, useState } from "react"
import { useSearchParams } from "react-router"

import { FalhaDeLeitura, TelaQueNaoCarregou } from "@/components/domain/falha-de-leitura"
import { GoalStatusPill } from "@/components/domain/goal-status-pill"
import { StatusNote } from "@/components/domain/status-note"
import { useAskScreenContext } from "@/components/shell/ask-context"
import { FaixaDaFonte, LacunaDaFonte } from "@/components/shell/empresa-sem-fonte"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Switch } from "@/components/ui/switch"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { frescorDaFonte, temDado, useConexoes, type Conexao } from "@/features/integrations/conexoes-dados"
import { chamarApi } from "@/lib/conta/api"
import { useMetasReais, useMidia, type IdDaMeta } from "@/lib/conta/dados"
import { decorridoDoMes, formatar, lerMeta, metricas, metricasComMeta, REGRAS, somar, valorDe, type DefinicaoDaMetrica } from "@/lib/conta/metricas"
import { hojeEmBrasilia, somarDias } from "@/lib/conta/periodo"
import type { EmpresaReal } from "@/lib/conta/empresa-aberta"

// 07 Metas (Q81 A · PD-054 · PD-083 · PD-087): metas do mês corrente sobre a Meta Ads, com o ritmo e a projeção nas
// cumulativas, a sugestão pelo histórico do mês passado (PD-071, sem benchmark de segmento: não há base real) e as
// regras de detecção que a Meta Ads sustenta (Q82 A), ligáveis por quem é da empresa. O atual vem da API, do dia 1 até
// hoje. Sem dado da fonte a tela abre do mesmo jeito (definir a meta é um dos primeiros passos): sem atual nem sugestão.

const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"]
const nomeDoMes = (dia: string) => MESES[Number(dia.slice(5, 7)) - 1]

/** O nome da meta na frase: sigla fica como é ("CPA"), o resto em minúscula ("orçamento"). */
function nomeNaFrase(def: DefinicaoDaMetrica) {
  const r = def.meta ?? def.rotulo
  return r === r.toUpperCase() ? r : r.toLowerCase()
}

/**
 * O alvo digitado, como se escreve em pt-BR: vírgula é decimal e ponto antes de grupos de 3 dígitos é milhar.
 * "10.000" → 10000 · "1.500,50" → 1500.5 · "2,5" → 2.5. Ponto em outra posição segue decimal: "2.5" → 2.5.
 */
function numero(texto: string): number | null {
  const t = texto.trim().replace(/[R$\sx%]/g, "")
  if (!t) return null
  const milhar = /^[1-9]\d{0,2}(\.\d{3})+(,\d+)?$/.test(t)
  const n = Number(milhar || t.includes(",") ? t.replace(/\./g, "").replace(",", ".") : t)
  return Number.isFinite(n) && n > 0 ? n : null
}

/** Sugestão pelo seu histórico (PD-071): o mês passado com 5% de melhora no sentido da métrica; orçamento, o mesmo. */
function sugestao(def: DefinicaoDaMetrica, passado: number | null): number | null {
  if (passado === null || passado <= 0) return null
  if (def.id === "spend") return Math.round(passado)
  const v = def.maiorMelhor ? passado * 1.05 : passado * 0.95
  return def.unidade === "int" ? Math.round(v) : def.unidade === "brl" ? Math.round(v * 100) / 100 : Math.round(v * 10) / 10
}

export function MetasDaEmpresaReal({ empresa }: { empresa: EmpresaReal }) {
  const { dados: fontes, erro, recarregar } = useConexoes(empresa.id)
  if (!fontes) return erro ? <TelaQueNaoCarregou titulo="Metas" oque="as fontes da empresa" tentar={recarregar} /> : <Skeleton className="h-64 w-full" />
  return <Metas empresa={empresa} conexao={fontes.conexoes.find((c) => c.fonte === "meta_ads")} />
}

function Metas({ empresa, conexao }: { empresa: EmpresaReal; conexao: Conexao | undefined }) {
  const hoje = hojeEmBrasilia()
  const mes = decorridoDoMes()
  const inicioDoPassado = `${somarDias(mes.mes, -1).slice(0, 8)}01`
  const comDado = temDado(conexao)
  const { dados: midia, erro: erroDaMidia, recarregar: lerMidia } = useMidia(empresa.id, comDado ? inicioDoPassado : null, hoje, "nenhum")
  const { dados: metas, erro: erroDasMetas, recarregar } = useMetasReais(empresa.id)
  const [params, setParams] = useSearchParams()
  const defs = metricas(empresa.vocabulario)
  const disponiveis = metricasComMeta(empresa.vocabulario)
  const [dialogo, setDialogo] = useState<{ metrica: IdDaMeta | ""; alvo: string; editando: boolean } | null>(null)
  const [nota, setNota] = useState<{ texto: string; desfazer?: () => void } | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  // "Definir meta" do Início chega com `?nova=1&metrica=CPA`, e "Nova meta" da paleta com `?nova=1`: o diálogo abre com
  // a métrica (se já houver meta dela, salvar atualiza a que existe). A chegada é lida a cada mudança da URL, não só na
  // montagem: pela paleta (⌘K) com Metas já aberta, o diálogo também abre. A URL é limpa em seguida (efeito abaixo).
  const chegada = params.get("nova") === "1" ? `metrica=${params.get("metrica") ?? ""}` : null
  const [chegadaLida, setChegadaLida] = useState<string | null>(null)
  if (chegada !== chegadaLida) {
    setChegadaLida(chegada)
    if (chegada) {
      const rotulo = params.get("metrica")
      const id = disponiveis.find((d) => defs[d].rotulo === rotulo || defs[d].meta === rotulo)
      setDialogo({ metrica: id ?? "", alvo: "", editando: false })
      setErro(null)
    }
  }
  const moeda = conexao?.moeda ?? "BRL"

  const doMes = somar((midia?.dias ?? []).filter((d) => d.dia >= mes.mes))
  const doPassado = somar((midia?.dias ?? []).filter((d) => d.dia < mes.mes))
  const lista = (metas?.metas ?? []).filter((m) => disponiveis.includes(m.metrica))
  const semMeta = disponiveis.filter((id) => !lista.some((m) => m.metrica === id))
  // Sem dado da fonte, nada de "R$ 0": o atual fica vazio e a meta, sem leitura.
  const atualDe = (id: IdDaMeta) => (comDado ? valorDe(id, doMes) : null)
  const leituras = lista.map((m) => ({ m, def: defs[m.metrica], atual: atualDe(m.metrica), leitura: lerMeta(defs[m.metrica], m.alvo, atualDe(m.metrica), mes.fracao, moeda) }))
  const noAlvo = leituras.filter((l) => l.leitura?.status === "on-track").length
  const desligadas = new Set(metas?.regrasDesligadas ?? [])

  useAskScreenContext("Metas", [`${lista.length} metas em ${nomeDoMes(mes.mes)}`, ...leituras.map((l) => `${l.def.meta ?? l.def.rotulo}: ${l.leitura?.rotulo ?? "sem dado"}`)])

  const pedidoPelaUrl = params.get("nova") === "1"
  useEffect(() => {
    if (pedidoPelaUrl)
      setParams((p) => {
        const n = new URLSearchParams(p)
        n.delete("nova")
        n.delete("metrica")
        return n
      }, { replace: true })
  }, [pedidoPelaUrl, setParams])

  useEffect(() => {
    if (!nota) return
    const t = window.setTimeout(() => setNota(null), 8000)
    return () => window.clearTimeout(t)
  }, [nota])

  const salvar = async (metrica: IdDaMeta, alvo: number) => {
    const r = await chamarApi(`/api/empresas/${empresa.id}/metas`, { method: "POST", corpo: { metrica, alvo } })
    await recarregar()
    return r.ok
  }

  const enviar = async () => {
    if (!dialogo?.metrica) return setErro("Escolha a métrica.")
    const alvo = numero(dialogo.alvo)
    if (alvo === null) return setErro("Digite um alvo maior que zero.")
    const ok = await salvar(dialogo.metrica, alvo)
    if (!ok) return setErro("Não foi possível salvar a meta agora. Tente de novo.")
    const def = defs[dialogo.metrica]
    setNota({ texto: `Meta de ${nomeNaFrase(def)} ${dialogo.editando ? "atualizada" : "criada"}: ${formatar(def.unidade, alvo, moeda)}.` })
    setDialogo(null)
    setErro(null)
  }

  const excluir = async (metrica: IdDaMeta, alvo: number) => {
    const r = await chamarApi(`/api/empresas/${empresa.id}/metas/${metrica}`, { method: "DELETE" })
    await recarregar()
    const def = defs[metrica]
    setNota(r.ok ? { texto: `Meta de ${nomeNaFrase(def)} excluída.`, desfazer: () => void salvar(metrica, alvo).then(() => setNota(null)) } : { texto: "Não foi possível excluir agora." })
  }

  const ligar = async (regra: string, ligada: boolean) => {
    await chamarApi(`/api/empresas/${empresa.id}/regras/${regra}`, { method: "PUT", corpo: { ligada } })
    await recarregar()
  }

  const resumo = !metas ? null : lista.length === 0 ? `Nenhuma meta em ${nomeDoMes(mes.mes)}` : `${noAlvo} de ${lista.length} no alvo`

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <header className="relative flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
        <div className="flex flex-col gap-1">
          <h1 className="font-display text-2xl font-semibold">Metas</h1>
          <p className="text-sm text-muted-foreground">
            {resumo ?? (erroDasMetas ? "Metas do mês" : "Carregando")}
            {comDado && ` · Meta Ads ${frescorDaFonte(conexao)}`}
          </p>
        </div>
        <Button size="sm" onClick={() => setDialogo({ metrica: semMeta[0] ?? "", alvo: "", editando: false })} disabled={!metas || semMeta.length === 0}>
          Nova meta
        </Button>
        <StatusNote message={nota?.texto} action={nota?.desfazer ? { label: "Desfazer", onClick: nota.desfazer } : null} />
      </header>
      {comDado ? <FaixaDaFonte empresa={empresa} conexao={conexao} /> : <LacunaDaFonte empresa={empresa} conexao={conexao} />}

      {!metas && erroDasMetas ? (
        <FalhaDeLeitura oque="as metas" erro={erroDasMetas} tentar={recarregar} />
      ) : comDado && !midia && erroDaMidia ? (
        <FalhaDeLeitura oque="os números da Meta Ads do mês" erro={erroDaMidia} tentar={lerMidia} />
      ) : !metas || (comDado && !midia) ? (
        <Skeleton className="h-48 w-full" />
      ) : (
        <>
          {lista.length > 0 && (
            <Card className="gap-0 py-0">
              <Table aria-label={`Metas de ${nomeDoMes(mes.mes)}`}>
                <TableHeader>
                  <TableRow>
                    <TableHead scope="col">Métrica</TableHead>
                    <TableHead scope="col" className="text-right">Alvo</TableHead>
                    <TableHead scope="col" className="text-right">Atual</TableHead>
                    <TableHead scope="col">Distância</TableHead>
                    <TableHead scope="col">Status</TableHead>
                    <TableHead scope="col"><span className="sr-only">Ações</span></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {leituras.map(({ m, def, atual, leitura }) => (
                    <TableRow key={m.metrica}>
                      <TableCell className="font-medium">{def.meta ?? def.rotulo}</TableCell>
                      <TableCell className="text-right tabular-nums">{formatar(def.unidade, m.alvo, moeda)}</TableCell>
                      <TableCell className="text-right tabular-nums">{formatar(def.unidade, atual, moeda)}</TableCell>
                      <TableCell className="text-muted-foreground tabular-nums">{leitura?.leitura ?? "sem dado ainda"}</TableCell>
                      <TableCell>{leitura ? <GoalStatusPill status={leitura.status} label={leitura.rotulo} /> : <span className="text-xs text-muted-foreground">sem dado</span>}</TableCell>
                      <TableCell className="w-10 text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger render={<Button variant="ghost" size="icon-xs" aria-label={`Ações da meta de ${def.meta ?? def.rotulo}`} />}>
                            <MoreHorizontal />
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => setDialogo({ metrica: m.metrica, alvo: String(m.alvo).replace(".", ","), editando: true })}>Editar</DropdownMenuItem>
                            <DropdownMenuItem onClick={() => void excluir(m.metrica, m.alvo)}>Excluir</DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
          )}
          {lista.some((m) => defs[m.metrica].cumulativa) && (
            <p className="-mt-3 text-xs text-muted-foreground">
              Projeção: o que acumulou até agora, esticado para o mês ({mes.dia} de {mes.diasNoMes} dias). É estimativa, não garantia.
            </p>
          )}

          {semMeta.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>
                  Sem meta · {semMeta.length}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="flex flex-col divide-y divide-border/70 text-sm">
                  {semMeta.map((id) => {
                    const def = defs[id]
                    const s = comDado ? sugestao(def, valorDe(id, doPassado)) : null
                    return (
                      <li key={id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3 first:pt-0 last:pb-0">
                        <span className="flex min-w-0 flex-col">
                          <span className="font-medium">{def.meta ?? def.rotulo}</span>
                          <span className="text-xs text-muted-foreground">
                            {comDado ? (
                              <>
                                {formatar(def.unidade, valorDe(id, doMes), moeda)} em {nomeDoMes(mes.mes)}
                                {s !== null && `, sugestão ${formatar(def.unidade, s, moeda)} pelo seu histórico (${nomeDoMes(inicioDoPassado)})`}
                              </>
                            ) : (
                              "A sugestão pelo seu histórico aparece depois da primeira sincronização."
                            )}
                          </span>
                        </span>
                        <span className="flex gap-1.5">
                          {s !== null && (
                            <Button variant="outline" size="xs" onClick={() => void salvar(id, s).then((ok) => setNota({ texto: ok ? `Meta de ${nomeNaFrase(def)} criada: ${formatar(def.unidade, s, moeda)}.` : "Não foi possível criar a meta agora." }))}>
                              Usar
                            </Button>
                          )}
                          <Button variant="ghost" size="xs" onClick={() => setDialogo({ metrica: id, alvo: s !== null ? String(s).replace(".", ",") : "", editando: false })}>
                            Definir
                          </Button>
                        </span>
                      </li>
                    )
                  })}
                </ul>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle>Regras de detecção</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="grid gap-x-8 gap-y-3 text-sm sm:grid-cols-2">
                {REGRAS.map((r) => (
                  <li key={r.id} className="flex items-center justify-between gap-3">
                    <Label htmlFor={`regra-${r.id}`} className="flex min-w-0 flex-col items-start gap-0 font-normal">
                      <span>{r.nome}</span>
                      <span className="text-xs text-muted-foreground">{r.familia}</span>
                    </Label>
                    <Switch id={`regra-${r.id}`} checked={!desligadas.has(r.id)} onCheckedChange={(v) => void ligar(r.id, Boolean(v))} />
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </>
      )}

      <Dialog open={dialogo !== null} onOpenChange={(v) => { if (!v) { setDialogo(null); setErro(null) } }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{dialogo?.editando ? "Editar meta" : "Nova meta"}</DialogTitle>
            <DialogDescription>Meta de {nomeDoMes(mes.mes)}, sobre a Meta Ads.</DialogDescription>
          </DialogHeader>
          {dialogo && (
            <form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); void enviar() }}>
              <div className="flex flex-col gap-2">
                <Label htmlFor="meta-metrica">Métrica</Label>
                <Select value={dialogo.metrica} onValueChange={(v) => setDialogo({ ...dialogo, metrica: String(v ?? "") as IdDaMeta })} disabled={dialogo.editando}>
                  <SelectTrigger id="meta-metrica" className="w-full">
                    <SelectValue placeholder="Escolher métrica">{dialogo.metrica ? (defs[dialogo.metrica].meta ?? defs[dialogo.metrica].rotulo) : undefined}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {(dialogo.editando ? [dialogo.metrica as IdDaMeta] : semMeta).map((id) => (
                      <SelectItem key={id} value={id}>
                        {defs[id].meta ?? defs[id].rotulo}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {dialogo.metrica && <span className="text-xs text-muted-foreground">{defs[dialogo.metrica].maiorMelhor ? "Maior é melhor." : "Menor é melhor."}{defs[dialogo.metrica].cumulativa ? " Lida pelo ritmo do mês." : ""}</span>}
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="meta-alvo">Alvo</Label>
                <Input id="meta-alvo" inputMode="decimal" value={dialogo.alvo} onChange={(e) => setDialogo({ ...dialogo, alvo: e.target.value })} placeholder={dialogo.metrica ? (defs[dialogo.metrica].unidade === "brl" ? "R$\u00a00" : defs[dialogo.metrica].unidade === "x" ? "0,0x" : defs[dialogo.metrica].unidade === "pct" ? "0,0%" : "0") : ""} aria-invalid={Boolean(erro)} aria-describedby={erro ? "meta-erro" : undefined} />
              </div>
              {erro && (
                <p id="meta-erro" role="alert" className="text-sm text-destructive">
                  {erro}
                </p>
              )}
              <DialogFooter>
                <Button type="button" variant="ghost" onClick={() => setDialogo(null)}>
                  Cancelar
                </Button>
                <Button type="submit">{dialogo.editando ? "Salvar" : "Criar meta"}</Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
