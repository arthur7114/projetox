import { ChevronRight } from "lucide-react"
import type { ReactNode } from "react"
import { Link, useParams, useSearchParams } from "react-router"

import { useAskScreenContext } from "@/components/shell/ask-context"
import { LacunaDaFonte } from "@/components/shell/empresa-sem-fonte"
import { buttonVariants } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { EditorDeDashboard } from "@/features/dashboards/editor"
import { textoDoErro } from "@/features/dashboards/textos"
import { temDado, useConexoes } from "@/features/integrations/conexoes-dados"
import { useDashboard } from "@/lib/conta/dashboards"
import { empresaAberta, type EmpresaReal } from "@/lib/conta/empresa-aberta"
import { useIa, type EstadoDaIa } from "@/lib/conta/ia"
import { cn } from "@/lib/utils"

// 16.2 Criar e editar dashboard (PD-070 · PD-091 · PD-089 · PD-210 · contrato 16.2): confere a Meta Ads e a IA e abre o
// editor (editor.tsx): o dashboard no meio e a conversa na bandeja. `/dashboards/:id/editar` (ou o antigo `?de=<id>`)
// parte do dashboard aberto. Os créditos saíram do produto (20/10): nada de custo nem saldo na tela.

/** Onde quem gerencia o espaço conecta o OpenRouter (PD-088). */
const CONECTAR_A_IA = "/integrations?categoria=ia"

type EstadoComModelo = EstadoDaIa & { modelo?: { id: string; nome: string; imagem: boolean } | null }

export function CreateDashboardScreen() {
  return empresaAberta ? <Criar empresa={empresaAberta} /> : null
}

/** A barra de 48px com o caminho, como a conversa com o agente (PD-076): a conversa é a página. */
function Pagina({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <div className="-mx-(--margem-pagina) -mt-(--margem-pagina) -mb-8 flex h-[calc(100svh-3.5rem)] min-h-[32rem] flex-col bg-background">
      <header className="flex h-12 shrink-0 items-center gap-1.5 border-b px-4 text-sm sm:px-6">
        <nav aria-label="Caminho" className="shrink-0">
          <Link to="/dashboards" className="rounded-sm text-muted-foreground hover:text-foreground">
            Dashboards
          </Link>
        </nav>
        <ChevronRight aria-hidden className="size-3.5 shrink-0 text-muted-foreground" />
        <h1 aria-current="page" className="truncate font-medium">
          {titulo}
        </h1>
      </header>
      {children}
    </div>
  )
}

/** Um estado no lugar da conversa: sem fonte, sem IA, carregando. */
function Aviso({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-4 px-4 py-10">{children}</div>
    </div>
  )
}

function IaDesligada({ empresa }: { empresa: EmpresaReal }) {
  if (empresa.espaco.gerencia)
    return (
      <div className="flex flex-col items-start gap-3">
        <p className="text-sm">Conecte o OpenRouter para a IA montar dashboards.</p>
        <Link to={CONECTAR_A_IA} className={cn(buttonVariants({ size: "sm" }))}>
          Conectar o OpenRouter
        </Link>
      </div>
    )
  return <p className="text-sm">A IA ainda não foi ligada neste espaço. Peça a quem gerencia o espaço {empresa.espaco.nome} para conectar o OpenRouter.</p>
}

function Criar({ empresa }: { empresa: EmpresaReal }) {
  const [params] = useSearchParams()
  // Editar (`/dashboards/:id/editar` · PD-210) ou o endereço antigo do Pedir mudança (`?de=`).
  const { dashboardId } = useParams()
  const de = dashboardId ?? params.get("de")
  const { dados: ia, erro: erroDaIa, recarregar: lerIa } = useIa(empresa.id)
  const { dados: fontes, erro: erroDasFontes, recarregar: lerFontes } = useConexoes(empresa.id)
  const origem = useDashboard(empresa.id, de)
  const conexao = fontes?.conexoes.find((c) => c.fonte === "meta_ads")
  const titulo = de ? (origem.dados ? `Editar ${origem.dados.dashboard.titulo}` : "Editar dashboard") : "Criar dashboard"
  useAskScreenContext("Criar dashboard", [
    "Pedido em texto ou print; a IA monta com as peças da biblioteca sobre a Meta Ads",
    ...(origem.dados ? [`Mudança em: ${origem.dados.dashboard.titulo}`] : []),
  ])

  // Sem o estado da IA ou das fontes não dá para saber se a conversa abre: a falha diz isso e oferece ler de novo.
  if ((!ia && erroDaIa) || (!fontes && erroDasFontes))
    return (
      <Pagina titulo={titulo}>
        <Aviso>
          <p role="alert" className="text-sm">
            {textoDoErro(erroDaIa === "sem_conexao" ? "sem_conexao" : null, "Não foi possível abrir a criação de dashboards agora.")}{" "}
            <button type="button" className="font-medium text-link underline-offset-4 hover:underline" onClick={() => void Promise.all([lerIa(), lerFontes()])}>
              Tentar de novo
            </button>
          </p>
        </Aviso>
      </Pagina>
    )
  if (!ia || !fontes || (de && !origem.dados && !origem.erro))
    return (
      <Pagina titulo={titulo}>
        <Aviso>
          <div className="flex flex-col gap-3" aria-busy>
            <Skeleton className="h-8 w-56 self-center" />
            <Skeleton className="h-24 w-full" />
          </div>
        </Aviso>
      </Pagina>
    )
  if (de && origem.erro)
    return (
      <Pagina titulo={titulo}>
        <Aviso>
          <p className="text-sm">{textoDoErro(origem.erro, "Não foi possível abrir o dashboard de origem.")}</p>
          <Link to="/dashboards" className={cn(buttonVariants({ variant: "outline", size: "sm" }), "self-start")}>
            Ver Dashboards
          </Link>
        </Aviso>
      </Pagina>
    )
  if (!temDado(conexao))
    return (
      <Pagina titulo={titulo}>
        <Aviso>
          <p className="text-sm">A IA monta o dashboard com o dado da Meta Ads; ela precisa ter dado antes.</p>
          <LacunaDaFonte empresa={empresa} conexao={conexao} />
        </Aviso>
      </Pagina>
    )
  if (!ia.ligada)
    return (
      <Pagina titulo={titulo}>
        <Aviso>
          <IaDesligada empresa={empresa} />
        </Aviso>
      </Pagina>
    )
  return <EditorDeDashboard key={de ?? "novo"} empresa={empresa} leImagem={(ia as EstadoComModelo).modelo?.imagem !== false} origem={origem.dados} onIaCaiu={() => void lerIa()} lerIa={lerIa} />
}

