import { MoreHorizontal } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { Link, useNavigate } from "react-router"

import { Panel } from "@/components/domain/panel"
import { StatusNote } from "@/components/domain/status-note"
import { useAskScreenContext } from "@/components/shell/ask-context"
import { LacunaDaFonte } from "@/components/shell/empresa-sem-fonte"
import { usePeriodoReal } from "@/components/shell/use-periodo-real"
import { Button, buttonVariants } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Skeleton } from "@/components/ui/skeleton"
import { ExcluirDialog, RenomearDialog, type Alvo } from "@/features/dashboards/components/dialogos"
import { creditos, diaDoInstante, fontesDaLinha, nomesDasFontes, precisaDe, textoDoDadoAte, textoDoErro } from "@/features/dashboards/textos"
import { temDado, useConexoes } from "@/features/integrations/conexoes-dados"
import { CUSTO_DO_DASHBOARD, relatorioDoDashboard, useCentralDeDashboards, type DashboardSalvo, type PredefinidoNaLista } from "@/lib/conta/dashboards"
import { empresaAberta, type EmpresaReal } from "@/lib/conta/empresa-aberta"
import { formatar } from "@/lib/conta/metricas"
import { cn } from "@/lib/utils"

// 16 Dashboards (PD-070 · PD-091 · contrato 16): a central da empresa aberta. Os predefinidos dizem o que mostram, para
// quem servem e as fontes, com dois números do período do topo calculados da Meta Ads; os que dependem de Google Ads,
// GA4, loja ou CRM dizem o conector que falta, sem número (PD-095). "Seus dashboards" são os que alguém da empresa pediu
// à IA (16.2), salvos no banco e visíveis para todos dela.

const LINK = "rounded-sm font-medium text-link underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"

export function DashboardsScreen() {
  return empresaAberta ? <Central empresa={empresaAberta} /> : null
}

const maiuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

function Central({ empresa }: { empresa: EmpresaReal }) {
  const { periodo, comparar } = usePeriodoReal()
  const { dados: fontes } = useConexoes(empresa.id)
  const conexao = fontes?.conexoes.find((c) => c.fonte === "meta_ads")
  const { dados, erro, recarregar } = useCentralDeDashboards(empresa.id, periodo.de, periodo.ate, comparar)
  const navigate = useNavigate()
  const criarRef = useRef<HTMLAnchorElement>(null)
  const [nota, setNota] = useState<string | null>(null)
  const [renomear, setRenomear] = useState<Alvo | null>(null)
  const [excluir, setExcluir] = useState<Alvo | null>(null)
  const moeda = dados?.fonte.meta?.moeda ?? "BRL"
  const dadoAte = textoDoDadoAte(dados?.dadoAte ?? null)

  // Os que precisam de conector vão numa linha só: um por predefinido passava dos 12 detalhes que a API aceita.
  const precisam = (dados?.predefinidos ?? []).filter((d) => d.estado === "precisa")
  useAskScreenContext("Dashboards", [
    `Período: ${periodo.rotulo}`,
    ...(dados?.predefinidos ?? [])
      .filter((d) => d.estado !== "precisa")
      .map((d) => `${d.titulo}: ${d.numeros.map((n) => `${n.rotulo} ${formatar(n.unidade, n.atual, moeda)}`).join(", ") || d.descricao}`),
    ...(precisam.length ? [`Precisam de conector: ${precisam.map((d) => d.titulo).join(", ")}`] : []),
    `Seus dashboards: ${dados?.salvos.length ?? 0}`,
    `Criar dashboard: ${creditos(CUSTO_DO_DASHBOARD)} por dashboard gerado`,
  ])

  useEffect(() => {
    if (!nota) return
    const t = setTimeout(() => setNota(null), 4000)
    return () => clearTimeout(t)
  }, [nota])

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <header className="relative flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="flex flex-col gap-1">
          <h1 className="font-display text-2xl font-semibold">Dashboards</h1>
          <p className="text-sm text-muted-foreground">{dadoAte ? `${periodo.rotulo} · ${maiuscula(dadoAte)}` : periodo.rotulo}</p>
        </div>
        <Link to="/dashboards/novo" ref={criarRef} className={cn(buttonVariants({ size: "sm" }))}>
          Criar dashboard
        </Link>
        <StatusNote message={nota} />
      </header>

      {/* Sem dado da Meta Ads, ou com a fonte em falha: a lacuna de sempre (PD-030), e a lista continua abaixo. */}
      {fontes && (!temDado(conexao) || conexao.estado !== "ativa") && <LacunaDaFonte empresa={empresa} conexao={conexao} />}

      {erro && !dados ? (
        <p role="alert" className="rounded-xl border bg-card px-4 py-6 text-sm text-muted-foreground">
          {textoDoErro(erro, "Não foi possível ler os dashboards agora.")}{" "}
          <button type="button" className={LINK} onClick={() => void recarregar()}>
            Tentar de novo
          </button>
        </p>
      ) : (
        <div className="flex flex-col gap-6">
          <Panel title="Predefinidos" titleId="predefinidos">
            {!dados ? (
              <div className="flex flex-col gap-3" aria-busy>
                {[0, 1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-16 w-full" />
                ))}
              </div>
            ) : (
              <ul className="-mx-3 flex flex-col divide-y divide-border/70">
                {dados.predefinidos.map((d) => (
                  <LinhaDoPredefinido key={d.id} d={d} moeda={moeda} />
                ))}
              </ul>
            )}
          </Panel>

          <Panel title={dados?.salvos.length ? `Seus dashboards · ${dados.salvos.length}` : "Seus dashboards"} titleId="seus-dashboards">
            {!dados ? (
              <Skeleton className="h-12 w-full" />
            ) : dados.salvos.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Descreva o que quer ver e a IA monta com o dado da Meta Ads. {creditos(CUSTO_DO_DASHBOARD)} por dashboard gerado.{" "}
                <Link to="/dashboards/novo" className={LINK}>
                  Criar dashboard
                </Link>
              </p>
            ) : (
              <ul className="-mx-3 flex flex-col divide-y divide-border/70">
                {dados.salvos.map((d) => (
                  <LinhaDoSalvo
                    key={d.id}
                    d={d}
                    onMudar={() => navigate(`/dashboards/novo?de=${d.id}`)}
                    onCompartilhar={() => navigate(`/dashboards/${d.id}?compartilhar=1`)}
                    onRelatorio={() => navigate(relatorioDoDashboard(d.id))}
                    onRenomear={() => setRenomear({ id: d.id, titulo: d.titulo, links: d.links })}
                    onExcluir={() => setExcluir({ id: d.id, titulo: d.titulo, links: d.links })}
                  />
                ))}
              </ul>
            )}
          </Panel>
        </div>
      )}

      <RenomearDialog
        empresa={empresa.id}
        alvo={renomear}
        onClose={() => setRenomear(null)}
        onDone={(titulo) => {
          setRenomear(null)
          setNota(`Renomeado para “${titulo}”.`)
          void recarregar()
        }}
      />
      <ExcluirDialog
        empresa={empresa.id}
        alvo={excluir}
        onClose={() => setExcluir(null)}
        onDone={() => {
          setNota(`“${excluir?.titulo}” excluído.`)
          setExcluir(null)
          void recarregar()
          criarRef.current?.focus()
        }}
      />
    </div>
  )
}

