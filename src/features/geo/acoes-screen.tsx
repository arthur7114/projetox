import { MoreHorizontal } from "lucide-react"
import { useState } from "react"
import { Link } from "react-router"

import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { comColeta } from "@/features/geo/abas"
import { AreaDoGeo, type ContextoDoGeo } from "@/features/geo/area"
import { useFazerComAgente } from "@/features/geo/use-fazer-com-agente"
import { ControleSegmentado } from "@/features/performance/components/controle-segmentado"
import { empresaAberta } from "@/lib/conta/empresa-aberta"
import { dataCurta, emOrdemDeAcao, mudarAcao, NOME_DA_OPORTUNIDADE, NOME_DO_GRUPO, textoDoErro, type Acao, type EstadoDaAcao } from "@/lib/conta/geo"
import { cn } from "@/lib/utils"

// 17G.4 Ações do Monitor de GEO/AEO (PD-224): a fila do que fazer para aparecer mais, com estado. Cada coleta propõe
// (pela IA do espaço ou pela regra), sem repetir a ação que já existe; a pessoa faz com o agente, marca como feita ou
// descarta, com Desfazer. "Pedir à The Growth" fica de fora por decisão do Arthur (22/10).

export function AcoesDoGeoScreen() {
  return empresaAberta ? <AreaDoGeo empresa={empresaAberta}>{(c) => <AbaAcoes {...c} />}</AreaDoGeo> : null
}

type Vista = "abertas" | "andamento" | "feita" | "descartada"
const NA_VISTA: Record<Vista, EstadoDaAcao[]> = { abertas: ["a_fazer"], andamento: ["andamento"], feita: ["feita"], descartada: ["descartada"] }
const TOM_DA_OPORTUNIDADE: Record<Acao["oportunidade"], string> = { alta: "bg-primary-subtle text-primary-hover", media: "bg-muted text-ink-2", baixa: "bg-muted text-muted-foreground" }

