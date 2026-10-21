import { Check, Search, X } from "lucide-react"
import { useEffect, useRef } from "react"
import { useSearchParams } from "react-router"

import { useLearn } from "@/app/use-learn"
import { AplicarComAgente } from "@/components/domain/aplicar-com-agente"
import { EstadoVazio } from "@/components/domain/estado-vazio"
import { StatusNote } from "@/components/domain/status-note"
import { Cascata, ItemEmCascata } from "@/components/movimento/cascata"
import { useAskScreenContext } from "@/components/shell/ask-context"
import { CabecalhoDaPagina } from "@/components/shell/cabecalho-da-pagina"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { CATEGORIAS_DE_MATERIAL, enderecoDoArquivo, materiais, tamanho, type Material } from "@/content/materiais"
import { useCatalogoDeAgentes, type CatalogoDeAgentes } from "@/lib/conta/agentes"
import { contem, registrarDownload, useMateriaisBaixados } from "@/lib/conta/conteudo"
import { empresaAberta } from "@/lib/conta/empresa-aberta"
import { cn } from "@/lib/utils"
import { TIPO } from "@/styles/tipo"

// 10 Conhecimento, era Processos (screen-contracts.md › 10 · PD-072 · PD-094 · PD-181): galeria de documentos para
// baixar, conteúdo do produto (`src/content/materiais.ts`, arquivos em `public/materiais/`). Em "Todos" e sem busca, os
// documentos vêm em seções por categoria, cada uma com a contagem; com categoria ou busca, uma grade só. Busca e categoria
// na URL (o voltar do navegador mantém o recorte); `?item=` destaca o documento (é para onde levam /playbooks/:id e o
// "Para aprofundar"). O "baixado" é da pessoa, no banco.

const GRADE = "grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3"

/** O que cada categoria reúne, na linha embaixo do título da seção. */
const SOBRE_A_CATEGORIA: Record<string, string> = {
  playbooks: "O passo a passo de cada rotina de mídia, do plano à reunião de resultados.",
  modelos: "Documentos prontos para preencher e adaptar.",
  planilhas: "Contas prontas para a verba, o funil e as UTMs.",
  ferramentas: "A lista de 150 ferramentas e a calculadora de investimento pela meta.",
  cargos: "O que faz cada cargo de marketing, quando contratar e como avaliar.",
}

