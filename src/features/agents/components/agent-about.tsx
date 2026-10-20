import type { ReactNode } from "react"
import { Link } from "react-router"

import type { AgenteNaTela } from "@/lib/conta/agentes"
import { diaEMes } from "@/lib/conta/mercado"

/** Uma etapa de Entrada → Processo → Saída: rótulo à esquerda, conteúdo à direita (Geist · PD-076), sem marcador desenhado. */
function Etapa({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-1 gap-1.5 border-t py-3 first:border-t-0 first:pt-0 @sm:grid-cols-[5.5rem_minmax(0,1fr)] @sm:gap-3">
      <dt className="text-sm font-medium">{titulo}</dt>
      <dd className="min-w-0 text-sm text-muted-foreground">{children}</dd>
    </div>
  )
}

/**
 * O agente por dentro (PD-058 · PRD § 21): quando usar, Entrada → Processo → Saída e o contexto que ele lê (o dossiê ·
 * PD-144), sem custo (PD-131). Entrada mostra o que a pessoa
 * informa e o que o agente lê sozinho da empresa. O texto vem do catálogo do servidor, no vocabulário da empresa (PD-048).
 */
export function AgentAbout({ agente, empresa, atualizadoEm }: { agente: AgenteNaTela; empresa: string; atualizadoEm: string | null }) {
  return (
    <dl className="@container flex flex-col" aria-label="Como o agente trabalha">
      <Etapa titulo="Quando usar">{agente.resolve}</Etapa>
      <Etapa titulo="Para quem">{agente.paraQuem}</Etapa>
      <Etapa titulo="Entrada">
        <ul className="flex list-disc flex-col gap-0.5 pl-4 text-foreground marker:text-muted-foreground">
          {agente.oQuePedir.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
        <p className="mt-1.5">Lê sozinho: {agente.leSozinho}.</p>
      </Etapa>
      <Etapa titulo="Processo">{agente.processo}.</Etapa>
      <Etapa titulo="Saída">
        <ul className="flex list-disc flex-col gap-0.5 pl-4 text-foreground marker:text-muted-foreground">
          {agente.saida.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
      </Etapa>
      <Etapa titulo="Entrega">
        <span className="text-foreground">{agente.entrega}.</span>
      </Etapa>
      <Etapa titulo="Contexto">
        {atualizadoEm ? `O dossiê da ${empresa}, atualizado em ${diaEMes(atualizadoEm.slice(0, 10))}.` : `A ${empresa} ainda não tem dossiê.`}{" "}
        <Link to="/settings?secao=context" className="font-medium text-link underline-offset-2 hover:underline">
          {atualizadoEm ? "Ver o dossiê" : "Montar o dossiê"}
        </Link>
      </Etapa>
    </dl>
  )
}
