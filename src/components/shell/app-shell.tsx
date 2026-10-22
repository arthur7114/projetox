import { useEffect, useState, type CSSProperties } from "react"
import { Navigate, Outlet, useLocation, useSearchParams } from "react-router"

import { useConta } from "@/app/use-conta"

import { AppHeader } from "@/components/shell/app-header"
import { AppSidebar } from "@/components/shell/app-sidebar"
import { AskContextProvider, useAskContext } from "@/components/shell/ask-context"
import { AskPanelDaEmpresaReal } from "@/components/shell/ask-panel-empresa-real"
import { AskPanelSemEmpresa } from "@/components/shell/ask-panel-sem-dado"
import { BolinhaDaIa } from "@/components/shell/bolinha-da-ia"
import { CommandMenu } from "@/components/shell/command-menu"
import { FalhaDeLeitura } from "@/components/domain/falha-de-leitura"
import { TrocaDeRota } from "@/components/movimento/troca-de-rota"
import { Button } from "@/components/ui/button"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { VideoDoCriativo } from "@/components/widgets/video-do-criativo"
import { videoDoCriativo } from "@/lib/conta/criativos"
import { empresaAberta } from "@/lib/conta/empresa-aberta"
import { cn } from "@/lib/utils"

/** Deploy sem as variáveis do banco: não há login nem dado; diz o que falta em vez de abrir um app vazio. */
function ConfiguracaoPendente() {
  return (
    <main className="mx-auto flex min-h-svh max-w-lg flex-col justify-center gap-3 p-6">
      <h1 className="font-display text-2xl">Configuração pendente</h1>
      <p className="text-sm text-muted-foreground">
        Este endereço da The Growth ainda não tem o banco ligado. Quem cuida do deploy precisa definir SUPABASE_URL e SUPABASE_PUBLISHABLE_KEY e publicar de novo.
      </p>
    </main>
  )
}

/**
 * Com sessão, a conta (`/api/eu`) não carregou e não há conta guardada neste navegador: no lugar de uma shell vazia, a
 * falha com "Tentar de novo" e a saída para entrar com outra conta.
 */
function ContaQueNaoCarregou({ erro, tentar, sair }: { erro: string; tentar: () => unknown; sair: () => unknown }) {
  return (
    <main className="mx-auto flex min-h-svh w-full max-w-lg flex-col justify-center gap-4 p-6">
      <h1 className="font-display text-2xl">Não foi possível abrir sua conta</h1>
      <FalhaDeLeitura oque="sua conta" erro={erro} tentar={tentar} />
      <Button variant="ghost" size="sm" className="self-start" onClick={() => void sair()}>
        Sair
      </Button>
    </main>
  )
}

/** Aviso de uma vez, vindo de uma tela de conta (20.2: "Senha alterada."). Some sozinho e sai da URL. */
function AvisoDaConta() {
  const [params, setParams] = useSearchParams()
  const [texto] = useState(() => (params.get("aviso") === "senha-alterada" ? "Senha alterada." : null))
  useEffect(() => {
    if (!params.has("aviso")) return
    const semAviso = new URLSearchParams(params)
    semAviso.delete("aviso")
    setParams(semAviso, { replace: true })
  }, [params, setParams])
  const [visivel, setVisivel] = useState(Boolean(texto))
  useEffect(() => {
    if (!texto) return
    const t = window.setTimeout(() => setVisivel(false), 5000)
    return () => window.clearTimeout(t)
  }, [texto])
  return (
    <p role="status" aria-live="polite" className={cn("text-sm", visivel ? "mb-4" : "sr-only")}>
      {visivel ? texto : ""}
    </p>
  )
}

/** O vídeo do criativo que toca no cartão (PD-160): pela API, com a sessão, da empresa aberta. */
const buscarVideo = (anuncio: string) => (empresaAberta ? videoDoCriativo(empresaAberta.id, anuncio) : Promise.resolve(null))

/** A bolinha do Perguntar à IA (PD-208): some com o painel aberto e na tela que tem a própria conversa (o Início · PD-135). */
function BolinhaDaShell() {
  const { open, setOpen, conversaNaTela } = useAskContext()
  if (open || conversaNaTela) return null
  return <BolinhaDaIa atalho="/" onClick={() => setOpen(true)} />
}

