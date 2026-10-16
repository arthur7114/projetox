import { Check } from "lucide-react"
import { Link } from "react-router"

import { buttonVariants } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { dataCurta, duracao, type ResumoDaFormacao } from "@/lib/conta/conteudo"
import { cn } from "@/lib/utils"

import { chamadaDoResumo, enderecoDaFormacao, estadoDoResumo } from "../learn-lib"
import { CourseProgress } from "./course-progress"

/**
 * Cartão de formação (PRD v2 § 4: nome · descrição · categoria · aulas · duração · progresso · começar/continuar). Sem
 * capa; a categoria vai para a linha de meta e a barra só aparece em formação começada (nada de "0 de 6"). O cartão
 * inteiro abre a formação (link estendido, DESIGN.md); o botão fica acima do `after:` do link. Rascunho só aparece para
 * a equipe da plataforma, marcado.
 */
export function CourseCard({ formacao: f }: { formacao: ResumoDaFormacao }) {
  const estado = estadoDoResumo(f)
  const cta = chamadaDoResumo(f)
  return (
    <Card size="sm" className="relative h-full gap-0 py-0 transition-shadow hover:shadow-md">
      <div className="flex flex-1 flex-col gap-2 p-4">
        <h3 className="font-heading text-base leading-snug font-semibold tracking-tight">
          <Link to={enderecoDaFormacao(f)} className="outline-none after:absolute after:inset-0 after:rounded-xl after:content-[''] hover:underline focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-ring">
            {f.titulo}
          </Link>
        </h3>
        {f.descricao && <p className="line-clamp-2 text-sm text-muted-foreground">{f.descricao}</p>}
        <p className="text-xs text-muted-foreground">
          {f.categoria} · {f.totalDeAulas} {f.totalDeAulas === 1 ? "aula" : "aulas"}
          {f.segundos > 0 && ` · ${duracao(f.segundos)}`}
          {!f.publicada && <span className="font-medium text-foreground"> · rascunho</span>}
        </p>
        <div className="mt-auto flex items-center justify-between gap-3 pt-2">
          {estado === "concluida" ? (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
              <Check aria-hidden className="size-3.5" />
              Concluída{f.certificado ? ` · ${dataCurta(f.certificado.emitidoEm, false)}` : ""}
            </span>
          ) : (
            estado === "em-andamento" && <CourseProgress done={f.concluidas} total={f.totalDeAulas} label={f.titulo} />
          )}
          {f.totalDeAulas > 0 && (
            <Link to={cta.para} aria-label={`${cta.rotulo}: ${f.titulo}`} className={cn(buttonVariants({ variant: estado === "em-andamento" ? "default" : "outline", size: "xs" }), "relative z-10 ml-auto")}>
              {cta.rotulo}
            </Link>
          )}
        </div>
      </div>
    </Card>
  )
}