export function ProcessesScreen() {
  const { lastChange, avisar, clearLastChange } = useLearn()
  const { dados, recarregar } = useMateriaisBaixados()
  // O catálogo da empresa diz se o agente do documento roda nela (PD-142).
  const { dados: catalogo } = useCatalogoDeAgentes(empresaAberta?.id)
  const [params, setParams] = useSearchParams()
  const q = params.get("q") ?? ""
  const categoria = CATEGORIAS_DE_MATERIAL.find((c) => c.id === params.get("categoria")) ?? null
  const item = params.get("item")
  const setParam = (k: string, v: string | null) =>
    setParams(
      (p) => {
        const n = new URLSearchParams(p)
        if (v) n.set(k, v)
        else n.delete(k)
        n.delete("item")
        return n
      },
      { replace: true }
    )

  const baixados = new Set((dados?.baixados ?? []).map((b) => b.material))
  const quantosBaixados = materiais.filter((m) => baixados.has(m.id)).length
  const resumo = `${materiais.length} documentos${quantosBaixados > 0 ? ` · ${quantosBaixados} ${quantosBaixados === 1 ? "baixado" : "baixados"} por você` : ""}`
  useAskScreenContext("Conhecimento", [resumo, ...CATEGORIAS_DE_MATERIAL.map((c) => `${c.rotulo}: ${materiais.filter((m) => m.categoria === c.rotulo).length}`)])

  const lista = materiais.filter((m) => (!categoria || m.categoria === categoria.rotulo) && contem(`${m.titulo} ${m.descricao} ${m.categoria}`, q))
  const emSecoes = !categoria && !q

  useEffect(() => {
    if (!lastChange) return
    const t = setTimeout(clearLastChange, 4000)
    return () => clearTimeout(t)
  }, [lastChange, clearLastChange])

  const baixou = async (m: Material) => {
    avisar(`Documento baixado: ${m.titulo}`)
    const r = await registrarDownload(m.id)
    if (r.ok) await recarregar()
  }

  const documento = (m: Material, i: number) => (
    <ItemEmCascata key={m.id} i={i} className="h-full" role="listitem">
      <Documento m={m} destaque={m.id === item} baixado={baixados.has(m.id)} onBaixar={() => void baixou(m)} catalogo={catalogo} />
    </ItemEmCascata>
  )

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8">
      <div className="relative flex flex-col gap-4">
        <CabecalhoDaPagina
          titulo="Conhecimento"
          resumo={resumo}
          acoes={
            <InputGroup className="h-8 w-56 bg-card sm:w-72">
                <InputGroupAddon>
                  <Search aria-hidden />
                </InputGroupAddon>
                <InputGroupInput type="search" value={q} onChange={(e) => setParam("q", e.target.value || null)} placeholder="Buscar documento" aria-label="Buscar documento" />
                {q && (
                  <InputGroupAddon align="inline-end">
                    <InputGroupButton size="icon-xs" onClick={() => setParam("q", null)} aria-label="Limpar busca">
                      <X />
                    </InputGroupButton>
                  </InputGroupAddon>
                )}
              </InputGroup>
          }
          abas={
            <Tabs value={categoria?.id ?? "todos"} onValueChange={(v) => setParam("categoria", v === "todos" ? null : String(v))}>
              <TabsList aria-label="Categoria">
                {[{ id: "todos", rotulo: "Todos" }, ...CATEGORIAS_DE_MATERIAL].map((c) => (
                  <TabsTrigger key={c.id} value={c.id}>
                    {c.rotulo}
                    <span className={cn(TIPO.rotulo, "text-muted-foreground tabular-nums")}>{c.id === "todos" ? materiais.length : materiais.filter((m) => m.categoria === c.rotulo).length}</span>
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
          }
        />
        <StatusNote message={lastChange} />
      </div>

      {/* Uma cascata só para a tela: a entrada anima uma vez, e trocar de categoria ou buscar não repete (PD-163). */}
      <Cascata>
        {lista.length === 0 ? (
          // Vazio de busca (direção visual › 3.9): as barras em névoa, o que não achou e limpar. Sem tracejado (PD-046).
          <EstadoVazio
            titulo={`Nenhum documento${q ? ` com “${q}”` : ""}${categoria ? ` em ${categoria.rotulo}` : ""}`}
            forma="grade"
            acao={
              <Button variant="outline" size="sm" onClick={() => setParams({}, { replace: true })}>
                Limpar filtros
              </Button>
            }
          >
            Busque pelo assunto, como campanha, funil, UTM ou o nome de um cargo.
          </EstadoVazio>
        ) : emSecoes ? (
          <div className="flex flex-col gap-8">
            {CATEGORIAS_DE_MATERIAL.map((c) => {
              const daCategoria = lista.filter((m) => m.categoria === c.rotulo)
              if (!daCategoria.length) return null
              const antes = lista.findIndex((m) => m.categoria === c.rotulo)
              return (
                <section key={c.id} aria-labelledby={`categoria-${c.id}`} className="flex flex-col gap-3">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                    <div className="flex flex-col gap-0.5">
                      <h2 id={`categoria-${c.id}`} className={TIPO.secao}>
                        {c.rotulo} <span className={cn(TIPO.secundario, "font-normal text-muted-foreground tabular-nums")}>{daCategoria.length}</span>
                      </h2>
                      <p className={cn(TIPO.secundario, "text-muted-foreground")}>{SOBRE_A_CATEGORIA[c.id]}</p>
                    </div>
                    {daCategoria.length > 3 && (
                      <button type="button" onClick={() => setParam("categoria", c.id)} className={cn(TIPO.secundario, "font-medium text-link underline-offset-4 hover:underline")}>
                        Ver só {c.rotulo.toLowerCase()}
                      </button>
                    )}
                  </div>
                  <div role="list" className={GRADE}>
                    {daCategoria.map((m, i) => documento(m, antes + i))}
                  </div>
                </section>
              )
            })}
          </div>
        ) : (
          <div role="list" className={GRADE}>
            {lista.map((m, i) => documento(m, i))}
          </div>
        )}
      </Cascata>
    </div>
  )
}

/** Cartão do documento (DESIGN.md › Documento): formato, título, para que serve, meta e Baixar, que é um link de download. */
function Documento({ m, destaque, baixado, onBaixar, catalogo }: { m: Material; destaque: boolean; baixado: boolean; onBaixar: () => void; catalogo: CatalogoDeAgentes | null }) {
  const ref = useRef<HTMLDivElement>(null)
  // `?item=` rola até o documento e o destaca: é o destino de /playbooks/:id e do "Para aprofundar".
  useEffect(() => {
    if (destaque) ref.current?.scrollIntoView({ block: "center" })
  }, [destaque])
  return (
    <Card
      ref={ref}
      id={`documento-${m.id}`}
      size="sm"
      className={cn("h-full gap-0 py-0 shadow-e1 ring-0 transition-shadow duration-(--dur-2) hover:shadow-e2", destaque && "ring-2 ring-primary")}
    >
      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex items-center justify-between gap-3">
          <span className={cn(TIPO.rotulo, "rounded-md bg-muted px-1.5 py-0.5 text-ink-2")}>{m.formato}</span>
          {baixado && (
            <span className={cn(TIPO.meta, "inline-flex items-center gap-1 text-good")}>
              <Check aria-hidden className="size-3.5" />
              Baixado
            </span>
          )}
        </div>
        <h3 className={cn(TIPO.secao, "leading-snug")}>{m.titulo}</h3>
        <p className={cn(TIPO.secundario, "line-clamp-3 text-muted-foreground")}>{m.descricao}</p>
      </div>
      <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-border/70 px-4 py-3">
        <a href={enderecoDoArquivo(m)} download={m.arquivo} onClick={onBaixar} aria-label={`Baixar ${m.titulo}, ${m.formato}`} className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>
          {baixado ? "Baixar de novo" : "Baixar"}
        </a>
        {m.agente && <AplicarComAgente material={m} agente={m.agente} catalogo={catalogo} />}
        <span className={cn(TIPO.meta, "ml-auto text-muted-foreground tabular-nums")}>{tamanho(m.bytes)}</span>
      </div>
    </Card>
  )
}
