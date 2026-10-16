import { Search, Star } from "lucide-react"
import { useMemo, useState } from "react"
import { Link, useSearchParams } from "react-router"

import { useAskScreenContext } from "@/components/shell/ask-context"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { AvisoDaIa } from "@/features/agents/components/aviso-da-ia"
import { Topo } from "@/features/agents/components/topo"
import { useMarketingOs } from "@/features/agents/use-marketing-os"
import { CATEGORIAS, chipsDoContexto, contextoDaUrl, creditosEm, paramsDoContexto, temContexto, useNomesDoContexto, type AgenteNaTela, type CategoriaDeAgente } from "@/lib/conta/agentes"
import { cn } from "@/lib/utils"

// 06 Nova conversa (PD-090): o catálogo de agentes é a tela de começar. Busca pelo nome ou pelo problema, filtro por
// categoria e favoritos (deste navegador); cada cartão diz o que o agente faz, o custo da entrega e o que falta nesta
// empresa (GA4, loja; sem a Meta Ads, o agente lê o print). Escolher abre a conversa vazia com os starters e o campo
// pronto; o contexto que veio na URL (campanha, achado, material) segue junto.

type Filtro = "todos" | CategoriaDeAgente

/** Busca sem acento: "orcamento" acha "orçamento". */
const sem = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()

const FALTA: Record<string, string> = { ga4: "Precisa de GA4", loja: "Precisa de loja" }

export function NovaConversa() {
  const { empresa, catalogo, erroDoCatalogo, ia, favoritos, alternarFavorito } = useMarketingOs()
  const [params] = useSearchParams()
  const [busca, setBusca] = useState("")
  const [filtro, setFiltro] = useState<Filtro>("todos")
  const [soFavoritos, setSoFavoritos] = useState(false)

  const contexto = useNomesDoContexto(empresa.id, contextoDaUrl(params))
  const sufixo = paramsDoContexto(contexto)

  const agentes = useMemo(() => {
    const termo = sem(busca.trim())
    return (catalogo?.agentes ?? []).filter(
      (a) =>
        (filtro === "todos" || a.categoria === filtro) &&
        (!soFavoritos || favoritos.includes(a.id)) &&
        (!termo || [a.nome, a.resumo, a.resolve, a.descricao, a.area, a.rotulo].some((s) => sem(s).includes(termo))),
    )
  }, [catalogo, busca, filtro, soFavoritos, favoritos])

  useAskScreenContext("Marketing OS", catalogo ? [`${catalogo.agentes.length} agentes`, ...(ia ? [`Saldo de créditos de IA: ${ia.saldo}`] : [])] : undefined)

  return (
    <>
      <Topo>
        <span className="truncate text-sm font-medium">Marketing OS</span>
      </Topo>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex w-full max-w-5xl flex-col gap-5 px-4 py-6 sm:px-6 sm:py-8">
          <div className="flex flex-col gap-1">
            <h1 className="font-display text-2xl font-semibold">Nova conversa</h1>
            <p className="text-sm text-pretty text-muted-foreground">Escolha o agente. Pedir e responder às perguntas dele não gastam; a entrega mostra o custo antes de gerar.</p>
          </div>

          {temContexto(contexto) && (
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <span className="text-muted-foreground">A conversa leva</span>
              {chipsDoContexto(contexto).map((c) => (
                <span key={c.chave} className="rounded-md bg-muted px-1.5 py-0.5">
                  {c.texto}
                </span>
              ))}
            </div>
          )}

          {ia && !ia.ligada && <AvisoDaIa empresa={empresa} />}

          <div className="flex flex-col gap-3">
            <div className="relative">
              <Search aria-hidden className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input type="search" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar agente ou problema" aria-label="Buscar agente" className="bg-background pl-8" />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              {/* Os quatro filtros somam ~420px: abaixo disso a fileira rola na horizontal, em vez de estourar a página. */}
              <div className="max-w-full overflow-x-auto">
                <Tabs value={filtro} onValueChange={(v) => setFiltro(v as Filtro)}>
                  <TabsList aria-label="Categoria">
                    <TabsTrigger value="todos">Todos</TabsTrigger>
                    {CATEGORIAS.map((c) => (
                      <TabsTrigger key={c} value={c}>
                        {c}
                      </TabsTrigger>
                    ))}
                  </TabsList>
                </Tabs>
              </div>
              <Button variant={soFavoritos ? "secondary" : "outline"} size="sm" aria-pressed={soFavoritos} onClick={() => setSoFavoritos(!soFavoritos)}>
                <Star data-icon="inline-start" className={cn(soFavoritos && "fill-current")} />
                Favoritos
              </Button>
            </div>
          </div>

          {!catalogo ? (
            erroDoCatalogo ? (
              <p className="text-sm text-muted-foreground">Não foi possível carregar os agentes. Recarregue a página.</p>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3" aria-busy="true" aria-label="Carregando os agentes">
                {Array.from({ length: 6 }, (_, i) => (
                  <Skeleton key={i} className="h-28 rounded-xl" />
                ))}
              </div>
            )
          ) : agentes.length === 0 ? (
            <div className="flex flex-col items-start gap-2 py-6 text-sm text-muted-foreground">
              {soFavoritos && favoritos.length === 0 ? "Nenhum agente favorito ainda. Toque na estrela de um agente para guardar aqui." : "Nenhum agente para esta busca."}
              <Button variant="outline" size="sm" onClick={() => (setBusca(""), setFiltro("todos"), setSoFavoritos(false))}>
                Limpar filtros
              </Button>
            </div>
          ) : (
            <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3" aria-label={`${agentes.length} agentes`}>
              {agentes.map((a) => (
                <Cartao key={a.id} a={a} para={`/agents/${a.id}${sufixo ? `?${sufixo}` : ""}`} favorito={favoritos.includes(a.id)} onFavorito={() => alternarFavorito(a.id)} />
              ))}
            </ul>
          )}
        </div>
      </div>
    </>
  )
}

/** O cartão do agente: o link cobre o cartão inteiro e a estrela fica por cima, como botão próprio. */
function Cartao({ a, para, favorito, onFavorito }: { a: AgenteNaTela; para: string; favorito: boolean; onFavorito: () => void }) {
  const falta = a.precisa ? FALTA[a.precisa] : a.semNumero ? "Sem CRM: modelo sem número" : a.semMidia ? "Sem Meta Ads: lê o print" : null
  return (
    <li className="group relative flex min-h-28 flex-col gap-1 rounded-xl border bg-card p-4 pr-10 transition-colors hover:border-foreground/20 has-focus-visible:ring-2 has-focus-visible:ring-ring">
      <Link to={para} className="text-sm font-semibold outline-none after:absolute after:inset-0 after:rounded-xl">
        {a.nome}
      </Link>
      <p className="line-clamp-2 text-sm text-muted-foreground">{a.resumo}</p>
      <p className="mt-auto pt-1 text-xs text-muted-foreground tabular-nums">
        {creditosEm(a.custo)}
        {falta && <span className={cn(a.precisa && "text-foreground")}> · {falta}</span>}
      </p>
      <Button variant="ghost" size="icon-xs" onClick={onFavorito} aria-pressed={favorito} aria-label={favorito ? `Tirar ${a.nome} dos favoritos` : `Favoritar ${a.nome}`} className="absolute top-3 right-3 z-10 text-muted-foreground">
        <Star className={cn(favorito && "fill-current text-foreground")} />
      </Button>
    </li>
  )
}
