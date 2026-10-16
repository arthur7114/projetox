import { CircleCheck, CircleX } from "lucide-react"
import { useEffect, useState } from "react"
import { Link, useParams, useSearchParams } from "react-router"

import { BrandWordmark } from "@/components/shell/brand-mark"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { dataCurta, duracao, useCertificadoPublico, type CertificadoValidado } from "@/lib/conta/conteudo"
import { cn } from "@/lib/utils"

// O papel do certificado: A4 deitado, sem margem da impressora (a página do certificado tem a própria).
const IMPRESSAO = "@media print { @page { size: A4 landscape; margin: 0 } html, body { background: white !important } }"

// 09.3 Validação do certificado (PD-035 · PD-094): fora da shell e sem login, é a página que abre quem recebe o link.
// O servidor confere o código no banco e devolve só o que o certificado mostra (nome, formação, carga, data e
// professor do dia da emissão). A mesma página é o certificado para imprimir ou salvar em PDF pelo navegador; com
// `?imprimir=1` (o botão do diálogo) a impressão abre sozinha.
export function CertificateValidationScreen() {
  const { codigo = "" } = useParams()
  const [params] = useSearchParams()
  const { dados: c, erro } = useCertificadoPublico(codigo.toUpperCase())
  const imprimir = params.get("imprimir") === "1"

  useEffect(() => {
    if (!c) return
    const antes = document.title
    // O título vira o nome sugerido do PDF.
    document.title = `Certificado ${c.codigo}`
    return () => {
      document.title = antes
    }
  }, [c])

  useEffect(() => {
    if (!c || !imprimir) return
    let vivo = true
    void document.fonts.ready.then(() => {
      if (vivo) window.print()
    })
    return () => {
      vivo = false
    }
  }, [c, imprimir])

  return (
    <main id="conteudo" className="flex min-h-svh flex-col items-center bg-muted/70 px-4 py-10 print:block print:min-h-0 print:bg-white print:p-0">
      <style>{IMPRESSAO}</style>
      <div className="flex w-full max-w-4xl flex-col gap-6 print:max-w-none print:gap-0">
        {c ? (
          <>
            <Validado certificado={c} />
            <Papel certificado={c} />
          </>
        ) : erro ? (
          <NaoValidado codigo={codigo} falhou={erro !== "nao_encontrado"} />
        ) : (
          <>
            <Skeleton className="h-20 w-full rounded-xl" />
            <Skeleton className="aspect-[297/210] w-full rounded-xl" />
          </>
        )}
        <Link to="/learn" className={cn(buttonVariants({ variant: "outline", size: "sm" }), "self-start print:hidden")}>
          Ir para Formações
        </Link>
      </div>
    </main>
  )
}

function Validado({ certificado: c }: { certificado: CertificadoValidado }) {
  const [copiado, setCopiado] = useState(false)
  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/certificados/${c.codigo}`)
      setCopiado(true)
    } catch {
      /* sem permissão: o endereço está na barra do navegador */
    }
  }
  return (
    <Card className="print:hidden">
      <CardContent className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <CircleCheck aria-hidden className="mt-1 size-6 shrink-0 text-emerald-700" />
          <div className="flex flex-col gap-1">
            <h1 className="font-display text-2xl font-semibold">Certificado válido</h1>
            <p className="text-sm text-muted-foreground">
              Emitido pela The Growth para {c.nome} em {dataCurta(c.emitidoEm)}, ao fim da formação {c.formacao}.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => void copiar()}>
            {copiado ? "Link copiado" : "Copiar link"}
          </Button>
          <Button size="sm" onClick={() => window.print()}>
            Imprimir ou salvar em PDF
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

/** O certificado em si: na tela, um cartão na proporção do A4 deitado; na impressão, a página inteira. */
function Papel({ certificado: c }: { certificado: CertificadoValidado }) {
  return (
    <section
      aria-label="Certificado"
      style={{ printColorAdjust: "exact", WebkitPrintColorAdjust: "exact" }}
      className="relative flex aspect-[297/210] w-full flex-col overflow-hidden rounded-xl bg-card text-foreground shadow-sm ring-1 ring-foreground/5 print:h-[210mm] print:w-[297mm] print:rounded-none print:shadow-none print:ring-0"
    >
      <div aria-hidden className="h-[2.5%] w-full bg-brand-ocean" />
      <div className="flex flex-1 flex-col justify-between p-[6%]">
        <BrandWordmark className="h-[clamp(14px,2.4vw,26px)] self-start print:h-7" />
        <div className="flex flex-col gap-[0.6em] text-[clamp(11px,1.9vw,18px)] print:text-[18px]">
          <p className="font-display text-[1.6em] font-semibold tracking-tight">Certificado de conclusão</p>
          <p className="text-muted-foreground">Certificamos que</p>
          <p className="font-display text-[2.4em] leading-tight font-semibold tracking-tight">{c.nome}</p>
          <p className="max-w-[48em]">
            concluiu a formação <span className="font-semibold">{c.formacao}</span>
            {c.cargaSeg > 0 && `, com carga de ${duracao(c.cargaSeg)}`}, em {dataCurta(c.emitidoEm)}.
          </p>
        </div>
        <div className="flex flex-wrap items-end justify-between gap-6 text-[clamp(9px,1.3vw,13px)] print:text-[13px]">
          <div className="flex min-w-[14em] flex-col gap-1 border-t border-foreground/30 pt-2">
            <span className="font-medium">{c.professor}</span>
            <span className="text-muted-foreground">Professor</span>
          </div>
          <div className="flex flex-col items-end gap-1 text-right">
            <span>
              Código <span className="font-medium tabular-nums">{c.codigo}</span>
            </span>
            <span className="text-muted-foreground">
              Valide em {window.location.host}/certificados/{c.codigo}
            </span>
          </div>
        </div>
      </div>
    </section>
  )
}

function NaoValidado({ codigo, falhou }: { codigo: string; falhou: boolean }) {
  return (
    <Card>
      <CardContent className="flex items-start gap-3">
        <CircleX aria-hidden className="mt-1 size-6 shrink-0 text-destructive" />
        <div className="flex flex-col gap-1">
          <h1 className="font-display text-2xl font-semibold">{falhou ? "Não foi possível validar agora" : "Certificado não encontrado"}</h1>
          <p className="text-sm text-muted-foreground">
            {falhou ? "Confira a internet e abra o link de novo." : `Nenhum certificado emitido com o código ${codigo.toUpperCase()}. Confira o link com quem enviou.`}
          </p>
        </div>
      </CardContent>
    </Card>
  )
}
