import { X } from "lucide-react"
import type { ReactNode } from "react"
import { Link, useLocation } from "react-router"

import { useAskContext } from "@/components/shell/ask-context"
import { Button, buttonVariants } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import type { EmpresaReal } from "@/lib/conta/empresa-aberta"
import { cn } from "@/lib/utils"

/** Onde quem gerencia o espaço conecta o OpenRouter (PD-088). */
const CONECTAR_A_IA = "/integrations?categoria=ia"

/**
 * A IA desligada no espaço (sem chave do OpenRouter, nem a do espaço nem a da plataforma · PD-088): quem gerencia o
 * espaço vai conectar; os outros sabem a quem pedir. Vale para o painel inteiro e para o 503 no meio da conversa.
 */
export function IaDesligada({ empresa, gerente, onNavigate, compacto = false }: { empresa: EmpresaReal; gerente?: string | null; onNavigate?: () => void; compacto?: boolean }) {
  if (empresa.espaco.gerencia)
    return (
      <div className={cn("flex flex-col items-start", compacto ? "gap-2" : "gap-3")} data-slot="ia-desligada">
        <p className={compacto ? "text-xs" : "text-sm"}>Conecte o OpenRouter para a IA responder.</p>
        <Link to={CONECTAR_A_IA} onClick={onNavigate} className={cn(buttonVariants({ variant: compacto ? "outline" : "default", size: compacto ? "xs" : "sm" }))}>
          Conectar o OpenRouter
        </Link>
      </div>
    )
  return (
    <p className={compacto ? "text-xs" : "text-sm"} data-slot="ia-desligada">
      A IA ainda não foi ligada neste espaço. Peça a {gerente || `quem gerencia o espaço ${empresa.espaco.nome}`} para conectar o OpenRouter.
    </p>
  )
}

/** A moldura do painel sem conversa: o título, fechar e o que falta. */
function PainelSemConversa({ children }: { children: ReactNode }) {
  const { open, setOpen } = useAskContext()
  if (!open) return null
  return (
    <aside className="fixed inset-y-0 right-0 z-30 flex w-full flex-col border-l bg-popover text-popover-foreground shadow-xl sm:max-w-[360px]" role="complementary" aria-label="Perguntar à IA" data-slot="ask-panel">
      <div className="flex h-12 shrink-0 items-center justify-between border-b px-4">
        <span className="text-sm font-semibold">Perguntar à IA</span>
        <Button variant="ghost" size="icon-sm" onClick={() => setOpen(false)} aria-label="Fechar">
          <X />
        </Button>
      </div>
      {children}
    </aside>
  )
}

// Perguntar à IA sem o que precisa para responder (PD-080 · PD-088): a empresa ainda sem dado de uma fonte e/ou o espaço
// sem a IA ligada. Nada é cobrado (PD-064). `carregando`: ainda lendo a fonte e a IA. `falhou`: a leitura não voltou,
// com "Tentar de novo" (relê a fonte e a IA).
export function AskPanelSemDado({
  empresa,
  semDado = false,
  iaDesligada = false,
  gerente,
  carregando = false,
  falhou,
}: {
  empresa: EmpresaReal
  semDado?: boolean
  iaDesligada?: boolean
  gerente?: string | null
  carregando?: boolean
  falhou?: () => void
}) {
  const { setOpen } = useAskContext()
  return (
    <PainelSemConversa>
      {falhou ? (
        <div role="status" className="flex flex-col items-start gap-3 p-4">
          <p className="text-sm">Não foi possível abrir a conversa agora.</p>
          <Button variant="outline" size="sm" onClick={falhou}>
            Tentar de novo
          </Button>
        </div>
      ) : carregando ? (
        <div className="flex flex-col gap-2 p-4" aria-busy="true" aria-label="Carregando a conversa">
          <Skeleton className="h-5 w-40" />
          <Skeleton className="h-16 w-full" />
        </div>
      ) : (
        <div className="flex flex-col gap-4 p-4">
          {/* No celular o painel cobre a tela: ir a Integrações fecha o painel. */}
          {iaDesligada && <IaDesligada empresa={empresa} gerente={gerente} onNavigate={() => setOpen(false)} />}
          {semDado && (
            <p className="text-sm text-muted-foreground">
              Ainda não há dado da {empresa.nome} para ler. As respostas começam depois da primeira sincronização de uma fonte em Integrações.
            </p>
          )}
        </div>
      )}
    </PainelSemConversa>
  )
}

/** Sem empresa aberta (a pessoa ainda não criou a primeira): a IA lê os dados de uma empresa, então diz isso. */
export function AskPanelSemEmpresa() {
  const { setOpen } = useAskContext()
  const { pathname } = useLocation()
  return (
    <PainelSemConversa>
      <div className="flex flex-col items-start gap-3 p-4">
        <p className="text-sm">A IA responde sobre os dados de uma empresa. Crie a primeira empresa do espaço para perguntar.</p>
        {pathname !== "/onboarding" && (
          <Link to="/onboarding" onClick={() => setOpen(false)} className={cn(buttonVariants({ variant: "default", size: "sm" }))}>
            Criar empresa
          </Link>
        )}
      </div>
    </PainelSemConversa>
  )
}
