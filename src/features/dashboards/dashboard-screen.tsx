import { ChevronRight, MoreHorizontal, Plug, Star } from "lucide-react"
import { lazy, Suspense, useEffect, useMemo, useState } from "react"
import { Link, useNavigate, useParams, useSearchParams } from "react-router"

import { COLUNA_DA_CONVERSA } from "@/components/conversa/coluna"
import { StatusNote } from "@/components/domain/status-note"
import { SinalDeTrabalho } from "@/components/movimento/sinal-de-trabalho"
import { useAskContext, useAskScreenContext } from "@/components/shell/ask-context"
import { FaixaDaFonte, LacunaDaFonte } from "@/components/shell/empresa-sem-fonte"
import { usePeriodoReal } from "@/components/shell/use-periodo-real"
import { Button, buttonVariants } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { CompartilharDialog } from "@/features/dashboards/components/compartilhar-dialog"
import { ExcluirDialog, RenomearDialog, type Alvo } from "@/features/dashboards/components/dialogos"
import { EsqueletoDeDashboard, GradeDePecas } from "@/features/dashboards/components/pecas"
import { FraseDoTopo } from "@/features/dashboards/components/topo"
import { useFaixaPresa } from "@/features/dashboards/components/use-faixa-presa"
import { fontesDaLinha, nomesDasFontes, precisaDe, resumoDasPecas, resumoDoTopo, textoDoDadoAte, textoDoErro } from "@/features/dashboards/textos"
import { useConexoes, type Conexao } from "@/features/integrations/conexoes-dados"
import { fonteDaPeca, periodoDoLinkDe, relatorioDoDashboard, TIPOS_DE_CAMPANHA, useDadosDoDashboard, useDashboard, type DadosDoDashboard, type DashboardDaEmpresa, type Peca, type TipoDeCampanha } from "@/lib/conta/dashboards"
import { faixa, hojeEmBrasilia, somarDias } from "@/lib/conta/periodo"
import { empresaAberta, type EmpresaReal } from "@/lib/conta/empresa-aberta"
import { useFavoritos } from "@/lib/favoritos"
import { cn } from "@/lib/utils"
import { TIPO } from "@/styles/tipo"

// 16.1 Dashboard (PD-070 · PD-091 · contrato 16.1): um predefinido ou um personalizado da empresa, com as peças
// calculadas no servidor para o período e a comparação do topo. Compartilhar cria o link público (16.3); Enviar como
// relatório abre o Novo relatório com o dashboard de origem (PD-092); Pedir mudança volta à conversa com a IA (16.2), e
// num predefinido sai um personalizado novo. Renomear e Excluir, só no personalizado. O predefinido que depende de um
// conector que a empresa não tem diz qual e o que vai mostrar (PD-095).
//
// Passada visual (PD-162 · PD-163 · direção visual › 3.8): embaixo do h1, a frase de dado com os números que rolam; a
// visão (tipo de campanha e janela) numa faixa que gruda ao rolar; a grade entra por opacidade quando o dado chega e,
// ao trocar o período ou a visão, ficam na tela até o dado novo chegar (o número rola do valor que estava). No pé,
// "Pergunte sobre este dashboard": a pergunta vai ao Perguntar à IA com o contexto das peças (PD-170).

/** A caixa de conversa (AI Elements) carrega sob demanda: o dashboard abre sem ela (CLAUDE.md › IA e conversa). */
const CaixaDeConversa = lazy(() => import("@/components/conversa/caixa-de-conversa").then((m) => ({ default: m.CaixaDeConversa })))

export function DashboardScreen() {
  return empresaAberta ? <Dashboard empresa={empresaAberta} /> : null
}

function Caminho({ titulo }: { titulo: string }) {
  return (
    <nav aria-label="Caminho" className="flex min-w-0 items-center gap-1 text-xs text-muted-foreground">
      <Link to="/dashboards" className="rounded-sm hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
        Dashboards
      </Link>
      <ChevronRight aria-hidden className="size-3 shrink-0" />
      <span aria-current="page" className="truncate text-foreground">
        {titulo}
      </span>
    </nav>
  )
}

