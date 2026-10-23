import { Check, Minus } from "lucide-react"
import { Fragment } from "react"

import { Skeleton } from "@/components/ui/skeleton"
import { SITE_DO_MOTOR } from "@/features/geo/abas"
import { Favicon } from "@/features/competitors/favicon"
import { NOME_DO_MOTOR, useRespostaDoGeo, type EstadoNaPergunta, type Motor } from "@/lib/conta/geo"
import { cn } from "@/lib/utils"

// O que uma IA respondeu (contrato 17G.2): a célula da lista (✓ cita · − não cita · sem IA), e a coluna do detalhe da
// pergunta, com as marcas citadas, o texto com a marca destacada e as fontes. A resposta real é a evidência mais forte
// do módulo: ela é lida, não resumida.

/** O estado de uma IA numa pergunta, na lista de perguntas. */
export function Celula({ estado, quem }: { estado: EstadoNaPergunta | null; quem: string[] }) {
  if (estado === null)
    return (
      <>
        <span aria-hidden className="block h-4 w-10 border-b-2 border-dashed border-brand-slate" />
        <span className="sr-only">Sem coleta ainda</span>
      </>
    )
  if (estado === "aparece")
    return (
      <span className="inline-flex items-center gap-1 font-medium text-good" title="Cita a sua marca">
        <span aria-hidden className="inline-flex size-4 items-center justify-center rounded-full bg-good-subtle">
          <Check className="size-3" strokeWidth={2.5} />
        </span>
        <span className="sr-only">Cita</span>
      </span>
    )
  if (estado === "nao_aparece")
    return (
      <span className="inline-flex items-center text-muted-foreground" title={quem.length ? `Cita ${quem.slice(0, 3).join(", ")}` : "Não cita nenhuma marca"}>
        <Minus aria-hidden className="size-4" />
        <span className="sr-only">Não cita</span>
      </span>
    )
  return <span className="text-xs text-muted-foreground">{estado === "sem_resposta" ? "sem IA" : estado === "erro" ? "falhou" : "…"}</span>
}

/** O texto da resposta, sem a marcação do markdown, com a marca da empresa destacada. */
export function TextoDaResposta({ texto, destaques }: { texto: string; destaques: string[] }) {
  const limpo = texto
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/^#{1,6}\s*/gm, "")
    .replace(/\*\*|__|`/g, "")
  const termos = destaques.filter((d) => d.length >= 2).sort((a, b) => b.length - a.length)
  const re = termos.length ? new RegExp(`(${termos.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`, "gi") : null
  return (
    <div className="flex flex-col gap-3 text-sm/6">
      {limpo
        .split(/\n{2,}/)
        .filter((b) => b.trim())
        .map((bloco, i) => (
          <p key={i} className="whitespace-pre-line">
            {re
              ? bloco.split(re).map((parte, j) =>
                  j % 2 === 1 ? (
                    <mark key={j} className="rounded-[3px] bg-primary-subtle px-0.5 font-medium text-primary-hover">
                      {parte}
                    </mark>
                  ) : (
                    <Fragment key={j}>{parte}</Fragment>
                  ),
                )
              : bloco}
          </p>
        ))}
    </div>
  )
}

/** Uma IA no detalhe da pergunta: o estado, as marcas citadas, o texto e as fontes. */
export function ColunaDaResposta({ motor, estado, resposta, propria }: { motor: Motor; estado: EstadoNaPergunta; resposta: string; propria: string | null }) {
  const legivel = estado === "aparece" || estado === "nao_aparece"
  const { dados: r, erro, carregando } = useRespostaDoGeo(legivel ? resposta : null)
  const daMarca = r?.mencoes.filter((m) => m.marca === propria).map((m) => m.nome) ?? []
  // Canal (WhatsApp, Instagram, ChatGPT…) não disputa o cliente: sai das marcas e fica numa linha à parte (PD-228).
  const marcas = r?.mencoes.filter((m) => m.tipo !== "canal") ?? []
  const canais = r?.mencoes.filter((m) => m.tipo === "canal") ?? []
  return (
    <section aria-label={NOME_DO_MOTOR[motor]} className="flex min-w-0 flex-col gap-3 rounded-xl bg-card p-4 ring-1 ring-foreground/10">
      <header className="flex items-center justify-between gap-2">
        <span className="flex min-w-0 items-center gap-2 text-sm font-medium">
          <Favicon dominio={SITE_DO_MOTOR[motor]} nome={NOME_DO_MOTOR[motor]} className="size-4" />
          <span className="truncate">{NOME_DO_MOTOR[motor]}</span>
        </span>
        <span className={cn("text-xs font-medium", estado === "aparece" ? "text-good" : "text-muted-foreground")}>
          {estado === "aparece" ? "Cita você" : estado === "nao_aparece" ? "Não cita você" : estado === "sem_resposta" ? "Sem IA nesta busca" : estado === "erro" ? "Falhou" : "Coletando"}
        </span>
      </header>
      {!legivel && <p className="text-sm text-muted-foreground">{estado === "sem_resposta" ? "O Google não mostrou resposta de IA para esta pergunta." : estado === "erro" ? "Esta IA não respondeu nesta coleta." : "A resposta ainda está chegando."}</p>}
      {legivel && erro && !r && <p className="text-sm text-bad">Não foi possível abrir a resposta.</p>}
      {legivel && carregando && !r && <Skeleton className="h-40" />}
      {r && (
        <>
          {marcas.length > 0 && (
            <ul className="flex flex-wrap gap-1.5" aria-label="Marcas citadas">
              {marcas.map((m) => (
                <li key={m.nome} className={cn("rounded-[5.2px] px-2 py-0.5 text-xs", m.marca === propria ? "bg-primary-subtle font-medium text-primary-hover" : "bg-muted text-ink-2")}>
                  {m.nome}
                  {m.recomendada && <span className="ml-1 text-good">· recomendada</span>}
                  {m.tom === "negativo" && <span className="ml-1 text-bad">· tom negativo</span>}
                </li>
              ))}
            </ul>
          )}
          {canais.length > 0 && <p className="text-xs text-muted-foreground">Também citados, sem concorrer: {canais.map((m) => m.nome).join(", ")}</p>}
          {r.texto ? <TextoDaResposta texto={r.texto} destaques={daMarca} /> : <p className="text-sm text-muted-foreground">A IA não respondeu a esta pergunta.</p>}
          {r.citacoes.length > 0 && (
            <div className="flex flex-col gap-1.5 border-t border-border pt-3">
              <h3 className="text-xs font-medium text-muted-foreground">Fontes</h3>
              <ul className="flex flex-col gap-1.5 text-[13px]/[18px]">
                {r.citacoes.slice(0, 8).map((c) => (
                  <li key={c.url}>
                    <a href={c.url} target="_blank" rel="noreferrer noopener" className="flex max-w-full items-center gap-2 hover:underline">
                      <Favicon dominio={c.dominio} />
                      <span className="truncate text-link">{c.titulo ?? c.dominio}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
    </section>
  )
}
