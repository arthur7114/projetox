import { Check } from "lucide-react"
import { useState } from "react"

import { ConversaNaTela } from "@/components/conversa/conversa-na-tela"
import { Button } from "@/components/ui/button"
import type { IdDaMeta } from "@/lib/conta/dados"
import { formatar, type DefinicaoDaMetrica } from "@/lib/conta/metricas"

// Metas por conversa (PD-150 · contrato 07): a pessoa diz o que quer alcançar no mês, ou pede sugestão, e a IA propõe as
// metas com o porquê; cada uma se aceita com um clique (ou todas). A IA nunca grava. Carrega sob demanda (AI Elements
// fora do bundle da tela).

type Proposta = { metrica: IdDaMeta; alvo: number; porque: string }

export default function MetasPorConversa({
  empresa,
  defs,
  moeda,
  disponiveis,
  onAceitar,
  onErro,
}: {
  empresa: string
  defs: Record<IdDaMeta, DefinicaoDaMetrica>
  moeda: string
  disponiveis: IdDaMeta[]
  /** Grava as metas aceitas (a API de Metas) e devolve se deu certo. */
  onAceitar: (metas: { metrica: IdDaMeta; alvo: number }[]) => Promise<boolean>
  onErro: (codigo: string | null) => void
}) {
  return (
    <ConversaNaTela
      api={`/api/empresas/${empresa}/metas/conversar`}
      id="conversa-das-metas"
      rotulo="Diga o que quer alcançar este mês"
      placeholder={"Ex.: quero 300 resultados gastando até R$ 3.000"}
      sugestoes={["sugira as metas pelo meu histórico", "quero gastar até R$ 3.000 este mês", "quero baixar o custo por resultado"]}
      onErro={onErro}
      rotuloDoAguardo="Pensando nas metas…"
      rodape="A IA propõe; a meta só entra quando você aceita."
      parte={(tipo, dado, ultima) =>
        tipo === "propostas" ? (
          <Propostas metas={((dado as { metas: Proposta[] }).metas ?? []).filter((m) => disponiveis.includes(m.metrica))} defs={defs} moeda={moeda} ativo={ultima} onAceitar={onAceitar} />
        ) : null
      }
    />
  )
}

function Propostas({ metas, defs, moeda, ativo, onAceitar }: { metas: Proposta[]; defs: Record<IdDaMeta, DefinicaoDaMetrica>; moeda: string; ativo: boolean; onAceitar: (m: { metrica: IdDaMeta; alvo: number }[]) => Promise<boolean> }) {
  const [aceitas, setAceitas] = useState<Set<IdDaMeta>>(new Set())
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState(false)
  const aceitar = async (ms: Proposta[]) => {
    setSalvando(true)
    setErro(false)
    const ok = await onAceitar(ms.map((m) => ({ metrica: m.metrica, alvo: m.alvo })))
    setSalvando(false)
    if (ok) setAceitas((a) => new Set([...a, ...ms.map((m) => m.metrica)]))
    else setErro(true)
  }
  const faltam = metas.filter((m) => !aceitas.has(m.metrica))
  if (!metas.length) return null
  return (
    <section aria-label="Metas propostas" className="mt-1 flex flex-col gap-3 rounded-xl bg-card px-4 py-3.5 text-sm shadow-e1 motion-safe:animate-in motion-safe:fade-in motion-safe:zoom-in-[0.98] motion-safe:duration-300">
      <ul className="flex flex-col divide-y divide-border/70">
        {metas.map((m) => {
          const d = defs[m.metrica]
          const nome = d.meta ?? d.rotulo
          return (
            <li key={m.metrica} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2.5 first:pt-0 last:pb-0">
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="flex flex-wrap items-baseline gap-x-2">
                  <span className="font-medium">{nome}</span>
                  <span className="font-semibold tabular-nums">{formatar(d.unidade, m.alvo, moeda)}</span>
                </span>
                <span className="text-[13px]/[18px] text-ink-2">{m.porque}</span>
              </span>
              {aceitas.has(m.metrica) ? (
                <span className="flex items-center gap-1 text-xs font-medium text-good">
                  <Check aria-hidden className="size-3.5" />
                  Aceita
                </span>
              ) : (
                ativo && (
                  <Button size="xs" variant="outline" disabled={salvando} onClick={() => void aceitar([m])} aria-label={`Aceitar a meta de ${nome}`}>
                    Aceitar
                  </Button>
                )
              )}
            </li>
          )
        })}
      </ul>
      {erro && (
        <p role="alert" className="text-xs text-destructive">
          Não foi possível salvar agora. Tente de novo.
        </p>
      )}
      {ativo && faltam.length > 1 && (
        <Button size="sm" className="self-start" disabled={salvando} onClick={() => void aceitar(faltam)}>
          {salvando ? "Salvando…" : `Aceitar as ${faltam.length} metas`}
        </Button>
      )}
    </section>
  )
}
