import { CheckCircle2, Circle, PlayCircle } from "lucide-react"
import { Link } from "react-router"

import { relogio, type Formacao } from "@/lib/conta/conteudo"
import { cn } from "@/lib/utils"

import { enderecoDaAula } from "../learn-lib"

/**
 * Conteúdo da formação por módulo. Usado no detalhe (09.1) e no trilho do player (09.2): cada aula é link para o
 * player, com estado por forma e texto (concluída · próxima · a fazer), não só cor.
 */
export function LessonList({ formacao: f, atual, proxima, compacta }: { formacao: Formacao; atual?: string; proxima?: string | null; compacta?: boolean }) {
  // Numeração contínua na formação (aula 6 é a 6ª, não a 3ª do módulo 2).
  const inicio = f.modulos.map((_, i) => f.modulos.slice(0, i).reduce((a, m) => a + m.aulas.length, 0))
  return (
    <ol className="flex flex-col gap-4">
      {f.modulos.map((m, mi) => (
        <li key={`${mi}-${m.titulo}`} className="flex flex-col gap-1">
          {/* Título do grupo em caixa de frase: caixa alta fica para cabeçalho de coluna (PD-046 · eyebrow). */}
          <h3 className="text-xs font-medium text-muted-foreground">
            Módulo {mi + 1} · {m.titulo}
          </h3>
          <ol className="flex flex-col">
            {m.aulas.map((x, li) => {
              const n = inicio[mi] + li + 1
              const feita = !!x.concluidaEm
              const tocando = x.slug === atual
              const seguinte = !feita && x.id === proxima
              const Icone = feita ? CheckCircle2 : seguinte || tocando ? PlayCircle : Circle
              const estado = feita ? "concluída" : tocando ? "em reprodução" : seguinte ? "próxima" : "a fazer"
              return (
                <li key={x.id}>
                  <Link
                    to={enderecoDaAula(f, x)}
                    aria-current={tocando ? "page" : undefined}
                    className={cn(
                      "-mx-2 grid grid-cols-[1.25rem_minmax(0,1fr)_auto] items-start gap-2 rounded-xl px-2 py-2 text-sm outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring",
                      tocando && "bg-accent"
                    )}
                  >
                    <Icone aria-hidden className={cn("mt-0.5 size-4", feita ? "text-emerald-700" : seguinte || tocando ? "text-brand-cobalt" : "text-brand-slate")} />
                    <span className="flex min-w-0 flex-col">
                      <span className={cn("leading-snug", tocando && "font-medium")}>
                        <span className="text-muted-foreground tabular-nums">{n}.</span> {x.titulo}
                      </span>
                      {!compacta && x.resumo && <span className="line-clamp-1 text-xs text-muted-foreground">{x.resumo}</span>}
                      <span className="sr-only">· {estado}</span>
                    </span>
                    <span className="flex flex-col items-end text-xs text-muted-foreground tabular-nums">
                      {x.segundos > 0 && relogio(x.segundos)}
                      {seguinte && !tocando && <span className="font-medium text-brand-cobalt">próxima</span>}
                    </span>
                  </Link>
                </li>
              )
            })}
          </ol>
        </li>
      ))}
    </ol>
  )
}
