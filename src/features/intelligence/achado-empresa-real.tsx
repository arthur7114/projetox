import { ChevronRight, MoreHorizontal } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { Link, useNavigate, useParams } from "react-router"

import { EvidenceLine } from "@/components/domain/evidence-line"
import { TelaQueNaoCarregou } from "@/components/domain/falha-de-leitura"
import { GraficoPorDia } from "@/components/domain/grafico-por-dia"
import { StatusNote } from "@/components/domain/status-note"
import { useAskContext, useAskScreenContext } from "@/components/shell/ask-context"
import { EmpresaSemFonte } from "@/components/shell/empresa-sem-fonte"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"
import { Textarea } from "@/components/ui/textarea"
import { temDado, useConexoes, type Conexao } from "@/features/integrations/conexoes-dados"
import { agenteDoAchado, criterioDoAchado, dadoDoAchado, desde, destinoDoAchado, ehDoGeo, nomeDaRegra, ROTULO_DA_SEVERIDADE, ROTULO_DO_GRUPO } from "@/features/intelligence/achado-texto"
import { SeverityMark } from "@/features/intelligence/components/severity-mark"
import { triarAchado, useAchadosReais, useMidia, type Achado } from "@/lib/conta/dados"
import { formatar, metricas, type IdDaMetrica } from "@/lib/conta/metricas"
import { diaCurto, faixa } from "@/lib/conta/periodo"
import { reportLink } from "@/lib/report-link"
import { cn } from "@/lib/utils"
import type { EmpresaReal } from "@/lib/conta/empresa-aberta"

// 04.1 Detalhe do achado (PD-083 · PD-084 · PD-087): cabeçalho, DETECÇÃO (regra · valor vs referência e limite · série
// dos 14 dias · conta · período), o dado, a LEITURA DA IA (interpretação · hipótese · recomendação, escrita pelo job
// quando o achado de Precisa de ação abre · Q86 A) e as ações (Investigar · Pedir ao agente · Registrar decisão ·
// Adiar · Resolver · Criar relatório), com o histórico. Abrir um achado aberto o marca como visto (o banco só aplica o
// "visto" em achado aberto: não desfaz um "Adiar" que chegue antes dele).

const ESTADO: Record<Achado["estado"], string> = { aberto: "Aberto", visto: "Visto", adiado: "Adiado", decidido: "Em acompanhamento", resolvido: "Resolvido" }

export function AchadoDaEmpresaReal({ empresa }: { empresa: EmpresaReal }) {
  const { dados: fontes, erro, recarregar } = useConexoes(empresa.id)
  const conexao = fontes?.conexoes.find((c) => c.fonte === "meta_ads")
  if (!fontes) return erro ? <TelaQueNaoCarregou titulo="Achado" oque="as fontes da empresa" tentar={recarregar} /> : <Skeleton className="h-64 w-full" />
  if (!temDado(conexao)) return <EmpresaSemFonte empresa={empresa} />
  return <Detalhe empresa={empresa} conexao={conexao} />
}

