import { Download } from "lucide-react"
import { Link } from "react-router"

import { useLearn } from "@/app/use-learn"
import { Panel } from "@/components/domain/panel"
import { StatusNote } from "@/components/domain/status-note"
import { useAskScreenContext } from "@/components/shell/ask-context"
import { Button } from "@/components/ui/button"
import { courseHref, downloadPlaybook } from "@/features/learn/learn-lib"
import { useClearLastChange } from "@/features/learn/use-clear-last-change"
import { findCourse } from "@/mocks/learn"
import { assets } from "@/mocks/misc"

// Uma régua só para a lista de playbooks: com o grid no <li> cada linha tinha colunas em posições
// diferentes e nada se lia como coluna (critique 09/10 · 2026-09-21).
const ROW = "grid grid-cols-1 gap-2 py-3 text-sm first:pt-0 last:pb-0 sm:grid-cols-[minmax(0,1.6fr)_10rem_7rem_9rem] sm:items-center sm:gap-6"

// 10 Playbooks (screen-contracts.md › 09/10 · PD-010 · PD-028 · PD-044): Processos › Playbooks no menu do
// print. Mesmo conteúdo que era a aba de Aprender: modelos, planilhas e listas de verificação para baixar
// ou aplicar com um agente. Downloads são da pessoa (acompanham as duas empresas). A contagem de downloads
// do seed saiu da linha: é número inventado, e a tela não o apresenta como real (PRODUCT.md).
export function PlaybooksScreen() {
  const { downloadedOf, markDownloaded, lastChange } = useLearn()
  useClearLastChange()
  const baixados = assets.filter((a) => downloadedOf(a.id)).length
  // Zero não aparece: sem download da pessoa, o subtítulo só conta os playbooks.
  const resumo = baixados ? `${baixados} de ${assets.length} baixados por você` : `${assets.length} playbooks`
  useAskScreenContext("Playbooks", [resumo])

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <header className="relative flex flex-col gap-1">
        <h1 className="font-heading text-3xl font-semibold tracking-tight">Playbooks</h1>
        <p className="text-sm text-muted-foreground">{resumo}</p>
        <StatusNote message={lastChange} />
      </header>

      <Panel title="Modelos, planilhas e listas de verificação" titleId="playbooks">
        <ul className="divide-y divide-border/70">
          {assets.map((a) => {
            const curso = findCourse(a.relatedCourse)
            return (
              <li key={a.id} className={ROW}>
                <span className="flex min-w-0 flex-col">
                  <span className="font-medium">{a.title}</span>
                  <span className="text-xs text-muted-foreground">
                    {a.category} · {a.format}
                  </span>
                </span>
                <span className="text-xs text-muted-foreground">
                  {curso && (
                    <Link to={courseHref(curso)} className="hover:text-foreground hover:underline">
                      Da formação {curso.title}
                    </Link>
                  )}
                </span>
                <Button variant="outline" size="xs" onClick={() => { downloadPlaybook(a); markDownloaded(a.id) }} aria-label={`Baixar ${a.title}`}>
                  <Download data-icon="inline-start" />
                  {downloadedOf(a.id) ? "Baixar de novo" : "Baixar"}
                </Button>
                {/* O agente recebe o playbook como contexto; antes abria um formulário vazio. */}
                {a.agent ? (
                  <Button variant="ghost" size="xs" nativeButton={false} render={<Link to={`/agents/${a.agent}?material=${a.id}`} />} aria-label={`Aplicar ${a.title} com um agente do Marketing OS`}>
                    Aplicar com agente
                  </Button>
                ) : (
                  <span className="hidden sm:block" />
                )}
              </li>
            )
          })}
        </ul>
      </Panel>
    </div>
  )
}
