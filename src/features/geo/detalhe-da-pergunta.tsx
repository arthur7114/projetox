import { Check } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { ColunaDaResposta } from "@/features/geo/resposta"
import { useFazerComAgente } from "@/features/geo/use-fazer-com-agente"
import { dataCurta, MOTORES, NOME_DA_OPORTUNIDADE, NOME_DO_GRUPO, type MonitorDeGeo, type Painel } from "@/lib/conta/geo"
import { cn } from "@/lib/utils"

// 17G.2 Detalhe da pergunta do GEO (PD-220): a resposta de cada IA lado a lado, a marca destacada e as fontes, o
// histórico das últimas coletas e as ações que levam a aparecer onde falta. Gaveta larga, aberta por `?pergunta=`.

export function DetalheDaPergunta({ dados, linha, fechar }: { dados: MonitorDeGeo; linha: Painel["perguntas"][number] | null; fechar: () => void }) {
  const fazer = useFazerComAgente(dados)
  const propria = dados.marcas.find((m) => m.tipo === "propria")?.id ?? null
  const motores = linha ? MOTORES.filter((m) => linha.motores[m]) : []
  const respondeu = motores.filter((m) => {
    const e = linha?.motores[m]?.estado
    return e === "aparece" || e === "nao_aparece"
  })
  const aparece = respondeu.filter((m) => linha?.motores[m]?.estado === "aparece").length
  // O concorrente que mais aparece nesta pergunta.
  const contagem = new Map<string, number>()
  for (const m of respondeu) for (const q of linha?.motores[m]?.quem ?? []) contagem.set(q, (contagem.get(q) ?? 0) + 1)
  const rival = [...contagem.entries()].sort((a, b) => b[1] - a[1])[0]
  const acoes = linha?.id ? dados.acoes.filter((a) => a.perguntas.includes(linha.id as string) && (a.estado === "a_fazer" || a.estado === "andamento")) : []

  return (
    <Sheet open={!!linha} onOpenChange={(v) => !v && fechar()}>
      <SheetContent side="right" className="w-full gap-0 overflow-y-auto data-[side=right]:w-full data-[side=right]:sm:max-w-[min(64rem,92vw)]">
        <SheetHeader className="gap-2 border-b p-5 pr-12">
          <SheetTitle className="text-base font-semibold text-pretty">{linha?.texto ?? "Pergunta"}</SheetTitle>
          <SheetDescription>
            {respondeu.length
              ? `Você em ${aparece} de ${respondeu.length} ${respondeu.length === 1 ? "IA" : "IAs"}${rival ? ` · ${rival[0]} em ${rival[1]} de ${respondeu.length}` : ""}`
              : "Nenhuma IA respondeu a esta pergunta nesta coleta."}
          </SheetDescription>
          {linha && linha.historico.length > 1 && (
            <ol className="flex flex-wrap items-center gap-1.5 pt-1" aria-label="Últimas coletas">
              {linha.historico.slice(-6).map((h) => (
                <li
                  key={h.rodada}
                  title={`Coleta de ${dataCurta(h.em)}: em ${h.aparece} de ${h.de} IAs`}
                  className={cn("inline-flex items-center gap-1 rounded-[5.2px] px-1.5 py-0.5 text-[11px]/[14px] tabular-nums", h.aparece > 0 ? "bg-good-subtle text-good" : "bg-muted text-muted-foreground")}
                >
                  {h.aparece > 0 && <Check aria-hidden className="size-3" strokeWidth={2.5} />}
                  {dataCurta(h.em)} · {h.aparece}/{h.de}
                </li>
              ))}
            </ol>
          )}
        </SheetHeader>
        {linha && (
          <div className="flex flex-col gap-6 p-5">
            {acoes.length > 0 && (
              <section aria-labelledby="acoes-da-pergunta" className="flex flex-col gap-2 rounded-xl bg-muted/40 p-4">
                <h3 id="acoes-da-pergunta" className="text-sm font-semibold">
                  Para aparecer aqui
                </h3>
                <ul className="flex flex-col gap-3">
                  {acoes.map((a) => (
                    <li key={a.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                      <span className="flex min-w-0 flex-col">
                        <span className="text-sm font-medium">{a.titulo}</span>
                        <span className="text-[13px]/[18px] text-muted-foreground">
                          {NOME_DO_GRUPO[a.grupo]} · oportunidade {NOME_DA_OPORTUNIDADE[a.oportunidade]}
                        </span>
                      </span>
                      <Button size="sm" variant="outline" onClick={() => void fazer(a)}>
                        Fazer com agente
                      </Button>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {motores.map((m) => {
                const c = linha.motores[m]
                return c ? <ColunaDaResposta key={m} motor={m} estado={c.estado} resposta={c.resposta} propria={propria} /> : null
              })}
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
  )
}
