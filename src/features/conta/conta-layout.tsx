import { Eye, EyeOff } from "lucide-react"
import { useEffect, useRef, useState, type ReactNode } from "react"

import { BrandWordmark } from "@/components/shell/brand-mark"
import { Card, CardContent } from "@/components/ui/card"
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group"
import { URL_PRIVACIDADE, URL_TERMOS } from "@/lib/conta/links"
import { cn } from "@/lib/utils"

// Telas de conta (20 · 20.1 · 20.2 · 20.3 · PD-077): fora da shell, como a validação do certificado (09.3) e o
// dashboard compartilhado (16.3). Logotipo no topo, um cartão centrado com o formulário e, no rodapé, os links dos
// termos e da política.

export function ContaLayout({ titulo, antes, children }: { titulo: string; antes?: ReactNode; children: ReactNode }) {
  const tituloRef = useRef<HTMLHeadingElement>(null)
  // O mesmo cartão troca de estado ("Criar conta" → "Confirme seu e-mail"): o foco vai para o título novo. Na abertura,
  // não: o foco é do primeiro campo, e tirá-lo dali contaria como sair do campo (o erro apareceria sem a pessoa agir).
  const tituloAnterior = useRef(titulo)
  useEffect(() => {
    if (tituloAnterior.current === titulo) return
    tituloAnterior.current = titulo
    tituloRef.current?.focus()
  }, [titulo])

  return (
    <main id="conteudo" className="flex min-h-svh flex-col items-center bg-muted/70 px-4 py-12">
      <div className="flex w-full max-w-md flex-col gap-6">
        <BrandWordmark className="h-5 self-center" />
        <Card>
          <CardContent className="flex flex-col gap-5">
            {antes}
            <h1 ref={tituloRef} tabIndex={-1} className="font-heading text-2xl font-semibold tracking-tight outline-none">
              {titulo}
            </h1>
            {children}
          </CardContent>
        </Card>
        <LinksLegais />
      </div>
    </main>
  )
}

function LinksLegais() {
  if (!URL_TERMOS && !URL_PRIVACIDADE) return null
  return (
    <nav aria-label="Termos" className="flex justify-center gap-6 text-xs text-muted-foreground">
      {URL_TERMOS && (
        <a href={URL_TERMOS} target="_blank" rel="noreferrer" className="hover:text-foreground hover:underline">
          Termos de uso
        </a>
      )}
      {URL_PRIVACIDADE && (
        <a href={URL_PRIVACIDADE} target="_blank" rel="noreferrer" className="hover:text-foreground hover:underline">
          Política de privacidade
        </a>
      )}
    </nav>
  )
}

/** "Termos de uso" e "Política de privacidade" no meio da frase, com link quando o endereço existe. */
export function TermosNaFrase() {
  const link = (url: string | null, texto: string) =>
    url ? (
      <a href={url} target="_blank" rel="noreferrer" className="font-medium text-foreground underline underline-offset-2">
        {texto}
      </a>
    ) : (
      texto
    )
  return (
    <>
      Li e aceito os {link(URL_TERMOS, "Termos de uso")} e a {link(URL_PRIVACIDADE, "Política de privacidade")}.
    </>
  )
}

/** Senha com mostrar e esconder. */
export function CampoSenha({ id, value, onChange, onBlur, invalido, descricao, autoComplete, autoFocus }: { id: string; value: string; onChange: (v: string) => void; onBlur?: () => void; invalido?: boolean; descricao?: string; autoComplete: "current-password" | "new-password"; autoFocus?: boolean }) {
  const [visivel, setVisivel] = useState(false)
  return (
    <InputGroup>
      <InputGroupInput id={id} type={visivel ? "text" : "password"} value={value} onChange={(e) => onChange(e.target.value)} onBlur={onBlur} autoComplete={autoComplete} aria-invalid={invalido || undefined} aria-describedby={descricao} autoFocus={autoFocus} required />
      <InputGroupAddon align="inline-end">
        <InputGroupButton size="icon-xs" onClick={() => setVisivel((v) => !v)} aria-label={visivel ? "Esconder senha" : "Mostrar senha"} aria-pressed={visivel}>
          {visivel ? <EyeOff /> : <Eye />}
        </InputGroupButton>
      </InputGroupAddon>
    </InputGroup>
  )
}

export function MensagemDeErro({ id, children, className }: { id?: string; children: ReactNode; className?: string }) {
  return (
    <p id={id} role="alert" className={cn("text-sm text-destructive", className)}>
      {children}
    </p>
  )
}
