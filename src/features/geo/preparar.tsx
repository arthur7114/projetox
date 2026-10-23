import { Check } from "lucide-react"
import type { ReactNode } from "react"
import { Link } from "react-router"

import { buttonVariants } from "@/components/ui/button"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { SITE_DO_MOTOR } from "@/features/geo/abas"
import type { ContextoDoGeo } from "@/features/geo/area"
import { Favicon } from "@/features/competitors/favicon"
import { dataCurta, MOTORES, NOME_DO_MOTOR } from "@/lib/conta/geo"
import { cn } from "@/lib/utils"
import { TIPO } from "@/styles/tipo"

// 17G.5 Preparar a primeira coleta (PD-220 · PD-222): sem pergunta ligada, a Visão geral vira a lista do que falta, com
// o estado de cada passo. A marca e o domínio vêm do dossiê e do Mercado, os concorrentes do Mercado; as perguntas a
// pessoa escolhe na aba Perguntas. Com a fonte parada, monta tudo do mesmo jeito: a coleta espera (PD-221).

export function Preparar({ empresa, dados, abrirConfigurar }: ContextoDoGeo) {
  const propria = dados.marcas.find((m) => m.tipo === "propria")
  const concorrentes = dados.marcas.filter((m) => m.tipo === "concorrente")
  const doMercado = concorrentes.filter((m) => m.doMercado).length
  const motores = dados.monitor.motores.length ? dados.monitor.motores : [...MOTORES]
  return (
    <Card className="gap-6 px-6 py-6">
      <div className="flex flex-col gap-1.5">
        <h2 className={TIPO.secao}>Preparar a primeira coleta</h2>
        <p className="max-w-[60ch] text-sm text-ink-2">
          Veja se o ChatGPT, o Gemini e o Google citam a {empresa.nome} quando o cliente pergunta.
        </p>
      </div>
      <ol className="flex flex-col divide-y divide-border rounded-xl ring-1 ring-foreground/10">
        <Passo
          n={1}
          feito={!!propria?.dominios.length}
          titulo="Sua marca"
          detalhe={propria ? `${propria.nome}${propria.dominios.length ? ` · ${propria.dominios.join(", ")}` : " · sem domínio"}` : empresa.nome}
          acao={
            <Button size="sm" variant="ghost" onClick={abrirConfigurar}>
              Editar
            </Button>
          }
        />
        <Passo
          n={2}
          feito={concorrentes.length > 0}
          titulo="Concorrentes"
          detalhe={concorrentes.length ? `${concorrentes.map((m) => m.nome).slice(0, 4).join(", ")}${concorrentes.length > 4 ? ` e mais ${concorrentes.length - 4}` : ""}${doMercado ? " · do Mercado" : ""}` : "Nenhum ainda. Os do Mercado entram sozinhos."}
          acao={
            <Button size="sm" variant="ghost" onClick={abrirConfigurar}>
              {concorrentes.length ? "Editar" : "Adicionar"}
            </Button>
          }
        />
        <Passo
          n={3}
          feito={false}
          titulo="Perguntas"
          detalhe={dados.perguntas.length ? `${dados.perguntas.length} guardadas, nenhuma ligada.` : "O que os clientes perguntam às IAs antes de comprar."}
          acao={
            <Link to="/geo/perguntas" className={cn(buttonVariants({ size: "sm" }))}>
              Escolher as perguntas
            </Link>
          }
        />
      </ol>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[13px]/[18px] text-muted-foreground">
        <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
          {motores.map((x) => (
            <span key={x} className="inline-flex items-center gap-1.5">
              <Favicon dominio={SITE_DO_MOTOR[x]} nome={NOME_DO_MOTOR[x]} className="size-3.5" />
              {NOME_DO_MOTOR[x]}
            </span>
          ))}
        </span>
        <span>
          {dados.coleta === "parada" && dados.fonteParada
            ? `A coleta está parada do nosso lado desde ${dataCurta(dados.fonteParada.desde)}; as perguntas entram assim que ela voltar.`
            : dados.coleta === "pendente"
              ? "A coleta liga quando a plataforma terminar de configurar a fonte."
              : "A primeira coleta leva até 1 hora. Avisamos no sino quando terminar."}
        </span>
      </div>
    </Card>
  )
}

function Passo({ n, feito, titulo, detalhe, acao }: { n: number; feito: boolean; titulo: string; detalhe: string; acao: ReactNode }) {
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3.5">
      <span
        aria-hidden
        className={cn("flex size-7 shrink-0 items-center justify-center rounded-full text-sm font-semibold tabular-nums", feito ? "bg-good-subtle text-good" : "bg-muted text-ink-2")}
      >
        {feito ? <Check className="size-4" strokeWidth={2.5} /> : n}
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-sm font-medium">
          {titulo}
          <span className="sr-only">{feito ? ": pronto" : ": falta"}</span>
        </span>
        <span className="truncate text-[13px]/[18px] text-muted-foreground">{detalhe}</span>
      </span>
      {acao}
    </li>
  )
}
