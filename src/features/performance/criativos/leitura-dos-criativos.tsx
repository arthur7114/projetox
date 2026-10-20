import { useState } from "react"
import { Link } from "react-router"

import { rotuloDaCategoria } from "@shared/widgets/calculos"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import {
  ERRO_DA_IA,
  lerCriativosComIa,
  linkDoCriativo,
  NA_INTEGRACAO,
  ONDE_LIGAR_A_IA,
  useLeituraDosCriativos,
  type Criativo,
  type CriativosDaCampanha,
  type LeituraGuardada,
} from "@/lib/conta/criativos"
import { cn } from "@/lib/utils"

// A leitura dos criativos da campanha (requisitos do William › Insights · PD-156): por interesse (CTR) e por intenção
// (do clique ao resultado), com os números da campanha, e quais parar (abaixo da média ou saturando). Os tipos novos
// para testar e os cruzamentos de público × criativo vêm da IA da pessoa, sob demanda, guardados por campanha.

const QUADRANTES = [
  { id: "aa", titulo: "Chamam atenção e convertem", nota: "Mantenha e dê mais verba." },
  { id: "ab", titulo: "Chamam atenção, convertem pouco", nota: "O clique não vira resultado: revise a oferta ou a página." },
  { id: "ba", titulo: "Chamam pouca atenção, mas convertem", nota: "Quem clica compra a ideia: teste outro gancho." },
  { id: "bb", titulo: "Nem chamam atenção nem convertem", nota: "Candidatos a parar." },
] as const

