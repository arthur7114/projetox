import { ArrowRight, MoreHorizontal, Star } from "lucide-react"
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react"
import { Link, useNavigate } from "react-router"

import { StatusNote } from "@/components/domain/status-note"
import { useAskScreenContext } from "@/components/shell/ask-context"
import { LacunaDaFonte } from "@/components/shell/empresa-sem-fonte"
import { usePeriodoReal } from "@/components/shell/use-periodo-real"
import { Button, buttonVariants } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ExcluirDialog, RenomearDialog, type Alvo } from "@/features/dashboards/components/dialogos"
import { TaxonomiaDialog } from "@/features/dashboards/components/taxonomia-dialog"
import { recomendar } from "@/features/dashboards/recomendar"
import { diaDoInstante, fontesDaLinha, nomesDasFontes, precisaDe, textoDoDadoAte, textoDoErro } from "@/features/dashboards/textos"
import { temDado, useConexoes } from "@/features/integrations/conexoes-dados"
import { relatorioDoDashboard, TEMAS_DOS_MODELOS, useCentralDeDashboards, type DashboardSalvo, type PredefinidoNaLista, type TemaDoModelo } from "@/lib/conta/dashboards"
import { empresaAberta, type EmpresaReal } from "@/lib/conta/empresa-aberta"
import { formatar } from "@/lib/conta/metricas"
import { useFavoritos } from "@/lib/favoritos"
import { cn } from "@/lib/utils"

// 16 Dashboards (PD-070 · PD-091 · PD-145 · contrato 16): a central da empresa aberta. No topo, a conversa ("o que você
// quer saber?"): enquanto a pessoa escreve, os modelos prontos que respondem aparecem embaixo; enviar abre a conversa
// com a IA que monta o dashboard (16.2). Ao lado, os favoritos. Embaixo, a galeria dos modelos prontos por tema (com
// dois números do período, ou o conector que falta · PD-095) e os dashboards que alguém da empresa pediu à IA.

const LINK = "rounded-sm font-medium text-link underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"

