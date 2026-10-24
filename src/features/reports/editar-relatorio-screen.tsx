import { ChevronRight } from "lucide-react"
import type { ReactNode } from "react"
import { Link, useParams } from "react-router"

import { useAskScreenContext } from "@/components/shell/ask-context"
import { buttonVariants } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { EditorDeRelatorio } from "@/features/reports/editor-de-relatorio"
import { empresaAberta, type EmpresaReal } from "@/lib/conta/empresa-aberta"
import { useIa, type EstadoDaIa } from "@/lib/conta/ia"
import { useBlocosDoRelatorio, useRelatorios, type BlocoDoDocumento } from "@/lib/conta/relatorios"
import { cn } from "@/lib/utils"

// 08.5 Editor do relatório (PD-211): `/reports/:id/editar` abre o documento em blocos do relatório. Sem blocos ainda,
// o documento começa pelas seções que ele já tinha (cada seção vira um bloco), e salvar grava os blocos: dali em diante
// o envio segue o documento. A edição à mão não depende da IA; a conversa da bandeja, sim (ela avisa quando falta).

type EstadoComModelo = EstadoDaIa & { modelo?: { imagem: boolean } | null }

export function EditarRelatorioScreen() {
  return empresaAberta ? <Editar empresa={empresaAberta} /> : null
}

function Pagina({ children }: { children: ReactNode }) {
  return (
    <div className="-mx-(--margem-pagina) -mt-(--margem-pagina) -mb-8 flex h-[calc(100svh-3.5rem)] min-h-[32rem] flex-col bg-background">
      <header className="flex h-12 shrink-0 items-center gap-1.5 border-b px-4 text-sm sm:px-6">
        <Link to="/reports" className="rounded-sm text-muted-foreground hover:text-foreground">
          Relatórios
        </Link>
        <ChevronRight aria-hidden className="size-3.5 shrink-0 text-muted-foreground" />
        <h1 aria-current="page" className="truncate font-medium">
          Editar relatório
        </h1>
      </header>
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-4 px-4 py-10">{children}</div>
    </div>
  )
}

function Editar({ empresa }: { empresa: EmpresaReal }) {
  const { relatorioId } = useParams()
  const lista = useRelatorios(empresa.id)
  const blocos = useBlocosDoRelatorio(empresa.id, relatorioId ?? null)
  const { dados: ia } = useIa(empresa.id)
  const relatorio = lista.dados?.relatorios.find((r) => r.id === relatorioId) ?? null
  useAskScreenContext("Editar relatório", relatorio ? [`Relatório: ${relatorio.nome}`, "Documento em blocos: título, texto, texto da IA, seções e peças"] : [])

  if ((!lista.dados && lista.erro) || (!blocos.dados && blocos.erro))
    return (
      <Pagina>
        <p role="alert" className="text-sm">
          Não foi possível abrir o relatório agora.{" "}
          <button type="button" className="font-medium text-link underline-offset-4 hover:underline" onClick={() => void Promise.all([lista.recarregar(), blocos.recarregar()])}>
            Tentar de novo
          </button>
        </p>
      </Pagina>
    )
  if (!lista.dados || !blocos.dados)
    return (
      <Pagina>
        <div className="flex flex-col gap-3" aria-busy>
          <Skeleton className="h-8 w-56" />
          <Skeleton className="h-40 w-full" />
        </div>
      </Pagina>
    )
  if (!relatorio || relatorio.tipo !== "relatorio" || !relatorio.podeMudar)
    return (
      <Pagina>
        <p className="text-sm">{!relatorio ? "Este relatório não existe mais ou é de outra empresa." : relatorio.tipo !== "relatorio" ? "O resumo da IA não tem documento em blocos." : "Só quem criou o relatório ou um Administrador muda o documento."}</p>
        <Link to="/reports" className={cn(buttonVariants({ variant: "outline", size: "sm" }), "self-start")}>
          Ver Relatórios
        </Link>
      </Pagina>
    )
  // Sem blocos, o documento começa pelas seções de hoje: o mesmo relatório, agora editável.
  const inicial: BlocoDoDocumento[] = blocos.dados.blocos ?? relatorio.secoes.map((s) => ({ id: `secao-${s}`.replaceAll("_", "-"), tipo: "secao", secao: s }))
  return <EditorDeRelatorio key={relatorio.id} empresa={empresa} relatorio={relatorio} inicial={inicial} leImagem={(ia as EstadoComModelo | undefined)?.modelo?.imagem !== false} />
}
