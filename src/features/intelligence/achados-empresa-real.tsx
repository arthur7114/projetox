import { ChevronDown, ChevronRight, MoreHorizontal } from "lucide-react"
import { useEffect, useState } from "react"
import { Link } from "react-router"

import { FalhaDeLeitura, TelaQueNaoCarregou } from "@/components/domain/falha-de-leitura"
import { Panel } from "@/components/domain/panel"
import { StatusNote } from "@/components/domain/status-note"
import { useAskScreenContext } from "@/components/shell/ask-context"
import { EmpresaSemFonte, FaixaDaFonte } from "@/components/shell/empresa-sem-fonte"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Skeleton } from "@/components/ui/skeleton"
import { temDado, useConexoes, type Conexao } from "@/features/integrations/conexoes-dados"
import { emOrdem, ROTULO_DO_GRUPO } from "@/features/intelligence/achado-texto"
import { AchadoLinha } from "@/features/intelligence/components/achado-linha"
import { triarAchado, useAchadosReais, type Achado } from "@/lib/conta/dados"
import { diaCurto, hojeEmBrasilia, somarDias } from "@/lib/conta/periodo"
import type { EmpresaReal } from "@/lib/conta/empresa-aberta"

// 04 Achados (Q80 A · Q82 A · PD-083 · PD-087): o que as regras encontraram na Meta Ads, por prioridade (Precisa de ação ·
// Para saber · Oportunidades), com a triagem (adiar 7 dias · resolver · reabrir). Detecção e dado na lista; a leitura da
// IA fica no detalhe. Achados mora fora do menu, abaixo do Início: a trilha leva de volta.

type Filtro = "abertos" | "acompanhamento" | "adiados" | "resolvidos"
const FILTROS: Record<Filtro, string> = { abertos: "Abertos", acompanhamento: "Em acompanhamento", adiados: "Adiados", resolvidos: "Resolvidos nos últimos 30 dias" }
const NO_FILTRO: Record<Filtro, (a: Achado) => boolean> = {
  abertos: (a) => a.estado === "aberto" || a.estado === "visto" || a.estado === "decidido",
  acompanhamento: (a) => a.estado === "decidido",
  adiados: (a) => a.estado === "adiado",
  resolvidos: (a) => a.estado === "resolvido",
}
const GRUPOS = ["action", "know", "opportunity"] as const

export function AchadosDaEmpresaReal({ empresa }: { empresa: EmpresaReal }) {
  const { dados: fontes, erro, recarregar } = useConexoes(empresa.id)
  const conexao = fontes?.conexoes.find((c) => c.fonte === "meta_ads")
  if (!fontes) return erro ? <TelaQueNaoCarregou titulo="Achados" oque="as fontes da empresa" tentar={recarregar} /> : <Skeleton className="h-64 w-full" />
  if (!temDado(conexao)) return <EmpresaSemFonte empresa={empresa} />
  return <Achados empresa={empresa} conexao={conexao} />
}

