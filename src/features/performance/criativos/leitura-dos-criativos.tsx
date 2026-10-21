import { useState } from "react"
import { Link } from "react-router"

import { rotuloDaCategoria } from "@shared/widgets/calculos"
import { SinalDeTrabalho } from "@/components/movimento/sinal-de-trabalho"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Miniatura } from "@/components/widgets/miniatura"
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
import { TIPO } from "@/styles/tipo"

// A leitura dos criativos da campanha (requisitos do William › Insights · PD-156 · PD-173): por interesse (CTR) e por
// intenção (do clique ao resultado), num quadro 2 × 2 com a miniatura de cada criativo, e quais parar (abaixo da média ou
// saturando). Os tipos novos para testar e os cruzamentos de público × criativo vêm da IA da pessoa, sob demanda,
// guardados por campanha.

const QUADRANTES = [
  { id: "aa", titulo: "Chamam atenção e convertem", nota: "Mantenha e dê mais verba.", marca: "bg-good-mark" },
  { id: "ab", titulo: "Chamam atenção, convertem pouco", nota: "O clique não vira resultado: revise a oferta ou a página.", marca: "bg-warn-mark" },
  { id: "ba", titulo: "Chamam pouca atenção, mas convertem", nota: "Quem clica compra a ideia: teste outro gancho.", marca: "bg-warn-mark" },
  { id: "bb", titulo: "Nem chamam atenção nem convertem", nota: "Candidatos a parar.", marca: "bg-bad-mark" },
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
    <Card role="region" aria-labelledby="leitura-dos-criativos" className="min-w-0 gap-5">
      <CardHeader className="gap-1">
        <CardTitle id="leitura-dos-criativos" className={TIPO.secao}>
          O que os criativos dizem
        </CardTitle>
        <p className={cn(TIPO.secundario, "text-muted-foreground")}>
          Interesse é o CTR (média da campanha {pct(medias.ctr)}); intenção é quem clica e vira {resultado.rotulo.toLowerCase()} (média {pct(medias.conversao)}).
        </p>
      </CardHeader>
      <CardContent className="flex flex-col gap-6">
        {comQuadrante ? (
          <ul aria-label="Criativos por interesse e intenção" className="grid overflow-hidden rounded-xl bg-border gap-px sm:grid-cols-2">
            {QUADRANTES.map((q) => {
              const deste = avaliaveis.filter((c) => quadrante(c) === q.id)
              return (
                <li key={q.id} className="flex min-w-0 flex-col gap-2 bg-card p-4">
                  <div className="flex flex-col gap-0.5">
                    <p className={cn(TIPO.tituloDoCartao, "flex items-center gap-2")}>
                      <span aria-hidden className={cn("size-2 shrink-0 rounded-full", q.marca)} />
                      {q.titulo}
                      <span className={cn(TIPO.rotulo, "text-muted-foreground tabular-nums")}>{deste.length}</span>
                    </p>
                    <p className={cn(TIPO.secundario, "text-muted-foreground")}>{q.nota}</p>
                  </div>
                  {deste.length ? (
                    <ul className="flex flex-col gap-1.5">
                      {deste.map((c) => (
                        <li key={c.id} className="flex min-w-0 items-center gap-2.5">
                          <Miniatura src={c.miniatura} alt={c.nome} formato={c.formato} className="size-8" />
                          <Link to={linkDoCriativo(campanha, c.id)} className={cn(TIPO.corpo, "min-w-0 flex-1 truncate font-medium underline-offset-2 hover:underline")}>
                            {c.nome}
                          </Link>
                          <span className={cn(TIPO.meta, "shrink-0 text-muted-foreground tabular-nums")}>
                            CTR {pct(c.eixos.ctr)} · {pct(c.eixos.conversao)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className={cn(TIPO.secundario, "text-muted-foreground")}>Nenhum.</p>
                  )}
                </li>
              )
            })}
          </ul>
        ) : (
          <p className={cn(TIPO.corpo, "text-muted-foreground")}>
            {dados.tipo === "videoview" ? "Em campanha de visualização de vídeo, a leitura é pela retenção: veja a lista." : "Interesse e intenção aparecem com ao menos dois criativos avaliados e com resultado na campanha."}
          </p>
        )}

        <section aria-labelledby="criativos-para-parar" className="flex flex-col gap-3">
          <h3 id="criativos-para-parar" className={TIPO.tituloDoCartao}>
            Para parar
          </h3>
          {parar.length ? (
            <ul className="flex flex-col gap-3">
              {parar.map((c) => (
                <li key={c.id} className="flex min-w-0 items-start gap-3">
                  <Miniatura src={c.miniatura} alt={c.nome} formato={c.formato} className="size-10" />
                  <div className="flex min-w-0 flex-col">
                    <Link to={linkDoCriativo(campanha, c.id)} className={cn(TIPO.corpo, "truncate font-medium underline-offset-2 hover:underline")}>
                      {c.nome}
                    </Link>
                    <span className={cn(TIPO.secundario, "text-ink-2")}>{[c.avaliacao?.tom === "ruim" ? c.avaliacao.motivo : null, c.saturacao?.motivo].filter(Boolean).join(" ")}</span>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className={cn(TIPO.corpo, "text-muted-foreground")}>Nenhum criativo abaixo da média nem saturando neste período.</p>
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
    <section aria-labelledby="sugestoes-da-ia" className="flex flex-col gap-3 border-t pt-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 id="sugestoes-da-ia" className={TIPO.tituloDoCartao}>
          O que testar
        </h3>
        {l && !estado.rodando && (
          <Button variant="ghost" size="xs" onClick={pedir}>
            Refazer
          </Button>
        )}
      </div>
      {estado.rodando ? (
        <div className="flex flex-col gap-3">
          <SinalDeTrabalho fase={`Lendo os criativos e os conjuntos de ${nomeDaCampanha}…`} />
          <Skeleton className="h-20 w-full" />
        </div>
      ) : l ? (
        <div className={cn(TIPO.corpo, "flex max-w-[80ch] flex-col gap-4")}>
          {(l.interesse || l.intencao) && (
            <div className="flex flex-col gap-1.5 text-foreground">
              {l.interesse && <p>{l.interesse}</p>}
              {l.intencao && <p>{l.intencao}</p>}
            </div>
          )}
          {l.testar.length > 0 && (
            <div className="flex flex-col gap-1.5">
              <p className={cn(TIPO.secundario, "font-medium text-ink-2")}>Tipos novos de criativo</p>
              <ul className="flex flex-col gap-1.5">
                {l.testar.map((t) => (
                  <li key={t.tipo}>
                    <span className="font-medium">{t.tipo}.</span> <span className="text-ink-2">{t.porque}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {l.cruzamentos.length > 0 && (
            <div className="flex flex-col gap-1.5">
              <p className={cn(TIPO.secundario, "font-medium text-ink-2")}>Cruzamentos de público × criativo</p>
              <ul className="flex flex-col gap-1.5">
                {l.cruzamentos.map((x) => (
                  <li key={`${x.conjunto}-${x.criativo}`}>
                    <Link to={linkDoCriativo(campanha, x.criativo)} className="font-medium text-link underline-offset-2 hover:underline">
                      {x.criativoNome}
                    </Link>{" "}
                    em {x.conjuntoNome}. <span className="text-ink-2">{x.porque}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {l.parar.length > 0 && (
            <div className="flex flex-col gap-1.5">
              <p className={cn(TIPO.secundario, "font-medium text-ink-2")}>A IA também pararia</p>
              <ul className="flex flex-col gap-1.5">
                {l.parar.map((p) => (
                  <li key={p.id}>
                    <Link to={linkDoCriativo(campanha, p.id)} className="font-medium text-link underline-offset-2 hover:underline">
                      {p.nome}
                    </Link>
                    . <span className="text-ink-2">{p.porque}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <p className={cn(TIPO.meta, "text-muted-foreground")}>
            Leitura da IA de {rotuloDaCategoria(guardada.de)} a {rotuloDaCategoria(guardada.ate)}, em {horaEDia(guardada.criadaEm)}.
          </p>
        </div>
      ) : lida.dados || lida.erro ? (
        <div className="flex flex-col items-start gap-3">
          <p className={cn(TIPO.corpo, "max-w-[65ch] text-muted-foreground")}>A IA lê os criativos e os conjuntos desta campanha e sugere que tipos novos de criativo testar e que criativo levar a outro público.</p>
          <Button size="sm" onClick={pedir}>
            Sugerir testes com IA
          </Button>
        </div>
      ) : (
        <Skeleton className="h-16 w-full" />
      )}
      {estado.erro && (
        <p role="alert" className={cn(TIPO.corpo, NA_INTEGRACAO.has(estado.erro) ? "text-foreground" : "text-bad")}>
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