/** A caixa de conversa (AI Elements) carrega sob demanda: o resto da lista abre sem ela (CLAUDE.md › IA e conversa). */
const CaixaDeConversa = lazy(() => import("@/components/conversa/caixa-de-conversa").then((m) => ({ default: m.CaixaDeConversa })))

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
  const [pedido, setPedido] = useState("")
  const [tema, setTema] = useState<TemaDoModelo | "todos">("todos")
  const [taxonomia, setTaxonomia] = useState(false)
  const favoritos = useFavoritos("dashboards")
  const moeda = dados?.fonte.meta?.moeda ?? "BRL"
  const dadoAte = textoDoDadoAte(dados?.dadoAte ?? null)
  const modelos = useMemo(() => dados?.predefinidos ?? [], [dados])
  const recomendados = useMemo(() => recomendar(pedido, modelos), [pedido, modelos])
  const temas = TEMAS_DOS_MODELOS.filter((t) => modelos.some((m) => m.tema === t))
  const naGaleria = tema === "todos" ? modelos : modelos.filter((m) => m.tema === tema)
  // Os favoritos que ainda existem (um personalizado excluído sai da lista), na ordem em que a pessoa marcou.
  const favoritosNaTela = favoritos.ids
    .map((id) => modelos.find((m) => m.id === id) ?? dados?.salvos.find((s) => s.id === id))
    .filter((x): x is PredefinidoNaLista | DashboardSalvo => !!x)
  // As sugestões do campo vazio: uma pergunta de cada um dos primeiros modelos com número.
  const sugestoes = modelos
    .filter((m) => m.estado === "pronto")
    .slice(0, 3)
    .map((m) => m.perguntas[0])
    .filter((s): s is string => !!s)

  // Os que precisam de conector vão numa linha só: um por predefinido passava dos 12 detalhes que a API aceita.
  const precisam = modelos.filter((d) => d.estado === "precisa")
  useAskScreenContext("Dashboards", [
    `Período: ${periodo.rotulo}`,
    ...modelos
      .filter((d) => d.estado !== "precisa")
      .slice(0, 8)
      .map((d) => `${d.titulo}: ${d.numeros.map((n) => `${n.rotulo} ${formatar(n.unidade, n.atual, moeda)}`).join(", ") || d.descricao}`),
    ...(precisam.length ? [`Precisam de conector: ${precisam.map((d) => d.titulo).join(", ")}`] : []),
    `Seus dashboards: ${dados?.salvos.length ?? 0}`,
  ])

  useEffect(() => {
    if (!nota) return
    const t = setTimeout(() => setNota(null), 4000)
    return () => clearTimeout(t)
  }, [nota])

  /** Enviar abre a conversa que monta o dashboard (16.2), já com o pedido. */
  const enviar = (texto: string) => {
    const q = texto.trim()
    if (!q) return
    navigate("/dashboards/novo", { state: { pedido: q } })
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <header className="relative flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="flex flex-col gap-1">
          <h1 className="font-display text-2xl font-semibold">Dashboards</h1>
          <p className="text-sm text-muted-foreground">{dadoAte ? `${periodo.rotulo} · ${maiuscula(dadoAte)}` : periodo.rotulo}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {temDado(conexao) && (
            <Button size="sm" variant="ghost" onClick={() => setTaxonomia(true)}>
              Taxonomia das campanhas
            </Button>
          )}
          <Link to="/dashboards/novo" ref={criarRef} className={cn(buttonVariants({ size: "sm", variant: "outline" }))}>
            Criar dashboard
          </Link>
        </div>
        <StatusNote message={nota} />
      </header>

      {/* Sem dado da Meta Ads, ou com a fonte em falha: a lacuna de sempre (PD-030), e a lista continua abaixo. */}
      {fontes && (!temDado(conexao) || conexao.estado !== "ativa") && <LacunaDaFonte empresa={empresa} conexao={conexao} />}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <section aria-labelledby="o-que-saber" className="flex min-w-0 flex-col gap-3 rounded-xl border bg-card p-4">
          <h2 id="o-que-saber" className="font-heading text-base font-semibold tracking-tight">
            O que você quer saber?
          </h2>
          <Suspense fallback={<Skeleton className="h-24 w-full" />}>
            <CaixaDeConversa
              id="pedido-de-dashboard"
              valor={pedido}
              onValor={setPedido}
              onEnviar={(m) => enviar(m.text)}
              placeholder="Ex.: quanto custa cada resultado por campanha?"
              rotulo="O que você quer saber?"
              sugestoes={pedido ? [] : sugestoes}
              onSugestao={(s) => setPedido(s)}
              sugestoesAbaixo
              rodape="Enviar abre a conversa com a IA, que monta o dashboard com o dado da Meta Ads."
            />
          </Suspense>
          {pedido.trim() && (
            <div className="flex flex-col gap-2" aria-live="polite">
              <p className="text-xs text-muted-foreground">{recomendados.length ? "Prontos que respondem" : "Nenhum pronto responde a isso: envie e a IA monta um."}</p>
              {recomendados.length > 0 && (
                <ul aria-label="Prontos que respondem" className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {recomendados.map((m) => (
                    <li key={m.id}>
                      <Link to={`/dashboards/${m.id}`} className="flex h-full flex-col gap-0.5 rounded-lg border px-3 py-2 text-sm outline-none hover:border-foreground/20 hover:bg-muted/40 focus-visible:ring-2 focus-visible:ring-ring">
                        <span className="font-medium">{m.titulo}</span>
                        <span className="line-clamp-2 text-xs text-muted-foreground">{m.estado === "precisa" ? precisaDe(m.falta) : m.descricao}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </section>

        <section aria-labelledby="favoritos" className="flex min-w-0 flex-col gap-2 rounded-xl border bg-card p-4">
          <h2 id="favoritos" className="font-heading text-base font-semibold tracking-tight">
            Favoritos
          </h2>
          {favoritosNaTela.length === 0 ? (
            <p className="text-sm text-muted-foreground">Marque a estrela de um dashboard para ele ficar aqui.</p>
          ) : (
            <ul aria-label="Dashboards favoritos" className="-mx-2 flex flex-col">
              {favoritosNaTela.map((f) => (
                <li key={f.id}>
                  <Link to={`/dashboards/${f.id}`} className="flex items-center justify-between gap-2 rounded-md px-2 py-1.5 text-sm outline-none hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring">
                    <span className="truncate">{f.titulo}</span>
                    <ArrowRight aria-hidden className="size-3.5 shrink-0 text-muted-foreground" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {erro && !dados ? (
        <p role="alert" className="rounded-xl border bg-card px-4 py-6 text-sm text-muted-foreground">
          {textoDoErro(erro, "Não foi possível ler os dashboards agora.")}{" "}
          <button type="button" className={LINK} onClick={() => void recarregar()}>
            Tentar de novo
          </button>
        </p>
      ) : (
        <div className="flex flex-col gap-6">
          <section aria-labelledby="modelos-prontos" className="flex min-w-0 flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 id="modelos-prontos" className="font-heading text-base font-semibold tracking-tight">
                Modelos prontos{modelos.length ? ` · ${modelos.length}` : ""}
              </h2>
              {temas.length > 1 && (
                <Tabs value={tema} onValueChange={(v) => setTema(v as TemaDoModelo | "todos")} className="max-w-full min-w-0">
                  <TabsList aria-label="Temas" className="max-w-full justify-start overflow-x-auto">
                    <TabsTrigger value="todos">Todos</TabsTrigger>
                    {temas.map((t) => (
                      <TabsTrigger key={t} value={t}>
                        {t}
                      </TabsTrigger>
                    ))}
                  </TabsList>
                </Tabs>
              )}
            </div>
            {!dados ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3" aria-busy>
                {[0, 1, 2, 3, 4, 5].map((i) => (
                  <Skeleton key={i} className="h-32 w-full" />
                ))}
              </div>
            ) : (
              <ul aria-label="Modelos prontos" className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {naGaleria.map((d) => (
                  <CartaoDoModelo key={d.id} d={d} moeda={moeda} favorito={favoritos.eFavorito(d.id)} onFavorito={() => favoritos.alternar(d.id)} />
                ))}
              </ul>
            )}
          </section>

          <section aria-labelledby="seus-dashboards" className="flex min-w-0 flex-col gap-3 rounded-xl border bg-card p-4">
            <h2 id="seus-dashboards" className="font-heading text-base font-semibold tracking-tight">
              {dados?.salvos.length ? `Seus dashboards · ${dados.salvos.length}` : "Seus dashboards"}
            </h2>
            {!dados ? (
              <Skeleton className="h-12 w-full" />
            ) : dados.salvos.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Diga o que quer saber na conversa acima e a IA monta com o dado da Meta Ads.{" "}
                <Link to="/dashboards/novo" className={LINK}>
                  Criar dashboard
                </Link>
              </p>
            ) : (
              <ul aria-label="Seus dashboards" className="-mx-3 flex flex-col divide-y divide-border/70">
                {dados.salvos.map((d) => (
                  <LinhaDoSalvo
                    key={d.id}
                    d={d}
                    favorito={favoritos.eFavorito(d.id)}
                    onFavorito={() => favoritos.alternar(d.id)}
                    onMudar={() => navigate(`/dashboards/novo?de=${d.id}`)}
                    onCompartilhar={() => navigate(`/dashboards/${d.id}?compartilhar=1`)}
                    onRelatorio={() => navigate(relatorioDoDashboard(d.id))}
                    onRenomear={() => setRenomear({ id: d.id, titulo: d.titulo, links: d.links })}
                    onExcluir={() => setExcluir({ id: d.id, titulo: d.titulo, links: d.links })}
                  />
                ))}
              </ul>
            )}
          </section>
        </div>
      )}

      <TaxonomiaDialog
        empresa={empresa.id}
        open={taxonomia}
        onOpenChange={setTaxonomia}
        onSalvo={(n) => {
          setTaxonomia(false)
          setNota(`Taxonomia salva: ${n} ${n === 1 ? "campanha" : "campanhas"}.`)
          void recarregar()
        }}
      />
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

/** A estrela de favorito: botão próprio, por cima do link do cartão (como nos agentes). */
function Estrela({ titulo, favorito, onFavorito, className }: { titulo: string; favorito: boolean; onFavorito: () => void; className?: string }) {
  return (
    <Button variant="ghost" size="icon-xs" onClick={onFavorito} aria-pressed={favorito} aria-label={favorito ? `Tirar ${titulo} dos favoritos` : `Favoritar ${titulo}`} className={cn("z-10 text-muted-foreground", className)}>
      <Star className={cn(favorito && "fill-current text-foreground")} />
    </Button>
  )
}

/** O cartão do modelo pronto: o link cobre o cartão; nome, para quem, as fontes e os dois números (ou o que falta). */
function CartaoDoModelo({ d, moeda, favorito, onFavorito }: { d: PredefinidoNaLista; moeda: string; favorito: boolean; onFavorito: () => void }) {
  return (
    <li className="group relative flex min-h-32 flex-col gap-1 rounded-xl border bg-card p-4 pr-10 transition-colors hover:border-foreground/20 has-focus-visible:ring-2 has-focus-visible:ring-ring">
      <Link to={`/dashboards/${d.id}`} className="font-heading text-sm font-semibold tracking-tight outline-none after:absolute after:inset-0 after:rounded-xl">
        {d.titulo}
      </Link>
      <p className="line-clamp-2 text-sm text-muted-foreground">{d.descricao}</p>
      <p className="text-xs text-muted-foreground">
        {d.paraQuem} · {nomesDasFontes(fontesDaLinha(d))}
      </p>
      <div className="mt-auto pt-2">
        {d.estado === "precisa" ? (
          <span className="text-xs text-foreground">{precisaDe(d.falta)}</span>
        ) : d.estado === "sincronizando" ? (
          <span className="text-xs text-muted-foreground">Importando o histórico</span>
        ) : (
          <span className="flex gap-6">
            {d.numeros.map((n) => (
              <span key={n.metrica} className="flex min-w-0 flex-col">
                <span className="text-sm font-semibold tabular-nums">{formatar(n.unidade, n.atual, moeda)}</span>
                <span className="truncate text-xs text-muted-foreground">{n.rotulo}</span>
              </span>
            ))}
          </span>
        )}
      </div>
      <Estrela titulo={d.titulo} favorito={favorito} onFavorito={onFavorito} className="absolute top-3 right-3" />
    </li>
  )
}

function LinhaDoSalvo({
  d,
  favorito,
  onFavorito,
  onMudar,
  onCompartilhar,
  onRelatorio,
  onRenomear,
  onExcluir,
}: {
  d: DashboardSalvo
  favorito: boolean
  onFavorito: () => void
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
        <Estrela titulo={d.titulo} favorito={favorito} onFavorito={onFavorito} />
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
