import { Circle, CircleAlert, CircleCheck, CircleDashed } from "lucide-react"
import type { ReactNode } from "react"
import { Link } from "react-router"

import { useAskScreenContext } from "@/components/shell/ask-context"
import { buttonVariants } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Skeleton } from "@/components/ui/skeleton"
import { useConexoes, type ConexoesDaEmpresa } from "@/features/integrations/conexoes-dados"
import { useEquipeReal, type EquipeReal } from "@/features/settings/equipe-real-dados"
import { useMetasReais, type MetasDaEmpresa } from "@/lib/conta/dados"
import { CAMPOS, CONFIGURAR_A_IA, ESSENCIAIS, contextoPreenchido, nomeDoModelo, useContextoDaEmpresa, useIaDoEspaco, type ContextoDaEmpresa, type IaDoEspaco } from "@/lib/conta/empresa"
import { vocabDe, type EmpresaReal, type ResultVocab } from "@/lib/conta/empresa-aberta"
import { cn } from "@/lib/utils"

// 11 Configuração inicial › Comece por aqui (PD-087): depois de criar a empresa, o que falta para usar de verdade, cada
// passo com o estado lido do banco (nada marcado à mão). A lista não bloqueia nada: cada linha leva ao lugar onde o passo
// se resolve, e quem não tem o perfil para resolver vê a quem pedir.

type Estado = "feito" | "andamento" | "atencao" | "falta"
type Passo = { id: string; titulo: string; estado: Estado | null; texto: string; acao?: { rotulo: string; para: string } | null; pedir?: string }

const ROTULO: Record<Estado, string> = { feito: "Feito", andamento: "Em andamento", atencao: "Precisa de atenção", falta: "A fazer" }

const lista = new Intl.ListFormat("pt-BR", { style: "long", type: "conjunction" })

function Marca({ estado }: { estado: Estado }) {
  const classe = "mt-0.5 size-5 shrink-0"
  if (estado === "feito") return <CircleCheck aria-hidden className={cn(classe, "text-emerald-700")} />
  if (estado === "atencao") return <CircleAlert aria-hidden className={cn(classe, "text-destructive")} />
  if (estado === "andamento") return <CircleDashed aria-hidden className={cn(classe, "text-primary")} />
  return <Circle aria-hidden className={cn(classe, "text-muted-foreground/70")} />
}

function Linha({ p }: { p: Passo }) {
  let fim: ReactNode = null
  if (p.estado && p.estado !== "feito") {
    if (p.acao)
      fim = (
        <Link to={p.acao.para} className={cn(buttonVariants({ variant: p.estado === "atencao" ? "default" : "outline", size: "sm" }), "justify-self-start sm:justify-self-end")}>
          {p.acao.rotulo}
        </Link>
      )
    else if (p.pedir) fim = <span className="text-xs text-muted-foreground sm:text-right">{p.pedir}</span>
  }
  return (
    <li className="grid grid-cols-[1.25rem_minmax(0,1fr)] gap-x-4 gap-y-3 py-4 first:pt-0 last:pb-0 sm:grid-cols-[1.25rem_minmax(0,1fr)_auto] sm:items-center">
      {p.estado ? <Marca estado={p.estado} /> : <Skeleton className="mt-0.5 size-5 rounded-full" />}
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className={cn("text-sm font-semibold tracking-tight", p.estado === "feito" && "text-muted-foreground")}>
          {p.titulo}
          {p.estado && <span className="sr-only">, {ROTULO[p.estado]}</span>}
        </span>
        {p.estado ? <span className="text-sm text-muted-foreground">{p.texto}</span> : <Skeleton className="mt-1 h-3.5 w-56" />}
      </span>
      {fim && <span className="col-start-2 sm:col-start-3">{fim}</span>}
    </li>
  )
}

const PEDIR_ADMIN = "Peça a um Administrador da empresa."
const MIDIA = "/integrations?categoria=midia"
const SEM_LEITURA = "Não foi possível ler agora. Recarregue a página para tentar de novo."

/** Um passo ainda sem leitura (`estado` nulo) ou que não pôde ser lido. */
const lendo = (id: string, titulo: string, erro: string | null): Passo => (erro ? { id, titulo, estado: "falta", texto: SEM_LEITURA } : { id, titulo, estado: null, texto: "" })

