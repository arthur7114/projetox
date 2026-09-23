import { Download, Link2 } from "lucide-react"
import { useState } from "react"

import { BrandWordmark } from "@/components/shell/brand-mark"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { certificateCode, courseSeconds, fmtCourseDuration, type Course } from "@/mocks/learn"
import { currentUser } from "@/mocks/misc"

import { downloadText, slug } from "../learn-lib"

// O certificado é de quem concluiu: a pessoa logada (a mesma nas duas empresas · PD-042), não o primeiro
// usuário da empresa ativa — na Clínica Aurora ele saía no nome da dona da clínica.
const ALUNO = currentUser.name

/** PRD v2 § 4: certificado — visualizar · baixar · formação e data · compartilhar/validar. */
export function CertificateDialog({ course: c, completedAt, open, onOpenChange }: { course: Course; completedAt: string; open: boolean; onOpenChange: (v: boolean) => void }) {
  const [copied, setCopied] = useState(false)
  const code = certificateCode(c)
  const link = `${window.location.origin}/certificados/${code}`
  const carga = fmtCourseDuration(courseSeconds(c))

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(link)
    } catch {
      /* sem permissão de área de transferência: o link continua visível para copiar à mão */
    }
    setCopied(true)
  }
  const baixar = () =>
    downloadText(`certificado-${slug(c.title)}.md`, [
      "# Certificado de conclusão · The Growth",
      "",
      `${ALUNO} concluiu a formação **${c.title}** (${c.category} · ${c.level}), com carga de ${carga}, em ${completedAt}.`,
      "",
      `Código de validação: ${code}`,
      `Validar em: ${link}`,
    ])

  return (
    <Dialog open={open} onOpenChange={(v) => { onOpenChange(v); if (!v) setCopied(false) }}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Certificado</DialogTitle>
          <DialogDescription>{c.title}</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-4 rounded-xl bg-muted/70 p-5 ring-1 ring-foreground/5">
          {/* Logotipo como entregue (letras pretas, barras navy · PD-045). */}
          <BrandWordmark className="h-5 self-start" />
          <div className="flex flex-col gap-1">
            <p className="text-sm">Certificamos que</p>
            <p className="font-heading text-xl font-semibold tracking-tight">{ALUNO}</p>
            <p className="text-sm">
              concluiu a formação <span className="font-medium">{c.title}</span>, com carga de {carga}, em {completedAt}.
            </p>
          </div>
          <dl className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <dt className="text-muted-foreground">Categoria e nível</dt>
              <dd>
                {c.category} · {c.level}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Código de validação</dt>
              <dd className="font-mono">{code}</dd>
            </div>
          </dl>
        </div>
        <p role="status" aria-live="polite" className="min-h-4 text-xs text-muted-foreground">
          {copied ? `Link de validação copiado: ${link}` : ""}
        </p>
        <DialogFooter>
          <Button variant="outline" size="sm" onClick={copiar}>
            <Link2 data-icon="inline-start" />
            Copiar link de validação
          </Button>
          <Button size="sm" onClick={baixar}>
            <Download data-icon="inline-start" />
            Baixar certificado
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