/** Falha de leitura no lugar do conteúdo: o que não abriu e "Tentar de novo", sem toast. */
function Falha({ texto, tentar }: { texto: string; tentar: () => void }) {
  return (
    <p role="alert" className="rounded-xl bg-card px-5 py-6 text-sm text-ink-2 shadow-e1">
      {texto}{" "}
      <button type="button" className="rounded-sm font-medium text-link underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none" onClick={tentar}>
        Tentar de novo
      </button>
    </p>
  )
}

/** O dashboard que ainda não abriu: a geometria do cabeçalho, da faixa e de um dashboard típico. */
function Abrindo() {
  return (
    <div className="flex flex-col gap-6" aria-busy aria-label="Abrindo o dashboard">
      <div className="flex flex-col gap-2.5">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-4 w-full max-w-md" />
        <Skeleton className="h-3 w-72" />
      </div>
      <Skeleton className="h-8 w-80" />
      <EsqueletoDeDashboard />
    </div>
  )
}

function Dashboard({ empresa }: { empresa: EmpresaReal }) {
  const { dashboardId = "" } = useParams()
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const { periodo, comparar, rotuloComparacao } = usePeriodoReal()
  const { dados: aberto, erro, carregando, recarregar } = useDashboard(empresa.id, dashboardId)
  const { dados: fontes, erro: erroDasFontes, recarregar: lerFontes } = useConexoes(empresa.id)
  const conexao = fontes?.conexoes.find((c) => c.fonte === "meta_ads")
  const d = aberto?.dashboard
  const links = aberto?.links ?? []
  const pronto = d?.estado === "pronto" && d.pecas.length > 0
  // A visão desta tela (requisitos do William, página 6 · PD-151): só um tipo de campanha (a tag da taxonomia ou o
  // objetivo) e a janela curta dos últimos 3 ou 7 dias, sem mexer no período do topo nem no dashboard salvo.
  const [tipo, setTipo] = useState<TipoDeCampanha | "todos">("todos")
  const [janela, setJanela] = useState<"topo" | "3d" | "7d">("topo")
  const ontem = somarDias(hojeEmBrasilia(), -1)
  const janelaDe = janela === "topo" ? periodo.de : somarDias(ontem, janela === "3d" ? -2 : -6)
  const janelaAte = janela === "topo" ? periodo.ate : ontem
  const temMidia = !!d?.pecas.some((p) => fonteDaPeca(p) === "Meta Ads")
  const pecasDaVisao = useMemo(
    () => (d && tipo !== "todos" ? d.pecas.map((p): Peca => (fonteDaPeca(p) === "Meta Ads" ? { ...p, filtro: { ...p.filtro, tipo } } : p)) : (d?.pecas ?? [])),
    [d, tipo],
  )
  const dados = useDadosDoDashboard(empresa.id, pronto ? pecasDaVisao : null, janelaDe, janelaAte, comparar)
  // Trocar o período ou a visão não esvazia a tela: as peças ficam com o dado que estava até o novo chegar (o número
  // rola de um para o outro). Só vale para as mesmas peças do mesmo dashboard.
  const chaveDasPecas = `${d?.id ?? ""}|${pecasDaVisao.map((p) => p.id).join(",")}`
  const [ultimo, setUltimo] = useState<{ chave: string; dados: DadosDoDashboard } | null>(null)
  if (dados.dados && ultimo?.dados !== dados.dados) setUltimo({ chave: chaveDasPecas, dados: dados.dados })
  const naTela = dados.dados ?? (dados.carregando && ultimo?.chave === chaveDasPecas ? ultimo.dados : null)
  const atualizando = dados.carregando && !!naTela
  const moeda = naTela?.moeda ?? aberto?.fonte.meta?.moeda ?? "BRL"
  const [renomear, setRenomear] = useState<Alvo | null>(null)
  const [excluir, setExcluir] = useState<Alvo | null>(null)
  const [nota, setNota] = useState<string | null>(null)
  const favoritos = useFavoritos("dashboards")
  const { marcador, presa } = useFaixaPresa()
  const compartilhar = params.get("compartilhar") === "1" && pronto
  const abrirCompartilhar = (o: boolean) =>
    setParams(
      (p) => {
        if (o) p.set("compartilhar", "1")
        else p.delete("compartilhar")
        return p
      },
      { replace: true },
    )

  useAskScreenContext(
    d ? `Dashboard ${d.titulo}` : "Dashboards",
    d ? [`Período: ${periodo.rotulo}`, ...(pronto ? resumoDasPecas(d.pecas, naTela?.pecas ?? null, moeda) : d.falta.length ? [precisaDe(d.falta)] : [])] : undefined,
  )

  useEffect(() => {
    if (!nota) return
    const t = setTimeout(() => setNota(null), 4000)
    return () => clearTimeout(t)
  }, [nota])

  if (erro === "nao_encontrado" || erro === "sem_permissao")
    return (
      <div className="mx-auto flex w-full max-w-7xl flex-col items-start gap-3">
        <Caminho titulo="Dashboard" />
        <h1 className={TIPO.titulo}>Dashboard não encontrado</h1>
        <p className="text-sm text-muted-foreground">Ele não existe na {empresa.nome} ou foi excluído.</p>
        <Link to="/dashboards" className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>
          Ver Dashboards
        </Link>
      </div>
    )

  if (!d)
    return (
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-3" aria-busy={carregando || undefined}>
        <Caminho titulo="Dashboard" />
        {erro ? <Falha texto={textoDoErro(erro, "Não foi possível abrir o dashboard agora.")} tentar={() => void recarregar()} /> : <Abrindo />}
      </div>
    )

  const personalizado = d.tipo === "personalizado"
  const favorito = favoritos.eFavorito(d.id)
  const dadoAte = textoDoDadoAte(naTela?.dadoAte ?? aberto?.dadoAte ?? null)
  const alvo: Alvo = { id: d.id, titulo: d.titulo, links: links.length }
  const paraQuem = personalizado ? (d.pedido ? `Pedido: “${d.pedido}”` : d.descricao) : d.paraQuem
  const fontesDoDashboard = [nomesDasFontes(fontesDaLinha(d)), pronto ? dadoAte : null].filter(Boolean).join(", ")
  const resumo = pronto ? resumoDoTopo(pecasDaVisao, naTela?.pecas ?? null, moeda) : null
  const comparacao = comparar === "nenhum" ? null : rotuloComparacao
  const recorte = [tipo !== "todos" ? `Só ${TIPOS_DE_CAMPANHA.find((t) => t.id === tipo)?.rotulo.toLowerCase()}` : null, janela !== "topo" ? faixa(janelaDe, janelaAte) : null].filter(Boolean).join(", ")

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
      <header className="relative flex flex-col gap-3">
        <Caminho titulo={d.titulo} />
        <div className="flex flex-wrap items-start justify-between gap-x-8 gap-y-3">
          <div className="flex min-w-0 max-w-3xl flex-col gap-1.5">
            <div className="flex min-w-0 items-center gap-1">
              <h1 className={cn(TIPO.titulo, "min-w-0 text-balance")}>{d.titulo}</h1>
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => favoritos.alternar(d.id)}
                aria-pressed={favorito}
                aria-label={favorito ? `Tirar ${d.titulo} dos favoritos` : `Favoritar ${d.titulo}`}
                className="shrink-0 text-muted-foreground"
              >
                <Star className={cn("transition-[color,fill] duration-(--dur-2)", favorito && "fill-current text-foreground")} />
              </Button>
            </div>
            {/* A frase de dado (direção visual › 3.8); sem peça de números, o "para quem" ocupa o lugar dela. */}
            {resumo ? <FraseDoTopo resumo={resumo} comparacao={comparacao} /> : pronto && !naTela ? <Skeleton className="h-4 w-full max-w-md" /> : paraQuem ? <p className="text-sm/6 text-ink-2">{paraQuem}</p> : null}
            <p className="text-xs text-muted-foreground">{resumo && paraQuem ? `${paraQuem} · ${fontesDoDashboard}` : fontesDoDashboard}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {pronto && (
              <Link to={`/dashboards/novo?de=${encodeURIComponent(d.id)}`} className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}>
                Pedir mudança
              </Link>
            )}
            {pronto && (
              <Link to={relatorioDoDashboard(d.id)} className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>
                Enviar como relatório
              </Link>
            )}
            {pronto && (
              <Button size="sm" onClick={() => abrirCompartilhar(true)}>
                {links.length ? `Compartilhado · ${links.length}` : "Compartilhar"}
              </Button>
            )}
            {personalizado && (
              <DropdownMenu>
                <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" aria-label={`Mais ações para ${d.titulo}`} />}>
                  <MoreHorizontal />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => setRenomear(alvo)}>Renomear</DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem variant="destructive" onClick={() => setExcluir(alvo)}>
                    Excluir
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>
        </div>
        <StatusNote message={nota} />
      </header>

      <Corpo empresa={empresa} d={d} conexao={conexao} fontes={fontes ? "lidas" : erroDasFontes ? "erro" : "lendo"} lerFontes={() => void lerFontes()} />

      {pronto && conexao && <FaixaDaFonte empresa={empresa} conexao={conexao} />}

      {pronto && temMidia && (
        <>
          <div ref={marcador} aria-hidden className="-mb-6 h-px" />
          {/* A visão da tela: gruda no topo ao rolar, com o nome do dashboard e a hairline (direção visual › 3.8). */}
          <div
            role="group"
            aria-label="Visão do dashboard"
            className={cn(
              "sticky top-0 z-20 -mx-(--margem-pagina) -my-2 flex min-h-12 flex-wrap items-center gap-2 bg-canvas px-(--margem-pagina) py-2 text-sm transition-shadow duration-(--dur-2)",
              presa && "shadow-[0_1px_0_var(--border)]",
            )}
          >
            {presa && (
              <span aria-hidden className="mr-1 max-w-56 truncate font-semibold motion-safe:animate-in motion-safe:fade-in motion-safe:duration-150">
                {d.titulo}
              </span>
            )}
            <Select value={tipo} onValueChange={(v) => setTipo((v ?? "todos") as TipoDeCampanha | "todos")}>
              <SelectTrigger size="sm" aria-label="Tipo de campanha" className="min-w-48 bg-card">
                <SelectValue>{(v: string) => (v === "todos" ? "Todos os tipos de campanha" : (TIPOS_DE_CAMPANHA.find((t) => t.id === v)?.rotulo ?? v))}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos os tipos de campanha</SelectItem>
                {TIPOS_DE_CAMPANHA.map((t) => (
                  <SelectItem key={t.id} value={t.id}>
                    {t.rotulo}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={janela} onValueChange={(v) => setJanela((v ?? "topo") as "topo" | "3d" | "7d")}>
              <SelectTrigger size="sm" aria-label="Janela" className="min-w-44 bg-card">
                <SelectValue>{(v: string) => (v === "3d" ? "Últimos 3 dias" : v === "7d" ? "Últimos 7 dias" : periodo.rotulo)}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="topo">{periodo.rotulo}</SelectItem>
                <SelectItem value="3d">Últimos 3 dias</SelectItem>
                <SelectItem value="7d">Últimos 7 dias</SelectItem>
              </SelectContent>
            </Select>
            {recorte && <span className="text-xs text-ink-2">{recorte}</span>}
            {atualizando && <SinalDeTrabalho fase="Atualizando os números…" className="ml-auto" />}
          </div>
        </>
      )}

      {pronto &&
        (dados.erro ? (
          <Falha texto={textoDoErro(dados.erro, "Não foi possível ler os números agora.")} tentar={dados.recarregar} />
        ) : (
          <div aria-busy={dados.carregando || undefined}>
            <GradeDePecas pecas={pecasDaVisao} dados={naTela?.pecas ?? null} moeda={moeda} comparacao={comparacao} carregando={dados.carregando} ate={naTela?.dadoAte?.dia ?? null} />
          </div>
        ))}

      {pronto && naTela && <PergunteSobreODashboard titulo={d.titulo} />}

      {pronto && (
        <CompartilharDialog
          key={d.id}
          empresa={empresa.id}
          dashboard={d.id}
          titulo={d.titulo}
          links={links}
          periodoInicial={periodoDoLinkDe(periodo.id)}
          open={compartilhar}
          onOpenChange={abrirCompartilhar}
          onMudou={() => void recarregar()}
        />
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
      <ExcluirDialog empresa={empresa.id} alvo={excluir} onClose={() => setExcluir(null)} onDone={() => navigate("/dashboards", { replace: true })} />
    </div>
  )
}

/**
 * A conversa no pé do dashboard (PD-170 · Perplexity Finance): a pergunta vai ao Perguntar à IA numa conversa nova, com
 * o contexto da tela (o período e o resumo de cada peça), e a resposta chega com os widgets no painel.
 */
function PergunteSobreODashboard({ titulo }: { titulo: string }) {
  const { perguntar } = useAskContext()
  const [texto, setTexto] = useState("")
  const enviar = (q: string) => {
    if (!q.trim()) return
    perguntar(q.trim())
    setTexto("")
  }
  return (
    <section aria-labelledby="pergunte-sobre-o-dashboard" className={cn(COLUNA_DA_CONVERSA, "flex flex-col gap-3 pt-6")}>
      <h2 id="pergunte-sobre-o-dashboard" className={TIPO.secao}>
        Pergunte sobre este dashboard
      </h2>
      <Suspense fallback={<Skeleton className="h-14 w-full rounded-xl" />}>
        <CaixaDeConversa
          id="pergunta-do-dashboard"
          valor={texto}
          onValor={setTexto}
          onEnviar={(m) => enviar(m.text)}
          placeholder={`Pergunte sobre os números de ${titulo}`}
          rotulo="Pergunte sobre este dashboard"
          anexos={false}
          sugestoes={texto ? [] : ["O que mais mudou no período?", "Qual campanha puxou o resultado?", "Onde dá para gastar menos?"]}
          onSugestao={enviar}
          sugestoesAbaixo
        />
      </Suspense>
    </section>
  )
}

const AVISO = "flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-brand-slate/60 bg-card/60 px-4 py-3 text-sm"

/**
 * Sem número: a Meta Ads importando ou ausente (a lacuna de sempre), um conector que ainda não existe (PD-095) ou um
 * personalizado que ficou sem peça que a empresa leia (só receita e ROAS, e a empresa passou a captar leads).
 */
function Corpo({ empresa, d, conexao, fontes, lerFontes }: { empresa: EmpresaReal; d: DashboardDaEmpresa; conexao: Conexao | undefined; fontes: "lidas" | "lendo" | "erro"; lerFontes: () => void }) {
  if (d.estado === "pronto" && d.pecas.length) return null
  if (d.estado === "sincronizando" || d.falta.some((f) => f.id === "meta_ads")) {
    if (fontes === "lidas") return <LacunaDaFonte empresa={empresa} conexao={conexao} />
    if (fontes === "lendo") return <Skeleton className="h-12 w-full" />
    return <Falha texto="Não foi possível ler o estado da Meta Ads agora." tentar={lerFontes} />
  }
  const falta = d.falta.filter((f) => f.id !== "meta_ads")
  if (!falta.length)
    return (
      <div role="status" className={AVISO}>
        <span className="text-ink-2">Nenhuma peça deste dashboard vale para a {empresa.nome} agora. Peça à IA para montar de novo.</span>
        <Link to={`/dashboards/novo?de=${encodeURIComponent(d.id)}`} className={cn(buttonVariants({ variant: "outline", size: "xs" }))}>
          Pedir mudança
        </Link>
      </div>
    )
  return (
    <div role="status" className={AVISO}>
      <span className="flex min-w-0 items-start gap-2">
        <Plug aria-hidden className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
        <span className="flex flex-col gap-0.5">
          <span className="font-medium">{precisaDe(falta)}.{falta.some((f) => f.id === "google_ads") ? " O conector chega em breve." : " Conecte em Integrações."}</span>
          {d.tipo === "predefinido" && d.mostra && <span className="text-ink-2">Quando conectar: {d.mostra}</span>}
        </span>
      </span>
      <Link to={falta[0].caminho} className={cn(buttonVariants({ variant: "outline", size: "xs" }))}>
        Ver em Integrações
      </Link>
    </div>
  )
}