/** 1 · Meta Ads, pelo estado da conexão (PD-043); sem as chaves da Meta no ambiente, Integrações mostra "Em breve". */
function passoDaMeta(fontes: ConexoesDaEmpresa | null, erro: string | null, admin: boolean): Passo {
  const base = { id: "meta", titulo: "Conectar a Meta Ads" }
  if (!fontes) return lendo(base.id, base.titulo, erro)
  const meta = fontes.conexoes.find((c) => c.fonte === "meta_ads")
  const conta = meta?.contaNome ?? "a conta de anúncios"
  const abrir = (rotulo: string) => (admin ? { rotulo, para: MIDIA } : null)
  if (!meta || meta.estado === "desconectada") {
    if (!fontes.disponiveis.includes("meta_ads"))
      return { ...base, estado: "falta", texto: "A conexão com a Meta Ads ainda não foi ativada neste ambiente. Integrações mostra quando estiver pronta.", acao: { rotulo: "Ver Integrações", para: MIDIA } }
    return { ...base, estado: "falta", texto: "Autorize com a sua conta da Meta e escolha a conta de anúncios desta empresa.", acao: abrir("Conectar"), pedir: PEDIR_ADMIN }
  }
  switch (meta.estado) {
    case "autorizada":
      return { ...base, estado: "andamento", texto: "Autorizada. Falta escolher a conta de anúncios desta empresa.", acao: abrir("Escolher conta"), pedir: PEDIR_ADMIN }
    case "primeira_sincronizacao":
      return { ...base, estado: "andamento", texto: `Importando o histórico de ${conta}. Os números aparecem ao fim da importação.` }
    case "ativa":
      return { ...base, estado: "feito", texto: `${conta} conectada e sincronizando de hora em hora.` }
    case "erro":
      return { ...base, estado: "atencao", texto: `A sincronização de ${conta} falhou.`, acao: abrir("Ver o erro"), pedir: PEDIR_ADMIN }
    default:
      return { ...base, estado: "atencao", texto: `A autorização de ${conta} expirou.`, acao: abrir("Reconectar"), pedir: PEDIR_ADMIN }
  }
}

/** 2 · IA do espaço (PD-088): ligada com a chave do espaço ou com a da plataforma. */
function passoDaIa(ia: IaDoEspaco | null, erro: string | null): Passo {
  const base = { id: "ia", titulo: "Ligar a IA" }
  if (!ia) return lendo(base.id, base.titulo, erro)
  if (ia.ligada) return { ...base, estado: "feito", texto: `Ligada com ${nomeDoModelo(ia, ia.modelo)}.` }
  return {
    ...base,
    estado: "falta",
    texto: "Conecte o OpenRouter para o Perguntar à IA e os agentes do Marketing OS responderem.",
    acao: ia.gerencia ? { rotulo: "Conectar o OpenRouter", para: CONFIGURAR_A_IA } : null,
    pedir: "Peça a quem gerencia o espaço de trabalho.",
  }
}

/** 3 · Contexto da empresa: público, ofertas e objetivos, o que os agentes leem antes da entrega (`contextoPreenchido`). */
function passoDoContexto(contexto: ContextoDaEmpresa | null, erro: string | null, admin: boolean): Passo {
  const base = { id: "contexto", titulo: "Contar sobre a empresa" }
  if (!contexto) return lendo(base.id, base.titulo, erro)
  if (contextoPreenchido(contexto)) return { ...base, estado: "feito", texto: "Público, ofertas e objetivos preenchidos. Os agentes do Marketing OS usam isso nas entregas." }
  const faltam = ESSENCIAIS.filter((f) => !contexto[f]?.trim())
  const nomes = faltam.map((f) => CAMPOS.find((c) => c.id === f)?.rotulo.toLowerCase() ?? f)
  return {
    ...base,
    estado: faltam.length < ESSENCIAIS.length ? "andamento" : "falta",
    texto: `Falta${faltam.length > 1 ? "m" : ""} ${lista.format(nomes)}. Os agentes do Marketing OS usam o contexto nas entregas.`,
    acao: admin ? { rotulo: "Preencher", para: "/settings?secao=context" } : null,
    pedir: PEDIR_ADMIN,
  }
}

