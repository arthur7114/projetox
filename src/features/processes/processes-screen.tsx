import { Check, Search, X } from "lucide-react"
import { useEffect, useRef } from "react"
import { Link, useSearchParams } from "react-router"

import { useLearn } from "@/app/use-learn"
import { ExplorerSubNav } from "@/components/domain/explorer-controls"
import { StatusNote } from "@/components/domain/status-note"
import { SUBNAV_ACTIVE, SUBNAV_ITEM } from "@/components/domain/subnav"
import { useAskScreenContext } from "@/components/shell/ask-context"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group"
import { CATEGORIAS_DE_MATERIAL, enderecoDoArquivo, materiais, tamanho, type Material } from "@/content/materiais"
import { contem, registrarDownload, useMateriaisBaixados } from "@/lib/conta/conteudo"
import { cn } from "@/lib/utils"

// 10 Processos (screen-contracts.md › 10 · PD-072 · PD-094): galeria de documentos para baixar, conteúdo do produto
// (`src/content/materiais.ts`, arquivos em `public/materiais/`). Busca e categoria na URL (o voltar do navegador mantém
// o recorte); `?item=` destaca o documento (é para onde levam /playbooks/:id e o "Para aprofundar"). O "baixado" é da
// pessoa, no banco.
export function ProcessesScreen() {
  const { lastChange, avisar, clearLastChange } = useLearn()
  const { dados, recarregar } = useMateriaisBaixados()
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
  useAskScreenContext("Processos", [resumo, ...CATEGORIAS_DE_MATERIAL.map((c) => `${c.rotulo}: ${materiais.filter((m) => m.categoria === c.rotulo).length}`)])

  const lista = materiais.filter((m) => (!categoria || m.categoria === categoria.rotulo) && contem(`${m.titulo} ${m.descricao} ${m.categoria}`, q))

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

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <header className="relative flex flex-col gap-4">
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
          <div className="flex flex-col gap-1">
            <h1 className="font-display text-2xl font-semibold">Processos</h1>
            <p className="text-sm text-muted-foreground">{resumo}</p>
          </div>
          <InputGroup className="h-8 w-full bg-card sm:max-w-xs">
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
        </div>
        <ExplorerSubNav label="Categoria">
          <button type="button" onClick={() => setParam("categoria", null)} aria-pressed={!categoria} className={!categoria ? SUBNAV_ACTIVE : SUBNAV_ITEM}>
            Todos
          </button>
          {CATEGORIAS_DE_MATERIAL.map((c) => (
            <button key={c.id} type="button" onClick={() => setParam("categoria", c.id)} aria-pressed={categoria?.id === c.id} className={categoria?.id === c.id ? SUBNAV_ACTIVE : SUBNAV_ITEM}>
              {c.rotulo}
            </button>
          ))}
        </ExplorerSubNav>
        <StatusNote message={lastChange} />
      </header>

      {lista.length === 0 ? (
        // Vazio de busca é texto no canvas: tracejado fica para lacuna de dado (PD-046).
        <div className="flex flex-col items-start gap-2 text-sm">
          <span>
            Nenhum documento{q && ` com “${q}”`}
            {categoria && ` em ${categoria.rotulo}`}.
          </span>
          <Button variant="outline" size="xs" onClick={() => setParams({}, { replace: true })}>
            Limpar filtros
          </Button>
        </div>
      ) : (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {lista.map((m) => (
            <li key={m.id}>
              <Documento m={m} destaque={m.id === item} baixado={baixados.has(m.id)} onBaixar={() => void baixou(m)} />
            </li>
          ))}
        </ul>
      )}

      <p className="text-xs text-muted-foreground">
        Precisa de ajuda para aplicar?{" "}
        <Link to="/services" className="font-medium text-foreground underline-offset-2 hover:underline">
          Ver Serviços
        </Link>
      </p>
    </div>
  )
}

/** Cartão do documento (DESIGN.md › Documento): título, para que serve, meta e Baixar, que é um link de download. */
function Documento({ m, destaque, baixado, onBaixar }: { m: Material; destaque: boolean; baixado: boolean; onBaixar: () => void }) {
  const ref = useRef<HTMLDivElement>(null)
  // `?item=` rola até o documento e o destaca: é o destino de /playbooks/:id e do "Para aprofundar".
  useEffect(() => {
    if (destaque) ref.current?.scrollIntoView({ block: "center" })
  }, [destaque])
  return (
    <Card ref={ref} id={`documento-${m.id}`} size="sm" className={cn("h-full gap-0 py-0 transition-shadow", destaque && "ring-2 ring-primary")}>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <h2 className="font-heading text-base leading-snug font-semibold tracking-tight">{m.titulo}</h2>
        <p className="line-clamp-3 text-sm text-muted-foreground">{m.descricao}</p>
        <p className={cn("text-xs", baixado ? "text-emerald-700" : "text-muted-foreground")}>
          {baixado ? (
            <span className="inline-flex items-center gap-1">
              <Check aria-hidden className="size-3.5" />
              Baixado · {m.formato}, {tamanho(m.bytes)}
            </span>
          ) : (
            `${m.categoria} · ${m.formato}, ${tamanho(m.bytes)}`
          )}
        </p>
        <div className="mt-auto flex flex-wrap items-center gap-2 pt-2">
          <a href={enderecoDoArquivo(m)} download={m.arquivo} onClick={onBaixar} aria-label={`Baixar ${m.titulo}, ${m.formato}`} className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>
            {baixado ? "Baixar de novo" : "Baixar"}
          </a>
          {m.agente && (
            <Link to={`/agents/${m.agente.id}?material=${m.id}`} aria-label={`Aplicar ${m.titulo} com o ${m.agente.nome}`} className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}>
              Aplicar com agente
            </Link>
          )}
        </div>
      </div>
    </Card>
  )
}
