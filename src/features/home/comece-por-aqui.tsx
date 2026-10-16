import { CircleCheck, Circle, LoaderCircle } from "lucide-react"
import type { ReactNode } from "react"
import { Link } from "react-router"

import { buttonVariants } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Skeleton } from "@/components/ui/skeleton"
import { diaCurto, type Conexao } from "@/features/integrations/conexoes-dados"
import { useMetasReais, usePrimeirosPassos } from "@/lib/conta/dados"
import { vocabDe, type EmpresaReal } from "@/lib/conta/empresa-aberta"
import { useIa } from "@/lib/conta/ia"
import { diasEntre, hojeEmBrasilia } from "@/lib/conta/periodo"
import { cn } from "@/lib/utils"

// 01 Início sem dado da Meta Ads (PD-087): no lugar da lacuna seca, "Comece por aqui" com o estado real de cada passo
// (conexão, IA, metas, contexto da empresa), lido da API. Com a Meta Ads importando o histórico, o progresso dele.
//
//   ┌ Comece por aqui ──────────────────────── 1 de 4 feitos ┐
//   │ ◌ Importando o histórico da Meta Ads                    │
//   │   Conta X: já até 12 mar · ▓▓▓▓▓▓░░░░ 58%               │
//   │ ✓ IA ligada                                    Ajustar  │
//   │ ○ Definir as metas do mês              [Definir metas]  │
//   │ ○ Contar sobre a empresa                   [Preencher]  │
//   └─────────────────────────────────────────────────────────┘

type Estado = "feito" | "andando" | "falta"
type Passo = { id: string; estado: Estado; titulo: string; texto: ReactNode; acao: { rotulo: string; para: string } | null; extra?: ReactNode }

const ROTULO_DO_ESTADO: Record<Estado, string> = { feito: "Feito", andando: "Em andamento", falta: "Falta" }

/** Quanto do histórico já chegou: dias importados ÷ dias do começo do histórico até hoje. */
function progressoDaImportacao(c: Conexao): number | null {
  if (!c.historicoDesde) return null
  const total = diasEntre(c.historicoDesde, hojeEmBrasilia())
  if (total <= 0) return null
  const feitos = c.sincronizadaAte ? diasEntre(c.historicoDesde, c.sincronizadaAte) : 0
  return Math.max(0, Math.min(100, Math.round((feitos / total) * 100)))
}

function passoDaMeta(c: Conexao | undefined, empresa: EmpresaReal): Passo {
  const para = "/integrations?categoria=midia"
  switch (c?.estado) {
    case "primeira_sincronizacao": {
      const pct = progressoDaImportacao(c)
      return {
        id: "meta",
        estado: "andando",
        titulo: "Importando o histórico da Meta Ads",
        texto: `${c.contaNome ?? "A conta"}${c.sincronizadaAte ? `: já até ${diaCurto(c.sincronizadaAte)}` : ""}. Os números aparecem aqui quando terminar.`,
        acao: null,
        extra: pct !== null && <Progress value={pct} aria-label={`Histórico importado: ${pct}%`} className="max-w-sm" />,
      }
    }
    case "autorizada":
      return {
        id: "meta",
        estado: "falta",
        titulo: "Escolher a conta de anúncios",
        texto: `A Meta Ads está autorizada. Falta escolher qual conta é da ${empresa.nome}.`,
        acao: { rotulo: "Escolher a conta", para },
      }
    case "erro":
    case "autorizacao_expirada":
      return {
        id: "meta",
        estado: "falta",
        titulo: "Reconectar a Meta Ads",
        texto: c.estado === "erro" ? "A primeira sincronização falhou. Em Integrações aparece o motivo." : "A Meta Ads pediu nova autorização antes de terminar a importação.",
        acao: { rotulo: "Abrir Integrações", para },
      }
  }
  return {
    id: "meta",
    estado: "falta",
    titulo: "Conectar a Meta Ads",
    texto: "Início, Desempenho, Metas e Achados leem a conta de anúncios. A importação traz 13 meses de histórico.",
    acao: { rotulo: "Conectar a Meta Ads", para },
  }
}