/** 4 · Metas do mês: qualquer pessoa da empresa define (Metas). */
function passoDasMetas(metas: MetasDaEmpresa | null, erro: string | null, vocab: ResultVocab): Passo {
  const base = { id: "metas", titulo: "Definir as metas do mês" }
  if (!metas) return lendo(base.id, base.titulo, erro)
  const n = metas.metas.length
  if (n > 0) return { ...base, estado: "feito", texto: `${n} ${n === 1 ? "meta definida" : "metas definidas"} para este mês.` }
  return { ...base, estado: "falta", texto: `Orçamento, ${vocab.resultados} e ${vocab.custo} do mês: os achados comparam o ritmo com elas.`, acao: { rotulo: "Definir metas", para: "/goals" } }
}

/** 5 · Equipe: alguém além de quem criou, ou um convite pendente. */
function passoDaEquipe(equipe: EquipeReal | null, erro: boolean, admin: boolean, empresa: string): Passo {
  const base = { id: "equipe", titulo: "Convidar alguém" }
  if (!equipe) return lendo(base.id, base.titulo, erro ? "erro" : null)
  const outros = equipe.membros.filter((m) => !m.voce).length
  const pendentes = equipe.convites.filter((c) => !c.vencido)
  if (outros > 0) return { ...base, estado: "feito", texto: `${outros + 1} pessoas na equipe da ${empresa}.` }
  if (pendentes.length > 0)
    return {
      ...base,
      estado: "andamento",
      texto: `Convite enviado para ${pendentes[0].email}${pendentes.length > 1 ? ` e mais ${pendentes.length - 1}` : ""}. Aguardando o aceite.`,
      acao: admin ? { rotulo: "Ver convites", para: "/settings?secao=users" } : null,
    }
  return { ...base, estado: "falta", texto: "Chame quem opera a mídia ou acompanha os resultados com você.", acao: admin ? { rotulo: "Convidar", para: "/settings?secao=users" } : null, pedir: PEDIR_ADMIN }
}

export function ComecePorAqui({ empresa }: { empresa: EmpresaReal }) {
  const admin = empresa.perfil === "administrador"
  const fontes = useConexoes(empresa.id)
  const ia = useIaDoEspaco(empresa.espaco.id)
  const contexto = useContextoDaEmpresa(empresa.id)
  const metas = useMetasReais(empresa.id)
  const equipe = useEquipeReal(empresa.id)

  const passos = [
    passoDaMeta(fontes.dados, fontes.erro ? "erro" : null, admin),
    passoDaIa(ia.dados, ia.erro),
    passoDoContexto(contexto.dados, contexto.erro, admin),
    passoDasMetas(metas.dados, metas.erro, vocabDe(empresa.vocabulario)),
    passoDaEquipe(equipe.equipe, equipe.erro, admin, empresa.nome),
  ]
  const feitos = passos.filter((p) => p.estado === "feito").length
  const carregando = passos.some((p) => p.estado === null)
  const tudo = feitos === passos.length
  useAskScreenContext("Comece por aqui", passos.map((p) => `${p.titulo}: ${p.estado ? ROTULO[p.estado] : "carregando"}`))

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 py-6">
      <header className="flex flex-col gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="font-display text-2xl font-semibold">Comece por aqui</h1>
          <p className="text-sm text-muted-foreground">
            {tudo ? `Tudo pronto na ${empresa.nome}.` : `O que falta para usar a ${empresa.nome} de verdade.`}{" "}
            {!carregando && (
              <span className="text-foreground">
                {feitos} de {passos.length} feitos.
              </span>
            )}
          </p>
        </div>
        <Progress value={carregando ? 0 : feitos} max={passos.length} aria-label="Passos feitos" aria-valuetext={`${feitos} de ${passos.length}`} className="max-w-xs gap-0 [&_[data-slot=progress-track]]:h-1.5" />
      </header>

      <Card className="[--card-spacing:--spacing(6)]">
        <CardContent>
          <ul className="divide-y divide-border/70" aria-busy={carregando}>
            {passos.map((p) => (
              <Linha key={p.id} p={p} />
            ))}
          </ul>
        </CardContent>
      </Card>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <Link to="/" className={cn(buttonVariants({ variant: tudo ? "default" : "ghost", size: "sm" }))}>
          Ir para o Início
        </Link>
        <p className="text-xs text-muted-foreground">A lista volta pelo botão Comece por aqui, em Configurações.</p>
      </div>
    </div>
  )
}