/** A linha inteira é o link (PD-046): nome e o que mostra, para quem e as fontes, os dois números ou o que falta. */
function LinhaDoPredefinido({ d, moeda }: { d: PredefinidoNaLista; moeda: string }) {
  return (
    <li>
      <Link
        to={`/dashboards/${d.id}`}
        className="group grid grid-cols-1 gap-x-8 gap-y-2 rounded-xl px-3 py-3 outline-none hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:items-center"
      >
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className="font-heading text-base font-semibold tracking-tight">{d.titulo}</span>
          <span className="text-sm text-muted-foreground">{d.descricao}</span>
          <span className="text-xs text-muted-foreground">
            {d.paraQuem} · {nomesDasFontes(fontesDaLinha(d))}
          </span>
        </span>
        {d.estado === "precisa" ? (
          <span className="text-xs text-muted-foreground">{precisaDe(d.falta)}</span>
        ) : d.estado === "sincronizando" ? (
          <span className="text-xs text-muted-foreground">Importando o histórico</span>
        ) : (
          <span className="flex gap-6">
            {d.numeros.map((n, i) => (
              <span key={n.metrica} className={cn("flex flex-col", i === 0 ? "w-24" : "w-20")}>
                <span className="text-sm font-semibold tabular-nums">{formatar(n.unidade, n.atual, moeda)}</span>
                <span className="truncate text-xs text-muted-foreground">{n.rotulo}</span>
              </span>
            ))}
          </span>
        )}
        <span className="text-xs font-medium text-muted-foreground group-hover:text-foreground">Abrir</span>
      </Link>
    </li>
  )
}

function LinhaDoSalvo({
  d,
  onMudar,
  onCompartilhar,
  onRelatorio,
  onRenomear,
  onExcluir,
}: {
  d: DashboardSalvo
  onMudar: () => void
  onCompartilhar: () => void
  onRelatorio: () => void
  onRenomear: () => void
  onExcluir: () => void
}) {
  // Quem criou e quando (contrato 16), e a última mudança se foi em outro dia.
  const criado = diaDoInstante(d.criadoEm)
  const atualizado = diaDoInstante(d.atualizadoEm)
  const quando = `criado ${d.autor ? `por ${d.autor} ` : ""}em ${criado}${atualizado !== criado ? `, atualizado em ${atualizado}` : ""}`
  const links = d.links > 0 ? `, ${d.links === 1 ? "compartilhado" : `${d.links} links ativos`}` : ""
  return (
    <li className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 rounded-xl px-3 py-3 hover:bg-muted/60">
      <Link to={`/dashboards/${d.id}`} className="flex min-w-0 flex-col gap-0.5 rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <span className="font-heading text-base font-semibold tracking-tight">{d.titulo}</span>
        {(d.pedido || d.descricao) && <span className="truncate text-sm text-muted-foreground">{d.pedido ? `“${d.pedido}”` : d.descricao}</span>}
        <span className="text-xs text-muted-foreground">
          {d.pecas} {d.pecas === 1 ? "peça" : "peças"}
          {links} · {quando}
        </span>
      </Link>
      <span className="flex items-center gap-1">
        <Link to={`/dashboards/${d.id}`} className={cn(buttonVariants({ variant: "ghost", size: "xs" }))}>
          Abrir
        </Link>
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button variant="ghost" size="icon-xs" aria-label={`Mais ações para ${d.titulo}`} />}>
            <MoreHorizontal />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={onMudar}>Pedir mudança</DropdownMenuItem>
            <DropdownMenuItem onClick={onCompartilhar}>Compartilhar</DropdownMenuItem>
            <DropdownMenuItem onClick={onRelatorio}>Enviar como relatório</DropdownMenuItem>
            <DropdownMenuItem onClick={onRenomear}>Renomear</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onClick={onExcluir}>
              Excluir
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </span>
    </li>
  )
}
