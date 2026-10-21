import { Eye, EyeOff } from "lucide-react"
import { useEffect, useRef, useState, type ReactNode } from "react"

import { BrandWordmark } from "@/components/shell/brand-mark"
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group"
import { GraficoDaMarca } from "@/features/conta/grafico-da-marca"
import { URL_PRIVACIDADE, URL_TERMOS } from "@/lib/conta/links"
import { cn } from "@/lib/utils"
import { TIPO } from "@/styles/tipo"

// Telas de conta (20 · 20.1 · 20.2 · 20.3 · PD-079 · PD-180 · PD-182): fora da shell, como a validação do certificado
// (09.3) e o dashboard compartilhado (16.3). Na tela larga, duas metades: o painel da marca no oceano, com o logotipo e
// o gráfico que vira a marca (o momento autoral, `GraficoDaMarca`), e o formulário no papel, numa coluna de 400px um
// pouco acima do centro, com os links dos termos no pé da mesma coluna. No celular, só o formulário, com o logotipo em
// cima. Os campos têm 40px e o foco é um anel só (`globals.css` › telas de conta).

export function ContaLayout({ titulo, antes, children }: { titulo: string; antes?: ReactNode; children: ReactNode }) {
  const tituloRef = useRef<HTMLHeadingElement>(null)
  // O mesmo formulário troca de estado ("Criar conta" → "Confirme seu e-mail"): o foco vai para o título novo. Na
  // abertura, não: o foco é do primeiro campo, e tirá-lo dali contaria como sair do campo (o erro apareceria sem a pessoa agir).
  const tituloAnterior = useRef(titulo)
  useEffect(() => {
    if (tituloAnterior.current === titulo) return
    tituloAnterior.current = titulo
    tituloRef.current?.focus()
  }, [titulo])

  return (
    <main id="conteudo" className="grid min-h-svh bg-card lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <PainelDaMarca />
      <div className="flex min-w-0 flex-col px-4 pt-8 pb-6 sm:px-10 lg:px-16 lg:pt-12 lg:pb-10">
        <div className="mx-auto flex w-full max-w-[25rem] flex-1 flex-col">
          <BrandWordmark className="h-5 self-start lg:hidden" />
          {/* Centro óptico: a coluna sobe um pouco acima do meio da tela. */}
          <div className="flex flex-1 flex-col justify-center pt-10 pb-[12vh] lg:pt-0 lg:pb-[10vh]">
            <div data-slot="conta-formulario" className="flex flex-col gap-6">
              {antes}
              <h1 ref={tituloRef} tabIndex={-1} className={cn(TIPO.titulo, "mb-2 text-balance outline-none")}>
                {titulo}
              </h1>
              {children}
            </div>
          </div>
          <LinksLegais />
        </div>
      </div>
    </main>
  )
}

/**
 * O painel da marca (tela larga): o logotipo em branco no oceano, no alto, e o gráfico que vira a marca ocupando o
 * painel. Decorativo. Na entrada no app, o painel encolhe e vira a barra lateral (`data-slot`, PD-183 · `globals.css`).
 */
function PainelDaMarca() {
  return (
    <aside aria-hidden data-slot="painel-da-marca" className="relative hidden min-h-svh overflow-hidden bg-brand-ocean lg:block">
      <GraficoDaMarca />
      <BrandWordmark negative className="absolute top-12 left-12 h-5" />
    </aside>
  )
}

function LinksLegais() {
  if (!URL_TERMOS && !URL_PRIVACIDADE) return null
  return (
    <nav aria-label="Termos" className="flex gap-6 text-xs text-muted-foreground">
      {URL_TERMOS && (
        <a href={URL_TERMOS} target="_blank" rel="noreferrer" className="underline-offset-2 hover:text-foreground hover:underline">
          Termos de uso
        </a>
      )}
      {URL_PRIVACIDADE && (
        <a href={URL_PRIVACIDADE} target="_blank" rel="noreferrer" className="underline-offset-2 hover:text-foreground hover:underline">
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
      <a href={url} target="_blank" rel="noreferrer" className="font-medium text-link underline underline-offset-2">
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
