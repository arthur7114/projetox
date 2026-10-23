import { useCallback, useEffect, useState } from "react"
import { Link, Navigate, useSearchParams } from "react-router"

import { StatusNote } from "@/components/domain/status-note"
import { useAskScreenContext } from "@/components/shell/ask-context"
import { CabecalhoDaPagina } from "@/components/shell/cabecalho-da-pagina"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { SuasMetricas } from "@/features/dados/suas-metricas"
import { PadraoDeNomesDaEmpresa } from "@/features/dados/padrao-de-nomes"
import { ResultadoPorTipo } from "@/features/dados/resultado-por-tipo"
import { TaxonomiaDaEmpresa } from "@/features/dados/taxonomia"
import { useMetasReais, type IdDaMeta } from "@/lib/conta/dados"
import { salvarContexto, useContextoDaEmpresa } from "@/lib/conta/empresa"
import { empresaAberta, vocabDe, type EmpresaReal } from "@/lib/conta/empresa-aberta"
import { metricas, metricasComMeta, metricasDaFaixa, type IdDaMetrica } from "@/lib/conta/metricas"
import { VOCABULARIOS, type Vocabulario } from "@/lib/conta/tipos"
import { TIPO } from "@/styles/tipo"

// Administração › Dados da empresa (PD-212 · contrato 22): a camada de configuração que as outras telas leem. Um lugar
// só para dizer o que conta como resultado, que métricas existem e como cada uma se calcula, e como cada campanha se
// classifica (a tag de cada uma, ou o padrão de nomes da agência · PD-213). Metas, Dashboards e o Início apontam para
// cá. Por empresa; o resultado e o padrão de nomes só o Administrador muda (como em Contexto da empresa), a taxonomia
// quem é da empresa (PD-151).

const ABAS = [
  ["resultado", "Resultado e conversões"],
  ["metricas", "Métricas"],
  ["taxonomia", "Taxonomia das campanhas"],
  ["padrao", "Padrão de nomes"],
] as const
type Aba = (typeof ABAS)[number][0]
type Escolha = Vocabulario | "automatico"

/** O evento da Meta Ads que vira o resultado em cada vocabulário (PD-081 · PD-097 · `interno.acao_do_resultado`). */
const EVENTO: Record<Vocabulario, string> = {
  venda: "a compra (omni_purchase), com o valor dela como receita atribuída",
  lead: "o lead (lead), nos formulários e no site",
  conversa: "a conversa iniciada por mensagem (WhatsApp, Messenger, Direct)",
}

/** Como cada métrica se calcula, nas somas da Meta Ads (as mesmas fórmulas do Gerenciador de Anúncios). */
function comoCalcula(id: IdDaMetrica, v: Vocabulario): string {
  const r = vocabDe(v)
  const formulas: Record<IdDaMetrica, string> = {
    spend: "O valor gasto nas campanhas no período.",
    leads: `A soma ${EVENTO[v].split(",")[0].replace(/^a /, "da ").replace(/^o /, "do ")}.`,
    cpl: `Investimento ÷ ${r.resultados}.`,
    roas: "Receita atribuída ÷ investimento.",
    ctr: "Cliques ÷ impressões.",
    cpm: "Investimento ÷ impressões × 1.000.",
    impressions: "Quantas vezes os anúncios apareceram.",
    clicks: "Todos os cliques nos anúncios.",
    linkClicks: "Os cliques que levaram para fora da Meta (site, WhatsApp, formulário).",
    cpc: "Investimento ÷ cliques.",
    taxa: `${r.resultados.charAt(0).toUpperCase()}${r.resultados.slice(1)} ÷ cliques no link.`,
    receita: "O valor das compras que a Meta Ads atribui aos anúncios (não é o da loja).",
  }
  return formulas[id]
}

export function DadosScreen() {
  return empresaAberta ? <DadosDaEmpresa empresa={empresaAberta} /> : <Navigate to="/onboarding" replace />
}