export function LeituraDosCriativos({
  empresa,
  campanha,
  nomeDaCampanha,
  dados,
  periodo,
}: {
  empresa: string
  campanha: string
  nomeDaCampanha: string
  dados: CriativosDaCampanha
  periodo: { de: string; ate: string; rotulo: string }
}) {
  const { medias, criativos, resultado } = dados
  const avaliaveis = criativos.filter((c) => c.eixos.ctr !== null && c.eixos.conversao !== null && c.avaliacao?.tom !== "neutro" && c.eixos.investimento > 0)
  const quadrante = (c: Criativo) => `${(c.eixos.ctr ?? 0) >= (medias.ctr ?? 0) ? "a" : "b"}${(c.eixos.conversao ?? 0) >= (medias.conversao ?? 0) ? "a" : "b"}`
  const comQuadrante = dados.tipo !== "videoview" && medias.ctr !== null && medias.conversao !== null && avaliaveis.length >= 2
  const parar = criativos.filter((c) => c.avaliacao?.tom === "ruim" || c.saturacao)
  const pct = (v: number | null) => (v === null ? "sem dado" : `${v.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`)

  return (
    <Card role="region" aria-labelledby="leitura-dos-criativos" className="min-w-0 gap-4">
      <CardHeader>
        <CardTitle id="leitura-dos-criativos" className="font-heading text-base font-semibold tracking-tight">
          O que os criativos dizem
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          Interesse é o CTR (média da campanha {pct(medias.ctr)}); intenção é quem clica e vira {resultado.rotulo.toLowerCase()} (média {pct(medias.conversao)}).
        </p>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        {comQuadrante ? (
          <ul aria-label="Criativos por interesse e intenção" className="grid gap-3 sm:grid-cols-2">
            {QUADRANTES.map((q) => {
              const deste = avaliaveis.filter((c) => quadrante(c) === q.id)
              return (
                <li key={q.id} className="flex flex-col gap-1.5 rounded-lg border p-3">
                  <p className="text-sm font-medium">{q.titulo}</p>
                  <p className="text-xs text-muted-foreground">{q.nota}</p>
                  {deste.length ? (
                    <ul className="flex flex-col gap-1 text-sm">
                      {deste.map((c) => (
                        <li key={c.id} className="flex min-w-0 items-baseline justify-between gap-2">
                          <Link to={linkDoCriativo(campanha, c.id)} className="truncate text-link underline-offset-2 hover:underline">
                            {c.nome}
                          </Link>
                          <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                            CTR {pct(c.eixos.ctr)} · {pct(c.eixos.conversao)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-muted-foreground">Nenhum.</p>
                  )}
                </li>
              )
            })}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">
            {dados.tipo === "videoview" ? "Em campanha de visualização de vídeo, a leitura é pela retenção: veja a lista." : "Interesse e intenção aparecem com ao menos dois criativos avaliados e com resultado na campanha."}
          </p>
        )}

        <section aria-labelledby="criativos-para-parar" className="flex flex-col gap-2">
          <h3 id="criativos-para-parar" className="text-sm font-semibold">
            Para parar
          </h3>
          {parar.length ? (
            <ul className="flex flex-col gap-1.5 text-sm">
              {parar.map((c) => (
                <li key={c.id} className="flex flex-col">
                  <Link to={linkDoCriativo(campanha, c.id)} className="text-link underline-offset-2 hover:underline">
                    {c.nome}
                  </Link>
                  <span className="text-xs text-muted-foreground">{[c.avaliacao?.tom === "ruim" ? c.avaliacao.motivo : null, c.saturacao?.motivo].filter(Boolean).join(" ")}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">Nenhum criativo abaixo da média nem saturando neste período.</p>
          )}
        </section>

        <SugestoesDaIa empresa={empresa} campanha={campanha} nomeDaCampanha={nomeDaCampanha} periodo={periodo} />
      </CardContent>
    </Card>
  )
}

const horaEDia = (iso: string) => new Date(iso).toLocaleString("pt-BR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" }).replace(".", "")

/** Os testes que a IA sugere (tipos novos, cruzamentos de público × criativo e o que parar), guardados por campanha. */
function SugestoesDaIa({ empresa, campanha, nomeDaCampanha, periodo }: { empresa: string; campanha: string; nomeDaCampanha: string; periodo: { de: string; ate: string } }) {
  const lida = useLeituraDosCriativos(empresa, campanha)
  const [nova, setNova] = useState<LeituraGuardada | null>(null)
  const [estado, setEstado] = useState<{ rodando: boolean; erro: string | null }>({ rodando: false, erro: null })
  const guardada = nova ?? lida.dados?.leitura ?? null
  const pedir = async () => {
    setEstado({ rodando: true, erro: null })
    const r = await lerCriativosComIa(empresa, campanha, periodo.de, periodo.ate)
    if (r.ok) {
      setNova(r.dados.leitura)
      setEstado({ rodando: false, erro: null })
    } else setEstado({ rodando: false, erro: r.erro })
  }
  const l = guardada?.leitura
  return (
    <section aria-labelledby="sugestoes-da-ia" className="flex flex-col gap-3 rounded-lg border p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 id="sugestoes-da-ia" className="text-sm font-semibold">
          O que testar
        </h3>
        {l && !estado.rodando && (
          <Button variant="ghost" size="xs" onClick={pedir}>
            Refazer
          </Button>
        )}
      </div>
      {estado.rodando ? (
        <div role="status" className="flex flex-col gap-2">
          <p className="text-sm text-muted-foreground">Lendo os criativos de {nomeDaCampanha}…</p>
          <Skeleton className="h-20 w-full" />
        </div>
      ) : l ? (
        <div className="flex flex-col gap-3 text-sm">
          {l.interesse && <p>{l.interesse}</p>}
          {l.intencao && <p>{l.intencao}</p>}
          {l.testar.length > 0 && (
            <div className="flex flex-col gap-1">
              <p className="font-medium">Tipos novos de criativo</p>
              <ul className="flex flex-col gap-1">
                {l.testar.map((t) => (
                  <li key={t.tipo}>
                    <span className="font-medium">{t.tipo}.</span> <span className="text-muted-foreground">{t.porque}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {l.cruzamentos.length > 0 && (
            <div className="flex flex-col gap-1">
              <p className="font-medium">Cruzamentos de público × criativo</p>
              <ul className="flex flex-col gap-1">
                {l.cruzamentos.map((x) => (
                  <li key={`${x.conjunto}-${x.criativo}`}>
                    <Link to={linkDoCriativo(campanha, x.criativo)} className="text-link underline-offset-2 hover:underline">
                      {x.criativoNome}
                    </Link>{" "}
                    em {x.conjuntoNome}. <span className="text-muted-foreground">{x.porque}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {l.parar.length > 0 && (
            <div className="flex flex-col gap-1">
              <p className="font-medium">A IA também pararia</p>
              <ul className="flex flex-col gap-1">
                {l.parar.map((p) => (
                  <li key={p.id}>
                    <Link to={linkDoCriativo(campanha, p.id)} className="text-link underline-offset-2 hover:underline">
                      {p.nome}
                    </Link>
                    . <span className="text-muted-foreground">{p.porque}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <p className="text-xs text-muted-foreground">
            Leitura da IA de {rotuloDaCategoria(guardada.de)} a {rotuloDaCategoria(guardada.ate)}, em {horaEDia(guardada.criadaEm)}.
          </p>
        </div>
      ) : lida.dados || lida.erro ? (
        <div className="flex flex-col items-start gap-3">
          <p className="text-sm text-muted-foreground">A IA lê os criativos e os conjuntos desta campanha e sugere que tipos novos de criativo testar e que criativo levar a outro público.</p>
          <Button size="sm" onClick={pedir}>
            Sugerir testes com IA
          </Button>
        </div>
      ) : (
        <Skeleton className="h-16 w-full" />
      )}
      {estado.erro && (
        <p role="alert" className={cn("text-sm", NA_INTEGRACAO.has(estado.erro) ? "text-foreground" : "text-destructive")}>
          {ERRO_DA_IA[estado.erro] ?? "A IA não respondeu agora. Tente de novo."}
          {NA_INTEGRACAO.has(estado.erro) && (
            <>
              {" "}
              <Link to={ONDE_LIGAR_A_IA} className="text-link underline-offset-2 hover:underline">
                Resolver em Integrações › Inteligência artificial
              </Link>
            </>
          )}
        </p>
      )}
    </section>
  )
}
