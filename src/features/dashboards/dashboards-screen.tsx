import type { FileUIPart } from "ai"
import { ArrowRight, ArrowUpRight, MoreHorizontal, Plug, Star } from "lucide-react"
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react"
import { Link, useNavigate } from "react-router"

import { variacao } from "@shared/widgets/calculos"
import type { Melhor } from "@shared/widgets/esquema"
import { EsqueletoDaCaixa } from "@/components/conversa/esqueleto-da-caixa"
import { EstadoVazio } from "@/components/domain/estado-vazio"
import { StatusNote } from "@/components/domain/status-note"
import { Cascata, LinhaEmCascata } from "@/components/movimento/cascata"
import { NumeroQueRola } from "@/components/movimento/numero-que-rola"
import { useAskScreenContext } from "@/components/shell/ask-context"
import { CabecalhoDaPagina } from "@/components/shell/cabecalho-da-pagina"
import { LacunaDaFonte } from "@/components/shell/empresa-sem-fonte"
import { usePeriodoReal } from "@/components/shell/use-periodo-real"
import { Button, buttonVariants } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { TagDeVariacao } from "@/components/widgets/tom"
import { ExcluirDialog, RenomearDialog, type Alvo } from "@/features/dashboards/components/dialogos"
import { TaxonomiaDialog } from "@/features/dashboards/components/taxonomia-dialog"
import { recomendar } from "@/features/dashboards/recomendar"
import { diaDoInstante, fontesDaLinha, nomesDasFontes, precisaDe, textoDoDadoAte, textoDoErro } from "@/features/dashboards/textos"
import { temDado, useConexoes } from "@/features/integrations/conexoes-dados"
import { MAXIMO_DE_ANEXOS, TAMANHO_MAXIMO, TEXTO_DO_ERRO_DE_ANEXO, TIPOS_DE_IMAGEM } from "@/lib/conta/anexos"
import { editarDashboard, relatorioDoDashboard, TEMAS_DOS_MODELOS, useCentralDeDashboards, type DashboardSalvo, type NumeroDaLinha, type PredefinidoNaLista, type TemaDoModelo } from "@/lib/conta/dashboards"
import { empresaAberta, type EmpresaReal } from "@/lib/conta/empresa-aberta"
import { formatar } from "@/lib/conta/metricas"
import { useFavoritos } from "@/lib/favoritos"
import { cn } from "@/lib/utils"
import { TIPO } from "@/styles/tipo"

// 16 Dashboards (PD-070 · PD-091 · PD-145 · contrato 16): a central da empresa aberta. No topo, a conversa ("o que você
// quer saber?"): enquanto a pessoa escreve, os modelos prontos que respondem aparecem embaixo; enviar abre a conversa
// com a IA que monta o dashboard (16.2). Ao lado, os favoritos. Embaixo, a galeria dos modelos prontos por tema (com
// dois números do período, ou o conector que falta · PD-095) e os dashboards que alguém da empresa pediu à IA.
//
// Passada visual (PD-162 · PD-163): a caixa de conversa é o objeto mais alto da tela e fica fora de cartão (a conversa
// não mora em cartão); os modelos são cartões-link que sobem 2 px no hover e mostram a seta, com os dois números em
// Poppins rolando quando entram na tela; a galeria entra em cascata uma vez (trocar o tema não reanima).

const LINK = "rounded-sm font-medium text-link underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"

/** A caixa de conversa (AI Elements) carrega sob demanda: o resto da lista abre sem ela (CLAUDE.md › IA e conversa). */
const CaixaDeConversa = lazy(() => import("@/components/conversa/caixa-de-conversa").then((m) => ({ default: m.CaixaDeConversa })))
const RODAPE_DO_PEDIDO = "Enviar abre a conversa com a IA, que monta o dashboard com o dado da Meta Ads."

export function DashboardsScreen() {
  return empresaAberta ? <Central empresa={empresaAberta} /> : null
}

const maiuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

