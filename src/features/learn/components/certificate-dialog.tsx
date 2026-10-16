import { useState } from "react"

import { BrandWordmark } from "@/components/shell/brand-mark"
import { Button, buttonVariants } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Skeleton } from "@/components/ui/skeleton"
import { dataCurta, duracao, type CertificadoValidado } from "@/lib/conta/conteudo"
import { useApi } from "@/lib/conta/dados"
import { cn } from "@/lib/utils"

/** O endereço público de validação, que também é a página do certificado para imprimir (09.3). */
const enderecoDoCertificado = (codigo: string) => `${window.location.origin}/certificados/${codigo}`

/**
 * PRD v2 § 4: certificado (visualizar · baixar · formação e data · compartilhar/validar). O que aparece é o retrato
 * guardado no banco no dia da emissão (nome da pessoa, título, professor e carga · PD-094), lido pelo mesmo endereço
 * público que quem recebe o link abre. "Imprimir ou salvar em PDF" abre a página do certificado e chama a impressão do
 * navegador.
 */
export function CertificateDialog({ codigo, open, onOpenChange }: { codigo: string; open: boolean; onOpenChange: (v: boolean) => void }) {
  const [copiado, setCopiado] = useState(false)
  const { dados: c, erro } = useApi<CertificadoValidado>(open ? `/api/certificados/${codigo}` : null)
  const link = enderecoDoCertificado(codigo)

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(link)
    } catch {
      /* sem permissão de área de transferência: o link continua visível para copiar à mão */
    }
    setCopiado(true)
  }

  return (
    <Dialog open={open} onOpenChange={(v) => { onOpenChange(v); if (!v) setCopiado(false) }}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Certificado</DialogTitle>
          <DialogDescription>{c ? c.formacao : "Certificado de conclusão"}</DialogDescription>
        </DialogHeader>
        {c ? (
          <div className="flex flex-col gap-4 rounded-xl bg-muted/70 p-5 ring-1 ring-foreground/5">
            {/* Logotipo como entregue (PD-045). */}
            <BrandWordmark className="h-5 self-start" />
            <div className="flex flex-col gap-1">
              <p className="text-sm">Certificamos que</p>
              <p className="font-heading text-xl font-semibold tracking-tight">{c.nome}</p>
              <p className="text-sm">
                concluiu a formação <span className="font-medium">{c.formacao}</span>
                {c.cargaSeg > 0 && `, com carga de ${duracao(c.cargaSeg)}`}, em {dataCurta(c.emitidoEm)}.
              </p>
            </div>
            <dl className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <dt className="text-muted-foreground">Professor</dt>
                <dd>{c.professor}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Código de validação</dt>
                <dd className="tabular-nums">{c.codigo}</dd>
              </div>
            </dl>
          </div>
        ) : erro ? (
          <p className="text-sm text-muted-foreground">Não foi possível abrir o certificado agora. Tente de novo.</p>
        ) : (
          <Skeleton className="h-44 w-full rounded-xl" />
        )}
        <p role="status" aria-live="polite" className="min-h-4 text-xs break-all text-muted-foreground">
          {copiado ? `Link de validação copiado: ${link}` : ""}
        </p>
        <DialogFooter>
          <Button variant="outline" size="sm" onClick={copiar}>
            Copiar link de validação
          </Button>
          <a href={`/certificados/${codigo}?imprimir=1`} target="_blank" rel="noopener" className={cn(buttonVariants({ size: "sm" }))}>
            Imprimir ou salvar em PDF
          </a>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