function DadosDaEmpresa({ empresa }: { empresa: EmpresaReal }) {
  const [params, setParams] = useSearchParams()
  const aba: Aba = ABAS.some(([v]) => v === params.get("aba")) ? (params.get("aba") as Aba) : "resultado"
  useAskScreenContext("Dados da empresa", [`Aba: ${ABAS.find((a) => a[0] === aba)?.[1] ?? aba}`])
  const [nota, setNota] = useState<{ texto: string; n: number } | null>(null)
  const avisar = useCallback((texto: string) => setNota((cur) => ({ texto, n: (cur?.n ?? 0) + 1 })), [])
  useEffect(() => {
    if (!nota) return
    const t = setTimeout(() => setNota(null), 4000)
    return () => clearTimeout(t)
  }, [nota])

  return (
    <Tabs value={aba} onValueChange={(v) => setParams({ aba: String(v) }, { replace: true })} className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <div className="relative flex flex-col gap-4">
        <CabecalhoDaPagina
          titulo="Dados da empresa"
          resumo={`O que conta como resultado, as métricas e a taxonomia das campanhas da ${empresa.nome}. Valem no Início, nos Dashboards, nas Metas e nos Relatórios.`}
          abas={
            <TabsList>
              {ABAS.map(([v, l]) => (
                <TabsTrigger key={v} value={v}>
                  {l}
                </TabsTrigger>
              ))}
            </TabsList>
          }
        />
        <StatusNote message={nota?.texto} />
      </div>
      <TabsContent value="resultado" className="flex flex-col gap-6">
        <AbaDoResultado empresa={empresa} avisar={avisar} />
        <ResultadoPorTipo empresa={empresa.id} administrador={empresa.perfil === "administrador"} avisar={avisar} />
      </TabsContent>
      <TabsContent value="metricas">
        <AbaDasMetricas empresa={empresa} avisar={avisar} />
      </TabsContent>
      <TabsContent value="taxonomia">
        <TaxonomiaDaEmpresa empresa={empresa.id} avisar={avisar} />
      </TabsContent>
      <TabsContent value="padrao">
        <PadraoDeNomesDaEmpresa empresa={empresa} avisar={avisar} />
      </TabsContent>
    </Tabs>
  )
}

/** O que conta como resultado (PD-097): automático pelo que as campanhas otimizam, ou escolhido pelo Administrador. */
function AbaDoResultado({ empresa, avisar }: { empresa: EmpresaReal; avisar: (texto: string) => void }) {
  const { dados: c, erro, recarregar } = useContextoDaEmpresa(empresa.id)
  const [escolha, setEscolha] = useState<Escolha | null>(null)
  const [salvando, setSalvando] = useState(false)
  const [falha, setFalha] = useState<string | null>(null)
  if (!c)
    return erro ? (
      <p role="alert" className="text-sm">
        Não foi possível ler o resultado da empresa agora.{" "}
        <button type="button" className="font-medium text-link underline-offset-4 hover:underline" onClick={() => void recarregar()}>
          Tentar de novo
        </button>
      </p>
    ) : (
      <Skeleton className="h-48 w-full rounded-xl" />
    )
  const atual: Escolha = c.vocabularioAutomatico ? "automatico" : c.vocabulario
  const valor = escolha ?? atual
  const salvar = async () => {
    if (valor === atual) return
    setSalvando(true)
    setFalha(null)
    const r = await salvarContexto(empresa.id, { vocabulario: valor })
    setSalvando(false)
    if (!r.ok) return setFalha(r.erro === "sem_permissao" ? "Só o Administrador da empresa muda o resultado." : "Não foi possível salvar agora. Tente de novo.")
    setEscolha(null)
    await recarregar()
    avisar("Resultado salvo. Os números e os achados passam a contar o novo resultado.")
  }
  const titulo = (v: Vocabulario) => VOCABULARIOS.find((x) => x.id === v)?.titulo ?? v
  return (
    <Card className="shadow-e1 ring-0">
      <CardContent className="flex flex-col gap-5">
        <div className="flex max-w-2xl flex-col gap-1">
          <h2 className={TIPO.secao}>O que conta como resultado</h2>
          <p className="text-sm text-muted-foreground">
            Hoje, o resultado da {empresa.nome} é <span className="font-medium text-foreground">{titulo(c.vocabulario).toLowerCase()}</span>: {EVENTO[c.vocabulario]}.
            {c.vocabularioAutomatico ? " Escolhido sozinho, pelo que as campanhas otimizam na Meta Ads nos últimos 30 dias." : " Escolhido à mão."}
          </p>
        </div>
        <RadioGroup value={valor} onValueChange={(v) => setEscolha(v as Escolha)} aria-label="Resultado da mídia" disabled={!c.administrador} className="gap-0 divide-y divide-border/70 rounded-xl border">
          {[{ id: "automatico" as const, titulo: "Automático", nota: "Segue o que as campanhas otimizam na Meta Ads, pelo investimento dos últimos 30 dias." }, ...VOCABULARIOS].map((v) => (
            <div key={v.id} className="flex items-start gap-3 px-4 py-3">
              <RadioGroupItem value={v.id} id={`resultado-${v.id}`} aria-describedby={`resultado-${v.id}-nota`} className="mt-0.5" />
              <span className="flex flex-col gap-0.5">
                <Label htmlFor={`resultado-${v.id}`}>{v.titulo}</Label>
                <span id={`resultado-${v.id}-nota`} className="text-xs text-muted-foreground">
                  {v.id === "automatico" ? v.nota : `${v.nota} Conta ${EVENTO[v.id]}.`}
                </span>
              </span>
            </div>
          ))}
        </RadioGroup>
        {c.administrador ? (
          <div className="flex flex-wrap items-center gap-3">
            <Button size="sm" onClick={() => void salvar()} disabled={salvando || valor === atual} aria-busy={salvando || undefined}>
              {salvando ? "Salvando…" : "Salvar o resultado"}
            </Button>
            {valor !== atual && <span className="text-xs text-muted-foreground">Trocar muda os números de todos os meses, em todas as telas, e refaz os achados.</span>}
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">Só o Administrador da empresa muda o resultado.</p>
        )}
        {falha && (
          <p role="alert" className="text-xs text-destructive">
            {falha}
          </p>
        )}
      </CardContent>
    </Card>
  )
}

