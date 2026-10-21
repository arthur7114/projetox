import { Eye, EyeOff } from "lucide-react"
import { m } from "motion/react"
import { useEffect, useRef, useState, type ReactNode } from "react"

import { CURVA, DURACAO } from "@/components/movimento/tokens"
import { SYMBOL_BARS } from "@/components/shell/brand-paths"
import { BrandWordmark } from "@/components/shell/brand-mark"
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group"
import { URL_PRIVACIDADE, URL_TERMOS } from "@/lib/conta/links"
import { cn } from "@/lib/utils"
import { TIPO } from "@/styles/tipo"

// Telas de conta (20 · 20.1 · 20.2 · 20.3 · PD-079 · PD-180): fora da shell, como a validação do certificado (09.3) e o
// dashboard compartilhado (16.3). Na tela larga, duas metades: o painel da marca no oceano, com o logotipo e as três
// barras que sobem uma vez sobre a grade de um gráfico (o momento autoral da entrada, PD-163), e o formulário no papel.
// No celular, só o formulário, com o logotipo em cima. Rodapé com os links dos termos e da política.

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
      <div className="flex min-w-0 flex-col px-4 py-10 sm:px-10 lg:py-12">
        <BrandWordmark className="h-5 self-center lg:hidden" />
        <div className="flex flex-1 flex-col items-center justify-center py-10">
          <div className="flex w-full max-w-sm flex-col gap-6">
            {antes}
            <h1 ref={tituloRef} tabIndex={-1} className={cn(TIPO.titulo, "outline-none")}>
              {titulo}
            </h1>
            {children}
          </div>
        </div>
        <LinksLegais />
      </div>
    </main>
  )
}

/**
 * O painel da marca (tela larga): o logotipo em branco no oceano e as três barras do símbolo, grandes, sobre as linhas de
 * grade de um gráfico. As barras crescem da base uma vez, em sequência (600 ms cada, 90 ms entre elas), e param. Com
 * movimento reduzido, já aparecem inteiras. Decorativo.
 */
function PainelDaMarca() {
  const base = 83.2 // o pé das barras no espaço do símbolo (y + altura)
  return (
    <aside aria-hidden className="relative hidden min-h-svh flex-col justify-between overflow-hidden bg-brand-ocean p-12 lg:flex">
      <BrandWordmark negative className="h-5 self-start" />
      <svg viewBox="0 0 100 100" className="w-[min(24rem,64%)] self-start overflow-visible">
        {[16.9, 36.65, 54.35].map((y) => (
          <line key={y} x1="-8" x2="108" y1={y} y2={y} className="stroke-white/10" strokeWidth="0.35" vectorEffect="non-scaling-stroke" />
        ))}
        <line x1="-8" x2="108" y1={base} y2={base} className="stroke-white/25" strokeWidth="1" vectorEffect="non-scaling-stroke" />
        {SYMBOL_BARS.map((b, i) => (
          <m.rect
            key={b.x}
            x={b.x}
            y={b.y}
            width={b.w}
            height={b.h}
            rx={b.w / 2}
            className={i === SYMBOL_BARS.length - 1 ? "fill-brand-aqua" : "fill-white"}
            style={{ transformBox: "fill-box", transformOrigin: "50% 100%" }}
            initial={{ scaleY: 0 }}
            animate={{ scaleY: 1 }}
            transition={{ duration: DURACAO.dado, ease: CURVA.chegada, delay: 0.15 + i * 0.09 }}
          />
        ))}
      </svg>
    </aside>
  )
}

function LinksLegais() {
  if (!URL_TERMOS && !URL_PRIVACIDADE) return null
  return (
    <nav aria-label="Termos" className="flex justify-center gap-6 text-xs text-muted-foreground lg:justify-start">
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