function AbaAcoes({ dados, recarregar, avisar, coleta }: ContextoDoGeo) {
  const [vista, setVista] = useState<Vista>(() => (dados.acoes.some((a) => a.estado === "a_fazer") || !dados.acoes.some((a) => a.estado === "andamento") ? "abertas" : "andamento"))
  const fazer = useFazerComAgente(dados)
  const conta = (v: Vista) => dados.acoes.filter((a) => NA_VISTA[v].includes(a.estado)).length
  const lista = emOrdemDeAcao(dados.acoes.filter((a) => NA_VISTA[vista].includes(a.estado)))
  const textoDaPergunta = new Map(dados.perguntas.map((q) => [q.id, q.texto]))

  const mudar = async (a: Acao, estado: EstadoDaAcao, texto: string) => {
    const r = await mudarAcao(a.id, estado)
    if (!r.ok) avisar(textoDoErro(r.erro))
    else
      avisar(texto, async () => {
        await mudarAcao(a.id, a.estado)
        await recarregar()
      })
    await recarregar()
  }

  return (
    <section aria-labelledby="acoes" className="flex flex-col gap-4">
      <h2 id="acoes" className="sr-only">
        Ações
      </h2>
      <ControleSegmentado
        rotulo="Estado das ações"
        valor={vista}
        aoMudar={setVista}
        opcoes={[
          { id: "abertas", rotulo: `A fazer ${conta("abertas")}` },
          { id: "andamento", rotulo: `Em andamento ${conta("andamento")}` },
          { id: "feita", rotulo: `Feitas ${conta("feita")}` },
          { id: "descartada", rotulo: `Descartadas ${conta("descartada")}` },
        ]}
      />
      {lista.length === 0 ? (
        <Card className="px-5 py-6">
          <p className="text-sm text-muted-foreground">
            {dados.acoes.length === 0
              ? dados.painel
                ? "Nada a fazer nesta coleta."
                : "As ações chegam com a primeira coleta: cada uma diz o que fazer para aparecer onde hoje aparece um concorrente."
              : vista === "abertas"
                ? "Nenhuma ação a fazer. A próxima coleta pode trazer outras."
                : vista === "andamento"
                  ? "Nenhuma ação em andamento."
                  : vista === "feita"
                    ? "Nenhuma ação feita ainda."
                    : "Nenhuma ação descartada."}
          </p>
        </Card>
      ) : (
        <ul className="flex flex-col gap-3">
          {lista.map((a) => {
            const perguntas = a.perguntas.map((id) => ({ id, texto: textoDaPergunta.get(id) })).filter((x): x is { id: string; texto: string } => !!x.texto)
            const aberta = a.estado === "a_fazer" || a.estado === "andamento"
            return (
              <li key={a.id}>
                <Card className="gap-3 px-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 flex-col gap-1">
                      <span className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                        <span>{NOME_DO_GRUPO[a.grupo]}</span>
                        <span className={cn("rounded-[5.2px] px-1.5 py-0.5 text-[11px]/[14px] font-medium", TOM_DA_OPORTUNIDADE[a.oportunidade])}>oportunidade {NOME_DA_OPORTUNIDADE[a.oportunidade]}</span>
                      </span>
                      <h3 className="text-base font-semibold text-pretty">{a.titulo}</h3>
                    </div>
                    <DropdownMenu>
                      <DropdownMenuTrigger render={<Button size="icon-sm" variant="ghost" aria-label={`Mais ações: ${a.titulo}`} />}>
                        <MoreHorizontal aria-hidden />
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="min-w-48">
                        {a.estado !== "a_fazer" && <DropdownMenuItem onClick={() => void mudar(a, "a_fazer", "Ação de volta para A fazer.")}>Voltar para A fazer</DropdownMenuItem>}
                        {a.estado !== "descartada" && (
                          <DropdownMenuItem variant="destructive" onClick={() => void mudar(a, "descartada", "Ação descartada.")}>
                            Descartar
                          </DropdownMenuItem>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                  <dl className="grid grid-cols-1 gap-x-6 gap-y-2 text-sm sm:grid-cols-[6.5rem_minmax(0,1fr)]">
                    <dt className="text-muted-foreground">Porque</dt>
                    <dd className="text-ink-2">{a.porque}</dd>
                    <dt className="text-muted-foreground">O que fazer</dt>
                    <dd>{a.acao}</dd>
                    {perguntas.length > 0 && (
                      <>
                        <dt className="text-muted-foreground">{perguntas.length === 1 ? "Pergunta" : "Perguntas"}</dt>
                        <dd className="flex flex-col gap-1">
                          {perguntas.map((q) => (
                            <Link key={q.id} to={`${comColeta("/geo/perguntas", coleta)}${coleta ? "&" : "?"}pergunta=${q.id}`} className="text-link underline-offset-2 hover:underline">
                              “{q.texto}”
                            </Link>
                          ))}
                        </dd>
                      </>
                    )}
                  </dl>
                  <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
                    {aberta && (
                      <>
                        <Button size="sm" onClick={() => void fazer(a)}>
                          Fazer com agente
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => void mudar(a, "feita", "Ação marcada como feita.")}>
                          Marcar como feita
                        </Button>
                      </>
                    )}
                    <span className="ml-auto text-xs text-muted-foreground">
                      {a.estado === "feita" || a.estado === "descartada" || a.estado === "andamento"
                        ? `${a.estado === "feita" ? "Feita" : a.estado === "descartada" ? "Descartada" : "Em andamento"}${a.mudadaEm ? ` em ${dataCurta(a.mudadaEm)}` : ""}${a.mudadaPor ? ` por ${a.mudadaPor}` : ""}`
                        : `Da coleta de ${dataCurta(dados.rodadas.find((r) => r.id === a.rodada)?.criadaEm ?? a.criadaEm)}${a.origem === "ia" ? ", pela IA" : ""}`}
                    </span>
                  </div>
                </Card>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