/** As métricas da empresa (PD-212): o nome no vocabulário dela, como se calcula e onde é usada. */
function AbaDasMetricas({ empresa, avisar }: { empresa: EmpresaReal; avisar: (texto: string) => void }) {
  const defs = metricas(empresa.vocabulario)
  const { dados: metas } = useMetasReais(empresa.id)
  const comMeta = new Set<IdDaMetrica>(metricasComMeta(empresa.vocabulario))
  const naFaixa = new Set(metricasDaFaixa(empresa.vocabulario))
  const ids = (Object.keys(defs) as IdDaMetrica[]).filter((id) => id !== "roas" && id !== "receita" ? true : empresa.vocabulario === "venda")
  const alvo = (id: IdDaMetrica) => metas?.metas.find((m) => m.metrica === (id as IdDaMeta))
  return (
    <Card className="shadow-e1 ring-0">
      <CardContent className="flex flex-col gap-4">
        <div className="flex max-w-2xl flex-col gap-1">
          <h2 className={TIPO.secao}>Métricas</h2>
          <p className="text-sm text-muted-foreground">As métricas que a The Growth calcula com a Meta Ads, no vocabulário da {empresa.nome}. As que aceitam meta aparecem em Nova meta.</p>
        </div>
        <Table aria-label="Métricas da empresa" className="table-fixed">
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="w-28 sm:w-44">Métrica</TableHead>
              <TableHead>Como calcula</TableHead>
              <TableHead className="w-24 max-sm:hidden">Melhor</TableHead>
              <TableHead className="w-56 max-md:hidden">Usada em</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {ids.map((id) => {
              const d = defs[id]
              const meta = alvo(id)
              const usos = [naFaixa.has(id) ? "Início e Desempenho" : "Desempenho", comMeta.has(id) ? (meta ? "uma meta deste mês" : "aceita meta") : null].filter(Boolean)
              return (
                <TableRow key={id}>
                  <TableCell className="font-medium">{d.rotulo}</TableCell>
                  <TableCell className="text-sm whitespace-normal text-ink-2">{comoCalcula(id, empresa.vocabulario)}</TableCell>
                  <TableCell className="text-muted-foreground max-sm:hidden">{d.maiorMelhor ? "Maior" : "Menor"}</TableCell>
                  <TableCell className="text-muted-foreground max-md:hidden">
                    {usos.join(" · ")}
                    {meta && (
                      <>
                        {" "}
                        <Link to="/goals" className="font-medium text-link underline-offset-4 hover:underline">
                          Ver
                        </Link>
                      </>
                    )}
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
        <SuasMetricas empresa={empresa} avisar={avisar} />
      </CardContent>
    </Card>
  )
}
