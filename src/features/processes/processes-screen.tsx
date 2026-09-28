import { Check, Download, Search, X } from "lucide-react"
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
import { cn } from "@/lib/utils"
import { findAgent } from "@/mocks/agents"
import { MATERIAL_CATEGORIES, materials, materialUrl, type Material } from "@/mocks/materials"

const semAcento = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")

// 10 Processos (screen-contracts.md › 09/10 · PD-072): galeria de documentos para baixar, no lugar de Playbooks e
// Ferramentas. Busca e categoria na URL (o voltar do navegador mantém o recorte); `?item=` destaca o documento
// (é para onde levam /playbooks/:id e o "Para aprofundar"). O arquivo é de verdade, em `public/materiais/`, e o
// "baixado" é da pessoa (PD-042).
export function ProcessesScreen() {
  const { downloadedOf, markDownloaded, lastChange, clearLastChange } = useLearn()
  const [params, setParams] = useSearchParams()
  const q = params.get("q") ?? ""
  const categoria = MATERIAL_CATEGORIES.find((c) => c.id === params.get("categoria")) ?? null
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

  const baixados = materials.filter((m) => downloadedOf(m.id)).length
  const resumo = `${materials.length} documentos${baixados > 0 ? ` · ${baixados} ${baixados === 1 ? "baixado" : "baixados"} por você` : ""}`
  useAskScreenContext("Processos", [resumo, ...MATERIAL_CATEGORIES.map((c) => `${c.label}: ${materials.filter((m) => m.category === c.label).length}`)])

  const termo = semAcento(q.trim())
  const lista = materials.filter((m) => (!categoria || m.category === categoria.label) && (!termo || semAcento(`${m.title} ${m.description} ${m.category}`).includes(termo)))

  useEffect(() => {
    if (!lastChange) return
    const t = setTimeout(clearLastChange, 4000)
    return () => clearTimeout(t)
  }, [lastChange, clearLastChange])

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <header className="relative flex flex-col gap-4">
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
          <div className="flex flex-col gap-1">
            <h1 className="font-heading text-3xl font-semibold tracking-tight">Processos</h1>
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
          {MATERIAL_CATEGORIES.map((c) => (
            <button key={c.id} type="button" onClick={() => setParam("categoria", c.id)} aria-pressed={categoria?.id === c.id} className={categoria?.id === c.id ? SUBNAV_ACTIVE : SUBNAV_ITEM}>
              {c.label}
            </button>
          ))}
        </ExplorerSubNav>
        <StatusNote message={lastChange} />
      </header>

      {lista.length === 0 ? (
        // Vazio de busca é texto no canvas: tracejado fica para lacuna de dado (PD-046).
        <div className="flex flex-col items-start gap-2 text-sm">
          <span>Nenhum documento com “{q}”{categoria && ` em ${categoria.label}`}.</span>
          <Button variant="outline" size="xs" onClick={() => setParams({}, { replace: true })}>
            Limpar filtros
          </Button>
        </div>
      ) : (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {lista.map((m) => (
            <li key={m.id}>
              <DocumentCard m={m} destaque={m.id === item} baixado={downloadedOf(m.id)} onBaixar={() => markDownloaded(m.id)} />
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
function DocumentCard({ m, destaque, baixado, onBaixar }: { m: Material; destaque: boolean; baixado: boolean; onBaixar: () => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const agente = findAgent(m.agent)
  // `?item=` rola até o documento e o destaca: é o destino de /playbooks/:id e do "Para aprofundar".
  useEffect(() => {
    if (destaque) ref.current?.scrollIntoView({ block: "center" })
  }, [destaque])
  return (
    <Card ref={ref} id={`documento-${m.id}`} size="sm" className={cn("h-full gap-0 py-0 transition-shadow", destaque && "ring-2 ring-primary")}>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <h2 className="font-heading text-base leading-snug font-semibold tracking-tight">{m.title}</h2>
        <p className="line-clamp-3 text-sm text-muted-foreground">{m.description}</p>
        <p className={cn("text-xs", baixado ? "text-emerald-700" : "text-muted-foreground")}>
          {baixado ? (
            <span className="inline-flex items-center gap-1">
              <Check aria-hidden className="size-3.5" />
              Baixado · {m.format}, {m.size}
            </span>
          ) : (
            `${m.category} · ${m.format}, ${m.size}`
          )}
        </p>
        <div className="mt-auto flex flex-wrap items-center gap-2 pt-2">
          <a href={materialUrl(m)} download={m.file} onClick={onBaixar} aria-label={`Baixar ${m.title}, ${m.format}`} className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>
            <Download data-icon="inline-start" />
            {baixado ? "Baixar de novo" : "Baixar"}
          </a>
          {agente && (
            <Link to={`/agents/${agente.id}?material=${m.id}`} aria-label={`Aplicar ${m.title} com ${agente.name}`} className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}>
              Aplicar com {agente.shortName.toLowerCase()}
            </Link>
          )}
        </div>
      </div>
    </Card>
  )
}