export function ComecePorAqui({ empresa, conexao }: { empresa: EmpresaReal; conexao: Conexao | undefined }) {
  const ia = useIa(empresa.id)
  const metas = useMetasReais(empresa.id)
  const passos = usePrimeirosPassos(empresa.id)
  const v = vocabDe(empresa.vocabulario)
  const quantasMetas = metas.dados?.metas.length ?? 0

  const lista: Passo[] = [
    passoDaMeta(conexao, empresa),
    ia.dados?.ligada
      ? { id: "ia", estado: "feito", titulo: "IA ligada", texto: "Perguntar à IA, a leitura dos achados e os agentes do Marketing OS já respondem.", acao: null }
      : { id: "ia", estado: "falta", titulo: "Ligar a IA", texto: "Conecte o OpenRouter para conversar com a IA, mandar prints e pedir aos agentes.", acao: { rotulo: "Ligar a IA", para: "/integrations?categoria=ia" } },
    quantasMetas > 0
      ? { id: "metas", estado: "feito", titulo: quantasMetas === 1 ? "1 meta no mês" : `${quantasMetas} metas no mês`, texto: "O Início lê o ritmo do mês contra elas.", acao: null }
      : { id: "metas", estado: "falta", titulo: "Definir as metas do mês", texto: `Orçamento, ${v.resultados} e ${v.custo}: o Início lê o ritmo do mês contra elas.`, acao: { rotulo: "Definir metas", para: "/goals" } },
    passos.dados?.contexto
      ? { id: "contexto", estado: "feito", titulo: "Contexto da empresa preenchido", texto: "A IA e os agentes usam o público, as ofertas e os objetivos nas respostas.", acao: null }
      : { id: "contexto", estado: "falta", titulo: "Contar sobre a empresa", texto: "Público, ofertas e objetivos: a IA e os agentes usam nas respostas.", acao: { rotulo: "Preencher", para: "/settings?secao=contexto" } },
  ]
  // Até as três leituras responderem, nada de "falta" que vira "feito" na frente da pessoa.
  const pronto = [ia, metas, passos].every((l) => l.dados !== null || l.erro !== null)
  const feitos = lista.filter((p) => p.estado === "feito").length

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="font-display text-2xl font-semibold">Início</h1>
        <p className="text-sm text-muted-foreground">
          {conexao?.estado === "primeira_sincronizacao" ? `A ${empresa.nome} está quase pronta: a Meta Ads está importando o histórico.` : `A ${empresa.nome} ainda não tem dado de mídia. Quatro passos para começar.`}
        </p>
      </header>
      <Card>
        <CardHeader className="flex flex-row flex-wrap items-baseline justify-between gap-2">
          <CardTitle className="text-base font-semibold">Comece por aqui</CardTitle>
          {pronto && (
            <span className="text-xs text-muted-foreground tabular-nums">
              {feitos} de {lista.length} feitos
            </span>
          )}
        </CardHeader>
        <CardContent>
          {pronto ? (
            <ListaDePassos lista={lista} />
          ) : (
            <div className="flex flex-col gap-4" aria-busy>
              {lista.map((p) => (
                <Skeleton key={p.id} className="h-10 w-full" />
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

/** Onde ajustar um passo já feito. */
const AJUSTES: Record<string, string> = { ia: "/integrations?categoria=ia", metas: "/goals", contexto: "/settings?secao=contexto" }

/** Os passos em ordem; o primeiro que falta tem o botão principal. */
function ListaDePassos({ lista }: { lista: Passo[] }) {
  const primeiro = lista.find((p) => p.acao)?.id
  return (
    <ol className="flex flex-col divide-y divide-border/70">
      {lista.map((p) => (
        <li key={p.id} className="flex items-start gap-3 py-4 first:pt-0 last:pb-0">
          <MarcaDoPasso estado={p.estado} />
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
              <span className={cn("text-sm font-medium", p.estado === "feito" && "text-muted-foreground")}>{p.titulo}</span>
              {p.acao ? (
                <Link to={p.acao.para} className={cn(buttonVariants({ variant: p.id === primeiro ? "default" : "outline", size: "sm" }))}>
                  {p.acao.rotulo}
                </Link>
              ) : p.estado === "feito" && AJUSTES[p.id] ? (
                <Link to={AJUSTES[p.id]} className="text-xs font-medium text-link underline-offset-4 hover:underline">
                  Ajustar
                </Link>
              ) : null}
            </div>
            <p className="text-sm text-muted-foreground">{p.texto}</p>
            {p.extra}
          </div>
        </li>
      ))}
    </ol>
  )
}

function MarcaDoPasso({ estado }: { estado: Estado }) {
  const Icone = estado === "feito" ? CircleCheck : estado === "andando" ? LoaderCircle : Circle
  return (
    <span role="img" aria-label={ROTULO_DO_ESTADO[estado]} className="mt-0.5 inline-flex shrink-0">
      <Icone aria-hidden className={cn("size-4", estado === "feito" ? "text-emerald-600" : estado === "andando" ? "animate-spin text-primary motion-reduce:animate-none" : "text-muted-foreground")} />
    </span>
  )
}