function Achados({ empresa, conexao }: { empresa: EmpresaReal; conexao: Conexao }) {
  const { dados, erro, recarregar } = useAchadosReais(empresa.id)
  const [filtro, setFiltro] = useState<Filtro>("abertos")
  const [nota, setNota] = useState<{ texto: string; desfazer?: () => void } | null>(null)
  const moeda = conexao.moeda ?? "BRL"
  const todos = dados?.achados ?? []
  const vistos = emOrdem(todos.filter(NO_FILTRO[filtro]))
  const abertos = todos.filter(NO_FILTRO.abertos)
  const altas = abertos.filter((a) => a.severidade === "high" && a.grupo === "action").length

  useAskScreenContext("Achados", [`${abertos.length} abertos`, ...emOrdem(abertos).slice(0, 5).map((a) => a.titulo)])

  useEffect(() => {
    if (!nota) return
    const t = window.setTimeout(() => setNota(null), 8000)
    return () => window.clearTimeout(t)
  }, [nota])

  const triar = async (a: Achado, acao: "adiar" | "resolver" | "reabrir") => {
    const r = await triarAchado(a.id, acao)
    await recarregar()
    if (!r.ok) return setNota({ texto: r.erro === "ja_aberto" ? "Este achado já voltou a abrir." : "Não foi possível agora. Tente de novo." })
    const desfazer = acao === "reabrir" ? undefined : () => void triarAchado(a.id, "reabrir").then(() => recarregar()).then(() => setNota(null))
    setNota({ texto: acao === "adiar" ? `Adiado até ${diaCurto(somarDias(hojeEmBrasilia(), 7))}.` : acao === "resolver" ? "Achado resolvido." : "Achado reaberto.", desfazer })
  }

  const resumo = !dados ? "" : abertos.length === 0 ? "Nada precisa de atenção." : `${abertos.length} ${abertos.length === 1 ? "aberto" : "abertos"}${altas ? ` · ${altas} ${altas === 1 ? "alta" : "altas"}` : ""}`

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <header className="relative flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
        <div className="flex flex-col gap-1">
          <nav aria-label="Trilha" className="flex items-center gap-1 text-xs text-muted-foreground">
            <Link to="/" className="rounded-sm outline-none hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring">
              Início
            </Link>
            <ChevronRight aria-hidden className="size-3" />
            <span aria-current="page" className="text-foreground">
              Achados
            </span>
          </nav>
          <h1 className="font-display text-2xl font-semibold">Achados</h1>
          <p className="text-sm text-muted-foreground">{resumo}</p>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button variant="outline" size="sm" aria-label={`Status: ${FILTROS[filtro]}`} />}>
            {FILTROS[filtro]}
            <ChevronDown data-icon="inline-end" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuRadioGroup value={filtro} onValueChange={(v) => setFiltro(v as Filtro)}>
              {(Object.keys(FILTROS) as Filtro[]).map((f) => (
                <DropdownMenuRadioItem key={f} value={f} closeOnClick>
                  {FILTROS[f]}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>
        <StatusNote message={nota?.texto} action={nota?.desfazer ? { label: "Desfazer", onClick: nota.desfazer } : null} />
      </header>
      <FaixaDaFonte empresa={empresa} conexao={conexao} />

      {!dados ? (
        erro ? <FalhaDeLeitura oque="os achados" erro={erro} tentar={recarregar} /> : <Skeleton className="h-48 w-full" />
      ) : vistos.length === 0 ? (
        <p className="rounded-xl border bg-card px-4 py-6 text-sm text-muted-foreground">
          {filtro === "abertos" ? "Nada fora do esperado na Meta Ads. As regras rodam a cada sincronização." : `Nenhum achado em ${FILTROS[filtro].toLowerCase()}.`}
        </p>
      ) : (
        GRUPOS.map((g) => {
          const doGrupo = vistos.filter((a) => a.grupo === g)
          if (doGrupo.length === 0) return null
          return (
            <Panel key={g} title={ROTULO_DO_GRUPO[g]} titleId={`grupo-${g}`} meta={String(doGrupo.length)}>
              <ul className="flex flex-col divide-y divide-border/70">
                {doGrupo.map((a) => (
                  <AchadoLinha
                    key={a.id}
                    a={a}
                    vocabulario={empresa.vocabulario}
                    moeda={moeda}
                    nota={
                      a.estado === "decidido" && a.decisao ? (
                        <span className="text-xs text-muted-foreground">Em acompanhamento · verificar em {diaCurto(a.decisao.verificarEm)}</span>
                      ) : a.estado === "adiado" && a.adiadoAte ? (
                        <span className="text-xs text-muted-foreground">Adiado até {diaCurto(a.adiadoAte)}</span>
                      ) : a.ocorrencias > 1 ? (
                        <span className="text-xs text-muted-foreground">{a.ocorrencias}ª vez em 30 dias</span>
                      ) : null
                    }
                    acoes={
                      <DropdownMenu>
                        <DropdownMenuTrigger render={<Button variant="ghost" size="icon-xs" aria-label={`Ações: ${a.titulo}`} />}>
                          <MoreHorizontal />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          {a.estado === "resolvido" ? (
                            <DropdownMenuItem onClick={() => void triar(a, "reabrir")}>Reabrir</DropdownMenuItem>
                          ) : (
                            <>
                              {a.estado !== "adiado" && <DropdownMenuItem onClick={() => void triar(a, "adiar")}>Adiar 7 dias</DropdownMenuItem>}
                              <DropdownMenuItem onClick={() => void triar(a, "resolver")}>Resolver</DropdownMenuItem>
                            </>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    }
                  />
                ))}
              </ul>
            </Panel>
          )
        })
      )}
    </div>
  )
}