function Frame() {
  return (
    <VideoDoCriativo.Provider value={buscarVideo}>
    {/* Barra lateral de 248px (direção visual › 3.7); recolhida, 48px. */}
    <SidebarProvider style={{ "--sidebar-width": "15.5rem" } as CSSProperties}>
      {/* Primeiro focável da página (PD-025): antes dele o teclado passava por 15 paradas de
          sidebar e header até chegar ao conteúdo. */}
      <a
        href="#conteudo"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-card focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:shadow-md focus:ring-2 focus:ring-ring focus:outline-none"
      >
        Pular para o conteúdo
      </a>
      <AppSidebar />
      {/* O painel da IA flutua por cima da tela (PD-208): o conteúdo não encolhe quando ele abre. */}
      <div className="flex min-h-svh min-w-0 flex-1 flex-col">
        {/* O header fica fora do <main> para ser o landmark banner; SidebarInset é o único <main>. */}
        <AppHeader />
        {/* Margem da página (PD-162): 24px, 32 a partir de `xl`, em `--margem-pagina`, que as telas de conversa usam para
            sangrar até a borda. */}
        <SidebarInset id="conteudo" tabIndex={-1} className="min-w-0 bg-canvas px-(--margem-pagina) pt-(--margem-pagina) pb-8 outline-none">
          {/* A tela nova entra em 180 ms (PD-163); barra lateral e cabeçalho ficam parados. */}
          <TrocaDeRota>
            <AvisoDaConta />
            {/* Cada tela cuida da própria lacuna de fonte (PD-087 · PD-095): a shell não troca tela por aviso. */}
            <Outlet />
          </TrocaDeRota>
        </SidebarInset>
      </div>
      {empresaAberta ? <AskPanelDaEmpresaReal empresa={empresaAberta} /> : <AskPanelSemEmpresa />}
      <BolinhaDaShell />
      <CommandMenu />
    </SidebarProvider>
    </VideoDoCriativo.Provider>
  )
}

/**
 * A shell só abre com sessão (PD-079 · PD-087): sem ela, /entrar com o caminho de volta. Com sessão e sem nenhuma
 * empresa, a Configuração inicial (/onboarding é a única tela da shell que abre sem empresa).
 */
export function AppShell() {
  const conta = useConta()
  const { pathname, search } = useLocation()
  if (conta.modo === "sem_configuracao") return <ConfiguracaoPendente />
  if (conta.modo === "carregando") return <AppCarregando />
  if (conta.modo === "fora") return <Navigate to={`/entrar?voltar=${encodeURIComponent(pathname + search)}`} replace />
  // Sem a conta lida nem guardada não há empresa para abrir: espera a primeira /api/eu, e se ela falhar, diz.
  if (!conta.eu && !empresaAberta) {
    if (conta.falhou) return <ContaQueNaoCarregou erro={conta.falhou} tentar={conta.recarregar} sair={conta.sair} />
    return <AppCarregando />
  }
  const semEmpresa = conta.eu !== null && conta.eu.espacos.every((e) => e.empresas.length === 0)
  if (semEmpresa && !pathname.startsWith("/onboarding")) return <Navigate to="/onboarding" replace />
  return (
    <AskContextProvider>
      <PrecarregarTelas />
      <Frame />
    </AskContextProvider>
  )
}

/**
 * Enquanto a sessão e a conta chegam: a moldura da shell (a barra no oceano e a área de conteúdo), em vez da tela em
 * branco. Na largura do celular, só a área de conteúdo.
 */
function AppCarregando() {
  return (
    <div className="flex min-h-svh bg-background" aria-busy="true" aria-label="Abrindo a The Growth">
      <div className="hidden w-(--sidebar-width,16rem) shrink-0 bg-brand-ocean md:block" />
      <div className="flex flex-1 flex-col">
        <div className="h-14 border-b border-border/70 bg-card" />
      </div>
    </div>
  )
}

/**
 * As telas do menu carregam sob demanda (router.tsx). Com o app aberto e o navegador ocioso, os pedaços delas já vêm
 * para o cache, uma vez: trocar de tela não espera a rede. Conexão econômica ("economizar dados") fica de fora.
 */
function PrecarregarTelas() {
  useEffect(() => {
    const conexao = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
    if (conexao?.saveData) return
    const telas = [
      () => import("@/features/home/home-screen"),
      () => import("@/features/dashboards/dashboards-screen"),
      () => import("@/features/performance/performance-screen"),
      () => import("@/features/performance/campaign-detail-screen"),
      () => import("@/features/goals/goals-screen"),
      () => import("@/features/reports/reports-screen"),
      () => import("@/features/agents/marketing-os"),
      () => import("@/features/competitors/competitors-screen"),
      () => import("@/features/geo/geo-screen"),
      () => import("@/features/integrations/integrations-screen"),
      () => import("@/features/settings/settings-screen"),
    ]
    const ocioso = window.requestIdleCallback ?? ((f: () => void) => window.setTimeout(f, 1200))
    const cancelar = window.cancelIdleCallback ?? window.clearTimeout
    let vez = 0
    let id = 0
    const proxima = () => {
      const carregar = telas[vez++]
      if (!carregar) return
      void carregar()
        .catch(() => {})
        .finally(() => {
          id = ocioso(proxima)
        })
    }
    id = ocioso(proxima)
    return () => cancelar(id)
  }, [])
  return null
}
