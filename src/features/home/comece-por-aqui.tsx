import { CircleCheck, Circle, LoaderCircle } from "lucide-react"
import type { ReactNode } from "react"
import { Link } from "react-router"

import { useAskScreenContext } from "@/components/shell/ask-context"
import { buttonVariants } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Skeleton } from "@/components/ui/skeleton"
import { diaCurto, type Conexao } from "@/features/integrations/conexoes-dados"
import { useContextoDaEmpresa, useMetasReais, type ContextoDaEmpresa } from "@/lib/conta/dados"
import { vocabDe, type EmpresaReal } from "@/lib/conta/empresa-aberta"
import { useIa } from "@/lib/conta/ia"
import { diasEntre, hojeEmBrasilia } from "@/lib/conta/periodo"
import { cn } from "@/lib/utils"

// 01 Início sem dado da Meta Ads (PD-087): no lugar da lacuna seca, "Comece por aqui" com o estado real de cada passo
// (conexão, IA, metas, contexto da empresa), lido da API. Com a Meta Ads importando o histórico, o progresso dele. O
// passo que a pessoa não pode fazer pelo perfil (conectar a fonte e o contexto são do Administrador; a IA, de quem criou
// o espaço) diz a quem pedir, sem botão.
//
//   ┌ Comece por aqui ──────────────────────── 1 de 4 feitos ┐
//   │ ◌ Importando o histórico da Meta Ads                    │
//   │   Conta X: já até 12 mar · ▓▓▓▓▓▓░░░░ 58%               │
//   │ ✓ IA ligada                                    Ajustar  │
//   │ ○ Definir as metas do mês              [Definir metas]  │
//   │ ○ Contar sobre a empresa                   [Preencher]  │
//   └─────────────────────────────────────────────────────────┘
//   (Membro)  ○ Conectar a Meta Ads       Peça ao Administrador

type Estado = "feito" | "andando" | "falta"
type Passo = {
  id: string
  estado: Estado
  titulo: string
  texto: ReactNode
  acao: { rotulo: string; para: string } | null
  extra?: ReactNode
  /** Sem permissão pelo perfil: a quem pedir, no lugar do botão (e sem "Ajustar" depois de feito). */
  pedir?: string
  /** Onde ajustar o passo já feito. */
  ajustar?: string
}

const ROTULO_DO_ESTADO: Record<Estado, string> = { feito: "Feito", andando: "Em andamento", falta: "Falta" }

const PEDIR_AO_ADMIN = "Peça ao Administrador"
const CONTEXTO = "/settings?secao=context"
const IA = "/integrations?categoria=ia"

/** Contexto contado: público, ofertas ou objetivos (a descrição da criação da empresa sozinha não conta). */
const contextoContado = (c: ContextoDaEmpresa | null) => [c?.publico, c?.ofertas, c?.objetivos].some((v) => typeof v === "string" && v.trim() !== "")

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
  const admin = empresa.perfil === "administrador"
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
        acao: admin ? { rotulo: "Escolher a conta", para } : null,
        pedir: admin ? undefined : PEDIR_AO_ADMIN,
      }
    case "erro":
    case "autorizacao_expirada":
      return {
        id: "meta",
        estado: "falta",
        titulo: "Reconectar a Meta Ads",
        texto: c.estado === "erro" ? "A primeira sincronização falhou. Em Integrações aparece o motivo." : "A Meta Ads pediu nova autorização antes de terminar a importação.",
        acao: admin ? { rotulo: "Abrir Integrações", para } : null,
        pedir: admin ? undefined : PEDIR_AO_ADMIN,
      }
  }
  return {
    id: "meta",
    estado: "falta",
    titulo: "Conectar a Meta Ads",
    texto: "Início, Desempenho, Metas e Achados leem a conta de anúncios. A importação traz 13 meses de histórico.",
    acao: admin ? { rotulo: "Conectar a Meta Ads", para } : null,
    pedir: admin ? undefined : PEDIR_AO_ADMIN,
  }
}

export function ComecePorAqui({ empresa, conexao }: { empresa: EmpresaReal; conexao: Conexao | undefined }) {
  const ia = useIa(empresa.id)
  const metas = useMetasReais(empresa.id)
  const contexto = useContextoDaEmpresa(empresa.id)
  const v = vocabDe(empresa.vocabulario)
  const quantasMetas = metas.dados?.metas.length ?? 0
  const admin = empresa.perfil === "administrador"
  // A chave da IA é do espaço: quem conecta o OpenRouter é quem criou o espaço de trabalho (PD-088).
  const gerencia = empresa.espaco.gerencia

  const lista: Passo[] = [
    passoDaMeta(conexao, empresa),
    ia.dados?.ligada
      ? { id: "ia", estado: "feito", titulo: "IA ligada", texto: "Perguntar à IA, a leitura dos achados e os agentes do Marketing OS já respondem.", acao: null, ajustar: gerencia ? IA : undefined }
      : {
          id: "ia",
          estado: "falta",
          titulo: "Ligar a IA",
          texto: "Conecte o OpenRouter para conversar com a IA, mandar prints e pedir aos agentes.",
          acao: gerencia ? { rotulo: "Ligar a IA", para: IA } : null,
          pedir: gerencia ? undefined : "Peça a quem criou o espaço",
        },
    quantasMetas > 0
      ? { id: "metas", estado: "feito", titulo: quantasMetas === 1 ? "1 meta no mês" : `${quantasMetas} metas no mês`, texto: "O Início lê o ritmo do mês contra elas.", acao: null, ajustar: "/goals" }
      : { id: "metas", estado: "falta", titulo: "Definir as metas do mês", texto: `Orçamento, ${v.resultados} e ${v.custo}: o Início lê o ritmo do mês contra elas.`, acao: { rotulo: "Definir metas", para: "/goals" } },
    contextoContado(contexto.dados)
      ? { id: "contexto", estado: "feito", titulo: "Contexto da empresa preenchido", texto: "A IA e os agentes usam o público, as ofertas e os objetivos nas respostas.", acao: null, ajustar: admin ? CONTEXTO : undefined }
      : {
          id: "contexto",
          estado: "falta",
          titulo: "Contar sobre a empresa",
          texto: "Público, ofertas e objetivos: a IA e os agentes usam nas respostas.",
          acao: admin ? { rotulo: "Preencher", para: CONTEXTO } : null,
          pedir: admin ? undefined : PEDIR_AO_ADMIN,
        },
  ]
  // Até as três leituras responderem, nada de "falta" que vira "feito" na frente da pessoa.
  const pronto = [ia, metas, contexto].every((l) => l.dados !== null || l.erro !== null)
  const feitos = lista.filter((p) => p.estado === "feito").length

  // O Perguntar à IA lê esta tela, não a anterior.
  useAskScreenContext(
    "Início",
    pronto ? [`${empresa.nome} sem dado da Meta Ads`, ...lista.map((p) => `${p.titulo}: ${ROTULO_DO_ESTADO[p.estado].toLowerCase()}`)] : [`${empresa.nome} sem dado da Meta Ads`]
  )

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
              ) : p.pedir ? (
                <span className="text-xs text-muted-foreground">{p.pedir}</span>
              ) : p.estado === "feito" && p.ajustar ? (
                <Link to={p.ajustar} className="text-xs font-medium text-link underline-offset-4 hover:underline">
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