function Central({ empresa }: { empresa: EmpresaReal }) {
  const { periodo, comparar, rotuloComparacao } = usePeriodoReal()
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

  /** Enviar abre a conversa que monta o dashboard (16.2), já com o pedido e as imagens (o print de um dashboard · PD-209). */
  const enviar = (texto: string, arquivos: FileUIPart[] = []) => {
    const q = texto.trim()
    if (!q) return
    navigate("/dashboards/novo", { state: { pedido: q, ...(arquivos.length ? { arquivos } : {}) } })
  }

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-8">
      <CabecalhoDaPagina
        className="relative"
        titulo="Dashboards"
        // A comparação vai uma vez aqui: os cartões dos modelos levam só a tag da variação.
        resumo={[comparar === "nenhum" ? periodo.rotulo : `${periodo.rotulo} ${rotuloComparacao}`, dadoAte ? maiuscula(dadoAte) : null].filter(Boolean).join(" · ")}
        acoes={
          <>
            {temDado(conexao) && (
              <Button size="sm" variant="ghost" onClick={() => setTaxonomia(true)}>
                Taxonomia das campanhas
              </Button>
            )}
            <Link to="/dashboards/novo" ref={criarRef} className={cn(buttonVariants({ size: "sm", variant: "outline" }))}>
              Criar dashboard
            </Link>
            <StatusNote message={nota} />
          </>
        }
      />

      {/* Sem dado da Meta Ads, ou com a fonte em falha: a lacuna de sempre (PD-030), e a lista continua abaixo. */}
      {fontes && (!temDado(conexao) || conexao.estado !== "ativa") && <LacunaDaFonte empresa={empresa} conexao={conexao} />}

      <div className="-mt-2 grid grid-cols-1 gap-x-10 gap-y-8 lg:grid-cols-[minmax(0,1fr)_17rem]">
        {/* A conversa não mora em cartão (DESIGN.md › The Chat Is The Page Rule): a caixa é o objeto mais alto da tela. */}
        <section aria-labelledby="o-que-saber" className="flex min-w-0 flex-col gap-3">
          <h2 id="o-que-saber" className={TIPO.secao}>
            O que você quer saber?
          </h2>
          <div className="max-w-[45rem]">
            <Suspense fallback={<EsqueletoDaCaixa placeholder="Ex.: quanto custa cada resultado por campanha?" sugestoes={pedido ? [] : sugestoes} rodape={RODAPE_DO_PEDIDO} />}>
              <CaixaDeConversa
                id="pedido-de-dashboard"
                valor={pedido}
                onValor={setPedido}
                onEnviar={(m) => enviar(m.text, m.files)}
                placeholder="Ex.: quanto custa cada resultado por campanha?"
                rotulo="O que você quer saber?"
                sugestoes={pedido ? [] : sugestoes}
                onSugestao={(s) => setPedido(s)}
                sugestoesAbaixo
                rodape={RODAPE_DO_PEDIDO}
                anexos={{
                  aceita: TIPOS_DE_IMAGEM,
                  maximo: MAXIMO_DE_ANEXOS,
                  tamanho: TAMANHO_MAXIMO,
                  // Quem lê a imagem é o Criar dashboard (16.2), que diz se o modelo do espaço não lê.
                  leImagem: true,
                  onErro: (codigo, mensagem) => setNota(TEXTO_DO_ERRO_DE_ANEXO[codigo] ?? mensagem),
                  naPagina: true,
                }}
              />
            </Suspense>
          </div>
          {pedido.trim() && (
            <div className="flex max-w-[45rem] flex-col gap-2" aria-live="polite">
              <p className="text-xs text-muted-foreground">{recomendados.length ? "Prontos que respondem" : "Nenhum pronto responde a isso: envie e a IA monta um."}</p>
              {recomendados.length > 0 && (
                <ul aria-label="Prontos que respondem" className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {recomendados.map((m, i) => (
                    <li key={m.id} className="motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-1 motion-safe:duration-200" style={{ animationDelay: `${i * 40}ms`, animationFillMode: "backwards" }}>
                      <Link
                        to={`/dashboards/${m.id}`}
                        className="flex h-full flex-col gap-0.5 rounded-lg bg-card px-3 py-2 text-sm shadow-e1 outline-none transition-[box-shadow,translate] duration-(--dur-2) hover:-translate-y-0.5 hover:shadow-e2 focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <span className="font-medium">{m.titulo}</span>
                        <span className="line-clamp-2 text-xs text-ink-2">{m.estado === "precisa" ? precisaDe(m.falta) : m.descricao}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </section>

        <section aria-labelledby="favoritos" className="flex min-w-0 flex-col gap-3">
          <h2 id="favoritos" className={TIPO.secao}>
            Favoritos
          </h2>
          {favoritosNaTela.length === 0 ? (
            <p className="flex items-start gap-2 text-[13px]/[18px] text-muted-foreground">
              <Star aria-hidden className="mt-px size-3.5 shrink-0" />
              Marque a estrela de um dashboard para ele ficar aqui.
            </p>
          ) : (
            <ul aria-label="Dashboards favoritos" className="flex flex-col overflow-hidden rounded-xl bg-card shadow-e1">
              {favoritosNaTela.map((f) => (
                <li key={f.id} className="border-b border-border/70 last:border-b-0">
                  <Link to={`/dashboards/${f.id}`} className="group flex h-10 items-center justify-between gap-2 px-3 text-sm outline-none transition-colors hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset">
                    <span className="flex min-w-0 items-center gap-2">
                      <Star aria-hidden className="size-3.5 shrink-0 fill-current text-foreground" />
                      <span className="truncate">{f.titulo}</span>
                    </span>
                    <ArrowRight aria-hidden className="size-3.5 shrink-0 text-muted-foreground transition-transform duration-(--dur-2) group-hover:translate-x-0.5 group-hover:text-foreground" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {erro && !dados ? (
        <p role="alert" className="rounded-xl bg-card px-5 py-6 text-sm text-ink-2 shadow-e1">
          {textoDoErro(erro, "Não foi possível ler os dashboards agora.")}{" "}
          <button type="button" className={LINK} onClick={() => void recarregar()}>
            Tentar de novo
          </button>
        </p>
      ) : (
        <div className="flex flex-col gap-8">
          <section aria-labelledby="modelos-prontos" className="flex min-w-0 flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 id="modelos-prontos" className={TIPO.secao}>
                Modelos prontos{modelos.length ? <span className="font-normal text-muted-foreground tabular-nums"> · {modelos.length}</span> : null}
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
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-busy aria-label="Carregando os modelos">
                {[0, 1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="flex h-44 flex-col gap-2.5 rounded-xl bg-card p-4 shadow-e1">
                    <Skeleton className="h-4 w-36" />
                    <Skeleton className="h-3 w-full" />
                    <Skeleton className="h-3 w-2/3" />
                    <div className="mt-auto flex gap-6">
                      <Skeleton className="h-6 w-20" />
                      <Skeleton className="h-6 w-16" />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <Cascata>
                <ul aria-label="Modelos prontos" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {naGaleria.map((d, i) => (
                    <CartaoDoModelo key={d.id} i={i} d={d} moeda={moeda} favorito={favoritos.eFavorito(d.id)} onFavorito={() => favoritos.alternar(d.id)} />
                  ))}
                </ul>
              </Cascata>
            )}
          </section>

          <section aria-labelledby="seus-dashboards" className="flex min-w-0 flex-col gap-4">
            <h2 id="seus-dashboards" className={TIPO.secao}>
              {dados?.salvos.length ? (
                <>
                  Seus dashboards<span className="font-normal text-muted-foreground tabular-nums"> · {dados.salvos.length}</span>
                </>
              ) : (
                "Seus dashboards"
              )}
            </h2>
            {!dados ? (
              <Skeleton className="h-16 w-full rounded-xl" />
            ) : dados.salvos.length === 0 ? (
              <EstadoVazio
                nivel={3}
                titulo="Nenhum pedido à IA ainda"
                className="bg-card shadow-e1"
                acao={
                  <Link to="/dashboards/novo" className={cn(buttonVariants({ size: "sm", variant: "outline" }))}>
                    Criar dashboard
                  </Link>
                }
              >
                Diga o que quer saber na conversa acima e a IA monta com o dado da Meta Ads.
              </EstadoVazio>
            ) : (
              <ul aria-label="Seus dashboards" className="flex flex-col overflow-hidden rounded-xl bg-card shadow-e1">
                {dados.salvos.map((d) => (
                  <LinhaDoSalvo
                    key={d.id}
                    d={d}
                    favorito={favoritos.eFavorito(d.id)}
                    onFavorito={() => favoritos.alternar(d.id)}
                    onMudar={() => navigate(editarDashboard(d.id))}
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

/** Investimento e volume de entrega não são bons nem ruins por subir: a variação fica sem cor (como nas peças). */
const NEUTRAS = new Set(["investimento", "impressoes", "alcance", "cliques", "cliques_no_link"])
const melhorDoNumero = (n: NumeroDaLinha): Melhor => (NEUTRAS.has(n.metrica) ? "neutro" : n.maiorMelhor ? "maior" : "menor")

/** A estrela de favorito: botão próprio, por cima do link do cartão (como nos agentes). */
function Estrela({ titulo, favorito, onFavorito, className }: { titulo: string; favorito: boolean; onFavorito: () => void; className?: string }) {
  return (
    <Button variant="ghost" size="icon-xs" onClick={onFavorito} aria-pressed={favorito} aria-label={favorito ? `Tirar ${titulo} dos favoritos` : `Favoritar ${titulo}`} className={cn("z-10 text-muted-foreground", className)}>
      <Star className={cn("transition-[color,fill] duration-(--dur-2)", favorito && "fill-current text-foreground")} />
    </Button>
  )
}

/**
 * O cartão do modelo pronto (cartão-link · direção visual › 3.3): o link cobre o cartão; nome, o que mostra, os dois
 * números do período em Poppins (rolando quando entram na tela) ou o conector que falta, e embaixo para quem e as
 * fontes. Hover: sobe 2 px com a sombra do nível 2 e mostra a seta.
 */
function CartaoDoModelo({ i, d, moeda, favorito, onFavorito }: { i: number; d: PredefinidoNaLista; moeda: string; favorito: boolean; onFavorito: () => void }) {
  return (
    <LinhaEmCascata
      i={i}
      className="group relative flex min-h-44 flex-col gap-1 rounded-xl bg-card p-4 shadow-e1 transition-[box-shadow,translate] duration-(--dur-2) ease-out hover:-translate-y-0.5 hover:shadow-e2 has-focus-visible:ring-2 has-focus-visible:ring-ring motion-reduce:hover:translate-y-0"
    >
      <Link to={`/dashboards/${d.id}`} className="pr-8 text-sm/5 font-semibold outline-none after:absolute after:inset-0 after:rounded-xl">
        {d.titulo}
      </Link>
      <p className="line-clamp-2 text-[13px]/[18px] text-ink-2">{d.descricao}</p>
      <div className="mt-auto pt-3">
        {d.estado === "precisa" ? (
          <span className="flex items-center gap-1.5 text-[13px]/[18px] text-foreground">
            <Plug aria-hidden className="size-3.5 shrink-0 text-muted-foreground" />
            <span>{precisaDe(d.falta)}</span>
          </span>
        ) : d.estado === "sincronizando" ? (
          <span className="text-[13px]/[18px] text-muted-foreground">Importando o histórico</span>
        ) : (
          <span className="grid grid-cols-2 gap-x-4">
            {d.numeros.map((n) => {
              const v = variacao(n.atual, n.anterior, melhorDoNumero(n))
              return (
                <span key={n.metrica} className="flex min-w-0 flex-col gap-1">
                  <NumeroQueRola valor={formatar(n.unidade, n.atual, moeda)} className={TIPO.kpiCompacto} />
                  {/* O rótulo e a variação do período numa linha (affectUI, faixa de KPIs): a cor pelo "melhor" da métrica. */}
                  <span className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-muted-foreground">
                    <span className="truncate">{n.rotulo}</span>
                    {v && <TagDeVariacao texto={v.texto} tom={v.tom} />}
                  </span>
                </span>
              )
            })}
          </span>
        )}
      </div>
      {/* Sem a hairline (typeui, menos bordas): o espaço separa; para quem e as fontes cabem em duas linhas, sem cortar. */}
      <p className="mt-4 flex items-end justify-between gap-2 text-xs text-muted-foreground">
        <span className="line-clamp-2 min-w-0">
          {d.paraQuem} · <span className="whitespace-nowrap">{nomesDasFontes(fontesDaLinha(d))}</span>
        </span>
        <ArrowUpRight aria-hidden className="size-3.5 shrink-0 opacity-0 transition-[opacity,translate] duration-(--dur-2) group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-foreground group-hover:opacity-100" />
      </p>
      <Estrela titulo={d.titulo} favorito={favorito} onFavorito={onFavorito} className="absolute top-3 right-3" />
    </LinhaEmCascata>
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
    <li className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 border-b border-border/70 px-4 py-3 transition-colors last:border-b-0 hover:bg-muted/60">
      <Link to={`/dashboards/${d.id}`} className="flex min-w-0 flex-col gap-0.5 rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <span className="text-sm/5 font-semibold">{d.titulo}</span>
        {(d.pedido || d.descricao) && <span className="truncate text-[13px]/[18px] text-ink-2">{d.pedido ? `“${d.pedido}”` : d.descricao}</span>}
        <span className="text-xs text-muted-foreground tabular-nums">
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
            <DropdownMenuItem onClick={onMudar}>Editar</DropdownMenuItem>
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
