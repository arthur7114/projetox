import { CircleCheck, CircleX } from "lucide-react"
import { Link, useParams } from "react-router"

import { useLearn } from "@/app/use-learn"
import { BrandWordmark } from "@/components/shell/brand-mark"
import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { Card, CardContent } from "@/components/ui/card"
import { certificateCode, courseSeconds, courses, fmtCourseDuration } from "@/mocks/learn"
import { currentUser } from "@/mocks/misc"

// 09.3 Validação do certificado (PD-035: "copiar link de validação"). O diálogo copiava um link para uma rota
// que não existia (cruzamento com o PRD · 2026-09-23). Fica fora da shell: é a página que abre quem recebe o
// link. Vale o certificado de formação concluída; código de formação ainda em curso não foi emitido.
export function CertificateValidationScreen() {
  const { codigo = "" } = useParams()
  const { completedAtOf } = useLearn()
  const curso = courses.find((c) => certificateCode(c) === codigo.toUpperCase())
  const concluidaEm = curso ? completedAtOf(curso.id) : null
  const valido = Boolean(curso && concluidaEm)

  return (
    <main id="conteudo" className="flex min-h-svh flex-col items-center bg-muted/70 px-4 py-12">
      <div className="flex w-full max-w-lg flex-col gap-6">
        <BrandWordmark className="h-5" />
        <Card>
          <CardContent className="flex flex-col gap-5">
            <div className="flex items-start gap-3">
              {valido ? <CircleCheck aria-hidden className="mt-1 size-6 shrink-0 text-emerald-700" /> : <CircleX aria-hidden className="mt-1 size-6 shrink-0 text-destructive" />}
              <div className="flex flex-col gap-1">
                <h1 className="font-heading text-2xl font-semibold tracking-tight">{valido ? "Certificado válido" : "Certificado não encontrado"}</h1>
                <p className="text-sm text-muted-foreground">
                  {valido ? "Emitido por The Growth ao fim de uma formação concluída." : `Nenhum certificado emitido com o código ${codigo}. Confira o link com quem enviou.`}
                </p>
              </div>
            </div>
            {valido && curso && (
              <dl className="grid grid-cols-[8rem_minmax(0,1fr)] gap-x-4 gap-y-2 text-sm">
                <dt className="text-muted-foreground">Concluída por</dt>
                <dd className="font-medium">{currentUser.name}</dd>
                <dt className="text-muted-foreground">Formação</dt>
                <dd>{curso.title}</dd>
                <dt className="text-muted-foreground">Categoria e nível</dt>
                <dd>
                  {curso.category}, {curso.level}
                </dd>
                <dt className="text-muted-foreground">Carga</dt>
                <dd>{fmtCourseDuration(courseSeconds(curso))}</dd>
                <dt className="text-muted-foreground">Concluída em</dt>
                <dd>{concluidaEm}</dd>
                <dt className="text-muted-foreground">Professor</dt>
                <dd>{curso.instructor}</dd>
                <dt className="text-muted-foreground">Código</dt>
                <dd className="tabular-nums">{certificateCode(curso)}</dd>
              </dl>
            )}
          </CardContent>
        </Card>
        <Link to="/learn" className={cn(buttonVariants({ variant: "outline", size: "sm" }), "self-start")}>
          Ir para Formações
        </Link>
      </div>
    </main>
  )
}