function Detalhe({ empresa, conexao }: { empresa: EmpresaReal; conexao: Conexao }) {
  const { insightId = "" } = useParams()
  const { dados, erro, recarregar } = useAchadosReais(empresa.id)
  const [decidindo, setDecidindo] = useState(false)
  const [texto, setTexto] = useState("")
  const [nota, setNota] = useState<string | null>(null)
  const a = dados?.achados.find((x) => x.id === insightId)
  const moeda = conexao.moeda ?? "BRL"
  const navigate = useNavigate()

  // Aberto e lido: vira "visto" uma vez (o histórico registra quem viu); os outros estados ficam como estão.
  const marcado = useRef<string | null>(null)
  const aberto = a?.estado === "aberto" ? a.id : null
  useEffect(() => {
    if (!aberto || marcado.current === aberto) return
    marcado.current = aberto
    void triarAchado(aberto, "visto").then((r) => (r.ok ? recarregar() : undefined))
  }, [aberto, recarregar])

  useAskScreenContext("Achado", a ? [a.titulo, `dado: ${dadoDoAchado(a, empresa.vocabulario, moeda)}`] : [], a ? { kind: "insight", id: a.id } : undefined)
  const { setOpen } = useAskContext()
  useEffect(() => {
    if (!nota) return
    const t = window.setTimeout(() => setNota(null), 6000)
    return () => window.clearTimeout(t)
  }, [nota])

  if (dados && !a)
    return (
      <div className="flex flex-col items-start gap-4">
        <h1 className="font-display text-2xl font-semibold">Achado não encontrado</h1>
        <p className="text-sm text-muted-foreground">Ele pode ter sido resolvido há mais de 30 dias.</p>
        <Link to="/intelligence" className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>
          Voltar aos Achados
        </Link>
      </div>
    )
  if (!a) return erro ? <TelaQueNaoCarregou titulo="Achado" oque="o achado" erro={erro} tentar={recarregar} /> : <Skeleton className="h-64 w-full" />

  const criterio = criterioDoAchado(a, empresa.vocabulario, moeda)
  const agente = agenteDoAchado(a)
  const relatorio = reportLink({
    name: a.titulo,
    scope: "Mídia · mensal",
    sections: ["Resumo executivo", "Indicadores vs meta", "Precisa de ação", "Próximas ações"],
    entity: a.nivel === "campanha" ? { kind: "campaign", id: a.entidadeId } : undefined,
  })
  const triar = async (acao: "adiar" | "resolver" | "reabrir" | "decidir") => {
    const r = await triarAchado(a.id, acao, acao === "decidir" ? texto : undefined, acao === "decidir" ? (criterio ?? undefined) : undefined)
    await recarregar()
    if (!r.ok) return setNota(r.erro === "ja_aberto" ? "Este achado já voltou a abrir." : "Não foi possível agora. Tente de novo.")
    setNota(acao === "adiar" ? "Achado adiado por 7 dias." : acao === "resolver" ? "Achado resolvido." : acao === "reabrir" ? "Achado reaberto." : "Decisão registrada. O achado fica em acompanhamento.")
    if (acao === "decidir") {
      setDecidindo(false)
      setTexto("")
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
      <header className="relative flex flex-col gap-2">
        <nav aria-label="Trilha" className="flex min-w-0 items-center gap-1 text-xs text-muted-foreground">
          <Link to="/" className="shrink-0 rounded-sm outline-none hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring">
            Início
          </Link>
          <ChevronRight aria-hidden className="size-3 shrink-0" />
          <Link to="/intelligence" className="shrink-0 rounded-sm outline-none hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring">
            Achados
          </Link>
          <ChevronRight aria-hidden className="size-3 shrink-0" />
          <span aria-current="page" className="truncate text-foreground">
            {a.titulo}
          </span>
        </nav>
        <h1 className="flex items-start gap-2 font-display text-2xl font-semibold">
          <SeverityMark severity={a.severidade} className="mt-1.5 size-5 shrink-0" />
          {a.titulo}
        </h1>
        <p className="text-sm text-muted-foreground">
          {ROTULO_DA_SEVERIDADE[a.severidade]}, {ROTULO_DO_GRUPO[a.grupo].toLowerCase()} · {ehDoGeo(a) ? "Monitor de GEO/AEO" : `${a.entidade}, Meta Ads`}, {desde(a)}
        </p>
        <p className="text-sm">
          <span className="font-medium">{ESTADO[a.estado]}</span>
          {a.estado === "adiado" && a.adiadoAte && <span className="text-muted-foreground"> até {diaCurto(a.adiadoAte)}</span>}
          {a.ocorrencias > 1 && <span className="text-muted-foreground"> · {a.ocorrencias}ª vez em 30 dias</span>}
        </p>
        <StatusNote message={nota} />
      </header>

      <Deteccao a={a} empresa={empresa} moeda={moeda} />

      {a.leitura && (
        <Card role="region" aria-labelledby="leitura-da-ia">
          <CardHeader>
            <CardTitle id="leitura-da-ia">Leitura da IA</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <EvidenceLine layer="interpretacao">{a.leitura.interpretacao}</EvidenceLine>
            <EvidenceLine layer="hipotese">{a.leitura.hipotese}</EvidenceLine>
            <EvidenceLine layer="recomendacao">{a.leitura.recomendacao}</EvidenceLine>
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
              {a.leituraEm && <span>Escrita em {diaCurto(a.leituraEm.slice(0, 10))}, com o dado da detecção.</span>}
              <Button variant="ghost" size="xs" onClick={() => setOpen(true)}>
                Perguntar sobre ele
              </Button>
            </p>
          </CardContent>
        </Card>
      )}

      {a.estado === "decidido" && a.decisao && (
        <Card>
          <CardHeader>
            <CardTitle>Em acompanhamento</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-2 text-sm">
            {a.decisao.texto && <p>{a.decisao.texto}</p>}
            {a.decisao.criterio && <p className="text-muted-foreground">{a.decisao.criterio}</p>}
            <p className="text-muted-foreground">Verificar em {diaCurto(a.decisao.verificarEm)}</p>
          </CardContent>
        </Card>
      )}

      <div className="flex flex-wrap gap-2" role="toolbar" aria-label="Ações do achado">
        <Link to={destinoDoAchado(a)} className={cn(buttonVariants({ size: "sm" }))}>
          Investigar
        </Link>
        {agente && a.estado !== "resolvido" && (
          <Link to={`/agents/${agente.id}?achado=${encodeURIComponent(a.id)}`} className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>
            Pedir ao {agente.nome}
          </Link>
        )}
        {a.estado === "resolvido" ? (
          <Button variant="outline" size="sm" onClick={() => void triar("reabrir")}>
            Reabrir
          </Button>
        ) : (
          <>
            {a.estado !== "decidido" && (
              <Button variant="outline" size="sm" onClick={() => setDecidindo(true)}>
                Registrar decisão
              </Button>
            )}
            {a.estado !== "adiado" && (
              <Button variant="outline" size="sm" onClick={() => void triar("adiar")}>
                Adiar 7 dias
              </Button>
            )}
            <Button variant="ghost" size="sm" onClick={() => void triar("resolver")}>
              Resolver
            </Button>
          </>
        )}
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" aria-label="Mais ações" />}>
            <MoreHorizontal />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => navigate(relatorio)}>Criar relatório</DropdownMenuItem>
            {/* As regras de meta e de orçamento leem as metas do mês; as de variação, o limite da regra (ligar ou desligar). */}
            <DropdownMenuItem onClick={() => navigate("/goals")}>{a.regra.startsWith("G") || a.regra.startsWith("B") ? "Ajustar a meta" : "Ver as regras de detecção"}</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <section aria-labelledby="historico" className="flex flex-col gap-2">
        <h2 id="historico" className="text-base font-semibold">
          Histórico
        </h2>
        <ol className="flex flex-col gap-1 text-sm">
          {[...a.historico].reverse().map((h, i) => (
            <li key={`${h.em}-${i}`} className="flex flex-wrap gap-x-2">
              <span className="text-muted-foreground tabular-nums">{diaCurto(h.em.slice(0, 10))}</span>
              <span>
                {h.texto}
                {h.pessoa ? `, por ${h.pessoa}` : ""}
              </span>
            </li>
          ))}
        </ol>
      </section>

      <Dialog open={decidindo} onOpenChange={setDecidindo}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Registrar decisão</DialogTitle>
            <DialogDescription>O achado sai de "Precisa de ação" e fica em acompanhamento por 7 dias.</DialogDescription>
          </DialogHeader>
          <form className="flex flex-col gap-3" onSubmit={(e) => { e.preventDefault(); void triar("decidir") }}>
            <Label htmlFor="decisao">O que foi decidido</Label>
            <Textarea id="decisao" value={texto} onChange={(e) => setTexto(e.target.value)} maxLength={300} placeholder="Ex.: reduzir o orçamento do conjunto que mais encareceu" />
            {criterio && <p className="text-xs text-muted-foreground">Critério: {criterio}</p>}
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setDecidindo(false)}>
                Cancelar
              </Button>
              <Button type="submit">Registrar</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}

/** DETECÇÃO: a regra, o valor contra a referência e o limite, e a série que a regra leu. */
function Deteccao({ a, empresa, moeda }: { a: Achado; empresa: EmpresaReal; moeda: string }) {
  const e = a.evidencia
  const janela = e.janela
  const de = e.anterior?.de ?? janela?.de ?? null
  const ate = janela?.ate ?? null
  const { dados } = useMidia(empresa.id, de, ate, "nenhum", e.campanha ?? undefined)
  const defs = metricas(empresa.vocabulario)
  const def = defs[a.metrica as IdDaMetrica]
  const u = e.unidade ?? "int"
  const limite = typeof e.limite === "number" ? `${e.limite > 0 ? "+" : "−"}${Math.round(Math.abs(e.limite) * 100)}%` : null
  return (
    <Card>
      <CardHeader>
        <CardTitle>Detecção</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4 text-sm">
        <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
          <div className="flex flex-col">
            <dt className="text-xs text-muted-foreground">Regra</dt>
            <dd>{nomeDaRegra(a.regra)}</dd>
          </div>
          <div className="flex flex-col">
            <dt className="text-xs text-muted-foreground">Fonte e conta</dt>
            <dd>{ehDoGeo(a) ? "Monitor de GEO/AEO, respostas do ChatGPT, do Gemini e do Google" : `Meta Ads, ${a.entidade}`}</dd>
          </div>
          {typeof e.atual === "number" && (
            <div className="flex flex-col">
              <dt className="text-xs text-muted-foreground">Valor</dt>
              <dd className="tabular-nums">
                {formatar(u, e.atual, moeda)}
                {typeof e.referencia === "number" && <span className="text-muted-foreground"> vs {formatar(u, e.referencia, moeda)}{a.regra.startsWith("D") ? " antes" : " (meta)"}</span>}
              </dd>
            </div>
          )}
          {(limite || janela) && (
            <div className="flex flex-col">
              <dt className="text-xs text-muted-foreground">Período</dt>
              <dd>
                {janela ? faixa(janela.de, janela.ate) : "mês corrente"}
                {e.anterior && <span className="text-muted-foreground"> vs {faixa(e.anterior.de, e.anterior.ate)}</span>}
                {limite && <span className="text-muted-foreground"> · limite {limite}</span>}
              </dd>
            </div>
          )}
        </dl>
        <p className="text-muted-foreground">dado: {dadoDoAchado(a, empresa.vocabulario, moeda)}</p>
        {def && dados && dados.dias.length > 1 && (
          <GraficoPorDia dias={dados.dias} diasComparacao={[]} metricas={[def]} moeda={moeda} comparando={false} rotuloDoPeriodo={de && ate ? faixa(de, ate) : ""} className="shadow-none ring-0" />
        )}
      </CardContent>
    </Card>
  )
}
