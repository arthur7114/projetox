import { lazy, Suspense, useEffect, useState } from "react"
import { Link, useSearchParams } from "react-router"

import { FalhaDeLeitura, TelaQueNaoCarregou } from "@/components/domain/falha-de-leitura"
import { EstadoVazio } from "@/components/domain/estado-vazio"
import { StatusNote } from "@/components/domain/status-note"
import { useAskScreenContext } from "@/components/shell/ask-context"
import { CabecalhoDaPagina } from "@/components/shell/cabecalho-da-pagina"
import { FaixaDaFonte, LacunaDaFonte } from "@/components/shell/empresa-sem-fonte"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { GradeDeWidgets } from "@/components/widgets/widget"
import { CartaoDaMeta, EsqueletoDasMetas, GRADE_DAS_METAS } from "@/features/goals/cartao-da-meta"
import { widgetsDasMetas } from "@/features/goals/visual-das-metas"
import { frescorDaFonte, temDado, useConexoes, type Conexao } from "@/features/integrations/conexoes-dados"
import { chamarApi } from "@/lib/conta/api"
import { useMetasReais, useMidia, type IdDaMeta } from "@/lib/conta/dados"
import { useIa } from "@/lib/conta/ia"
import { decorridoDoMes, formatar, lerMeta, metricas, metricasComMeta, REGRAS, somar, valorDe, type DefinicaoDaMetrica } from "@/lib/conta/metricas"
import { hojeEmBrasilia, somarDias } from "@/lib/conta/periodo"
import type { EmpresaReal } from "@/lib/conta/empresa-aberta"
import { TIPO } from "@/styles/tipo"

// 07 Metas (Q81 A · PD-054 · PD-083 · PD-087 · PD-150 · PD-151): metas do mês corrente sobre a Meta Ads. No topo, a
// conversa: a pessoa diz o que quer alcançar (ou pede sugestão) e aceita as metas que a IA propõe. Depois, o visual
// (a cascata da meta principal, o progresso de cada meta e a variação por dia contra a meta), a tabela com o ritmo e a
// projeção, e a sugestão pelo histórico do mês passado (PD-071), com "Aceitar todas". As regras de detecção saíram da
// tela (PD-150): a detecção segue rodando no banco com o padrão, e a regra que alguém desligou antes pode voltar ao
// padrão por aqui. Sem dado da fonte a tela abre do mesmo jeito (definir a meta é um dos primeiros passos).

/** A conversa (AI Elements) carrega sob demanda: a tela abre sem ela. */
const MetasPorConversa = lazy(() => import("@/features/goals/metas-por-conversa"))

const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"]
const nomeDoMes = (dia: string) => MESES[Number(dia.slice(5, 7)) - 1]

/** O nome da meta na frase: sigla fica como é ("CPA"), o resto em minúscula ("orçamento"). */
function nomeNaFrase(def: DefinicaoDaMetrica) {
  const r = def.meta ?? def.rotulo
  return r === r.toUpperCase() ? r : r.toLowerCase()
}

/**
 * O alvo digitado, como se escreve em pt-BR: vírgula é decimal e ponto antes de grupos de 3 dígitos é milhar.
 * "10.000" → 10000 · "1.500,50" → 1500.5 · "2,5" → 2.5. Ponto em outra posição segue decimal: "2.5" → 2.5.
 */
function numero(texto: string): number | null {
  const t = texto.trim().replace(/[R$\sx%]/g, "")
  if (!t) return null
  const milhar = /^[1-9]\d{0,2}(\.\d{3})+(,\d+)?$/.test(t)
  const n = Number(milhar || t.includes(",") ? t.replace(/\./g, "").replace(",", ".") : t)
  return Number.isFinite(n) && n > 0 ? n : null
}

/** Sugestão pelo seu histórico (PD-071): o mês passado com 5% de melhora no sentido da métrica; orçamento, o mesmo. */
function sugestao(def: DefinicaoDaMetrica, passado: number | null): number | null {
  if (passado === null || passado <= 0) return null
  if (def.id === "spend") return Math.round(passado)
  const v = def.maiorMelhor ? passado * 1.05 : passado * 0.95
  return def.unidade === "int" ? Math.round(v) : def.unidade === "brl" ? Math.round(v * 100) / 100 : Math.round(v * 10) / 10
}

export function MetasDaEmpresaReal({ empresa }: { empresa: EmpresaReal }) {
  const { dados: fontes, erro, recarregar } = useConexoes(empresa.id)
  if (!fontes) return erro ? <TelaQueNaoCarregou titulo="Metas" oque="as fontes da empresa" tentar={recarregar} /> : <Skeleton className="h-64 w-full" />
  return <Metas empresa={empresa} conexao={fontes.conexoes.find((c) => c.fonte === "meta_ads")} />
}

function Metas({ empresa, conexao }: { empresa: EmpresaReal; conexao: Conexao | undefined }) {
  const hoje = hojeEmBrasilia()
  const mes = decorridoDoMes()
  const inicioDoPassado = `${somarDias(mes.mes, -1).slice(0, 8)}01`
  const comDado = temDado(conexao)
  const { dados: midia, erro: erroDaMidia, recarregar: lerMidia } = useMidia(empresa.id, comDado ? inicioDoPassado : null, hoje, "nenhum")
  const { dados: metas, erro: erroDasMetas, recarregar } = useMetasReais(empresa.id)
  const ia = useIa(empresa.id)
  const [avisoDaIa, setAvisoDaIa] = useState<string | null>(null)
  const [params, setParams] = useSearchParams()
  const defs = metricas(empresa.vocabulario)
  const disponiveis = metricasComMeta(empresa.vocabulario)
  const [dialogo, setDialogo] = useState<{ metrica: IdDaMeta | ""; alvo: string; editando: boolean } | null>(null)
  const [nota, setNota] = useState<{ texto: string; desfazer?: () => void } | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  // "Definir meta" do Início chega com `?nova=1&metrica=CPA`, e "Nova meta" da paleta com `?nova=1`: o diálogo abre com
  // a métrica (se já houver meta dela, salvar atualiza a que existe). A chegada é lida a cada mudança da URL, não só na
  // montagem: pela paleta (⌘K) com Metas já aberta, o diálogo também abre. A URL é limpa em seguida (efeito abaixo).
  const chegada = params.get("nova") === "1" ? `metrica=${params.get("metrica") ?? ""}` : null
  const [chegadaLida, setChegadaLida] = useState<string | null>(null)
  if (chegada !== chegadaLida) {
    setChegadaLida(chegada)
    if (chegada) {
      const rotulo = params.get("metrica")
      const id = disponiveis.find((d) => defs[d].rotulo === rotulo || defs[d].meta === rotulo)
      setDialogo({ metrica: id ?? "", alvo: "", editando: false })
      setErro(null)
    }
  }
  const moeda = conexao?.moeda ?? "BRL"

  const doMes = somar((midia?.dias ?? []).filter((d) => d.dia >= mes.mes))
  const doPassado = somar((midia?.dias ?? []).filter((d) => d.dia < mes.mes))
  const lista = (metas?.metas ?? []).filter((m) => disponiveis.includes(m.metrica))
  const semMeta = disponiveis.filter((id) => !lista.some((m) => m.metrica === id))
  // Sem dado da fonte, nada de "R$ 0": o atual fica vazio e a meta, sem leitura.
  const atualDe = (id: IdDaMeta) => (comDado ? valorDe(id, doMes) : null)
  const leituras = lista.map((m) => ({ m, def: defs[m.metrica], atual: atualDe(m.metrica), leitura: lerMeta(defs[m.metrica], m.alvo, atualDe(m.metrica), mes.fracao, moeda) }))
  const noAlvo = leituras.filter((l) => l.leitura?.status === "on-track").length
  const desligadas = new Set(metas?.regrasDesligadas ?? [])

  useAskScreenContext("Metas", [`${lista.length} metas em ${nomeDoMes(mes.mes)}`, ...leituras.map((l) => `${l.def.meta ?? l.def.rotulo}: ${l.leitura?.rotulo ?? "sem dado"}`)])

  const pedidoPelaUrl = params.get("nova") === "1"
  useEffect(() => {
    if (pedidoPelaUrl)
      setParams((p) => {
        const n = new URLSearchParams(p)
        n.delete("nova")
        n.delete("metrica")
        return n
      }, { replace: true })
  }, [pedidoPelaUrl, setParams])

  useEffect(() => {
    if (!nota) return
    const t = window.setTimeout(() => setNota(null), 8000)
    return () => window.clearTimeout(t)
  }, [nota])

  const salvar = async (metrica: IdDaMeta, alvo: number) => {
    const r = await chamarApi(`/api/empresas/${empresa.id}/metas`, { method: "POST", corpo: { metrica, alvo } })
    await recarregar()
    return r.ok
  }

  const enviar = async () => {
    if (!dialogo?.metrica) return setErro("Escolha a métrica.")
    const alvo = numero(dialogo.alvo)
    if (alvo === null) return setErro("Digite um alvo maior que zero.")
    const ok = await salvar(dialogo.metrica, alvo)
    if (!ok) return setErro("Não foi possível salvar a meta agora. Tente de novo.")
    const def = defs[dialogo.metrica]
    setNota({ texto: `Meta de ${nomeNaFrase(def)} ${dialogo.editando ? "atualizada" : "criada"}: ${formatar(def.unidade, alvo, moeda)}.` })
    setDialogo(null)
    setErro(null)
  }

  const excluir = async (metrica: IdDaMeta, alvo: number) => {
    const r = await chamarApi(`/api/empresas/${empresa.id}/metas/${metrica}`, { method: "DELETE" })
    await recarregar()
    const def = defs[metrica]
    setNota(r.ok ? { texto: `Meta de ${nomeNaFrase(def)} excluída.`, desfazer: () => void salvar(metrica, alvo).then(() => setNota(null)) } : { texto: "Não foi possível excluir agora." })
  }

  // As regras saíram da tela (PD-150); a que alguém desligou antes volta ao padrão (ligada) por aqui.
  const voltarAoPadrao = async () => {
    const ok = await Promise.all([...desligadas].map((regra) => chamarApi(`/api/empresas/${empresa.id}/regras/${regra}`, { method: "PUT", corpo: { ligada: true } }).then((r) => r.ok)))
    await recarregar()
    setNota({ texto: ok.every(Boolean) ? "A detecção voltou ao padrão: todas as regras ligadas." : "Não foi possível religar todas agora." })
  }

  /** Grava as metas aceitas (da conversa ou das sugestões), uma a uma; a lista lê de novo no fim. */
  const aceitar = async (ms: { metrica: IdDaMeta; alvo: number }[]) => {
    const rs = await Promise.all(ms.map((m) => chamarApi(`/api/empresas/${empresa.id}/metas`, { method: "POST", corpo: m })))
    await recarregar()
    const ok = rs.every((r) => r.ok)
    if (ok) setNota({ texto: ms.length === 1 ? `Meta de ${nomeNaFrase(defs[ms[0].metrica])} criada: ${formatar(defs[ms[0].metrica].unidade, ms[0].alvo, moeda)}.` : `${ms.length} metas criadas.` })
    return ok
  }
  const sugestoes = comDado ? semMeta.map((id) => ({ metrica: id, alvo: sugestao(defs[id], valorDe(id, doPassado)) })).filter((x): x is { metrica: IdDaMeta; alvo: number } => x.alvo !== null) : []
  const visuais = comDado && metas ? widgetsDasMetas(lista.map((m) => ({ metrica: m.metrica, alvo: m.alvo })), defs, doMes, midia?.dias ?? [], mes, moeda) : []

  const resumo = !metas ? null : lista.length === 0 ? `Nenhuma meta em ${nomeDoMes(mes.mes)}` : `${noAlvo} de ${lista.length} no alvo`

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-8">
      <CabecalhoDaPagina
        className="relative"
        titulo="Metas"
        resumo={`${resumo ?? (erroDasMetas ? "Metas do mês" : "Carregando")}${comDado ? ` · Meta Ads ${frescorDaFonte(conexao)}` : ""}`}
        acoes={
          <>
            <Button size="sm" onClick={() => setDialogo({ metrica: semMeta[0] ?? "", alvo: "", editando: false })} disabled={!metas || semMeta.length === 0}>
              Nova meta
            </Button>
            <StatusNote message={nota?.texto} action={nota?.desfazer ? { label: "Desfazer", onClick: nota.desfazer } : null} />
          </>
        }
      />
      {comDado ? <FaixaDaFonte empresa={empresa} conexao={conexao} /> : <LacunaDaFonte empresa={empresa} conexao={conexao} />}

      {/* Criar e ajustar conversando, no topo (PD-150). A conversa não mora em cartão: a caixa é o objeto mais alto. */}
      <section aria-labelledby="metas-conversa" className="-mt-2 flex flex-col gap-3">
        <h2 id="metas-conversa" className={TIPO.secao}>
          Definir conversando
        </h2>
        {ia.dados && !ia.dados.ligada ? (
          <p className="max-w-[45rem] rounded-xl bg-card px-4 py-3 text-sm shadow-e1">
            <span className="font-medium">A IA ainda não está ligada no espaço.</span> Use as sugestões pelo histórico abaixo ou{" "}
            <Link to="/integrations?categoria=ia" className="rounded-sm font-medium text-link underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
              ligue a IA em Integrações
            </Link>
            .
          </p>
        ) : (
          <Suspense fallback={<Skeleton className="h-24 w-full max-w-[45rem] rounded-xl" />}>
            <MetasPorConversa
              empresa={empresa.id}
              defs={defs}
              moeda={moeda}
              disponiveis={disponiveis}
              onAceitar={aceitar}
              onErro={(codigo) =>
                setAvisoDaIa(
                  !codigo
                    ? null
                    : codigo === "ia_sem_configuracao"
                      ? "A IA não está ligada neste espaço: ligue em Integrações › Inteligência artificial."
                      : codigo === "ia_limite_da_reserva"
                        ? "A reserva de IA da plataforma acabou no mês: conecte a chave do espaço em Integrações."
                        : "Não foi possível conversar agora. Tente de novo.",
                )
              }
            />
          </Suspense>
        )}
        {avisoDaIa && (
          <p role="alert" className="text-xs text-bad">
            {avisoDaIa}
          </p>
        )}
      </section>

      {!metas && erroDasMetas ? (
        <FalhaDeLeitura oque="as metas" erro={erroDasMetas} tentar={recarregar} />
      ) : comDado && !midia && erroDaMidia ? (
        <FalhaDeLeitura oque="os números da Meta Ads do mês" erro={erroDaMidia} tentar={lerMidia} />
      ) : !metas || (comDado && !midia) ? (
        <EsqueletoDasMetas />
      ) : (
        <>
          {/* Sem meta no mês: o vazio com o contorno dos cartões que vão aparecer; a ação é a conversa acima ou Nova meta. */}
          {lista.length === 0 && (
            <EstadoVazio forma="grade" titulo="Os cartões das metas aparecem aqui" className="min-h-60">
              Diga acima o que quer alcançar este mês, use as sugestões pelo histórico logo abaixo ou crie em Nova meta.
            </EstadoVazio>
          )}
          {/* Cada meta como cartão (PD-171): o valor em Poppins, a régua com o ritmo e o status em cor, forma e palavra. */}
          {lista.length > 0 && (
            <section aria-labelledby="metas-do-mes" className="flex flex-col gap-3">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <h2 id="metas-do-mes" className={TIPO.secao}>
                  {`Metas de ${nomeDoMes(mes.mes)}`}
                </h2>
                <span className="text-xs text-muted-foreground tabular-nums">
                  dia {mes.dia} de {mes.diasNoMes}
                </span>
              </div>
              <ul aria-label={`Metas de ${nomeDoMes(mes.mes)}`} className={GRADE_DAS_METAS}>
                {leituras.map(({ m, def, atual, leitura }, i) => (
                  <CartaoDaMeta
                    key={m.metrica}
                    i={i}
                    def={def}
                    alvo={m.alvo}
                    atual={atual}
                    leitura={leitura}
                    moeda={moeda}
                    onEditar={() => setDialogo({ metrica: m.metrica, alvo: String(m.alvo).replace(".", ","), editando: true })}
                    onExcluir={() => void excluir(m.metrica, m.alvo)}
                  />
                ))}
              </ul>
              {lista.some((m) => defs[m.metrica].cumulativa) && (
                <p className="text-xs text-muted-foreground">
                  O traço é a meta; a barra pontilhada vai até a projeção, o que acumulou até agora esticado para o mês. É estimativa, não garantia.
                </p>
              )}
            </section>
          )}

          {visuais.length > 0 && <GradeDeWidgets widgets={visuais} cx={{ moeda, somenteLeitura: false, compacto: false }} />}

          {semMeta.length > 0 && (
            <section aria-labelledby="sem-meta" className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 id="sem-meta" className={TIPO.secao}>
                  Sem meta<span className="font-normal text-muted-foreground tabular-nums"> · {semMeta.length}</span>
                </h2>
                {sugestoes.length > 1 && (
                  <Button size="sm" variant="outline" onClick={() => void aceitar(sugestoes)}>
                    Aceitar as {sugestoes.length} sugestões
                  </Button>
                )}
              </div>
              <ul className="flex flex-col overflow-hidden rounded-xl bg-card text-sm shadow-e1">
                {semMeta.map((id) => {
                  const def = defs[id]
                  const s = comDado ? sugestao(def, valorDe(id, doPassado)) : null
                  return (
                    <li key={id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-border/70 px-4 py-3 transition-colors last:border-b-0 hover:bg-muted/40">
                      <span className="flex min-w-0 flex-col gap-0.5">
                        <span className="font-medium">{def.meta ?? def.rotulo}</span>
                        <span className="text-[13px]/[18px] text-ink-2">
                          {comDado ? (
                            <>
                              <span className="tabular-nums">{formatar(def.unidade, valorDe(id, doMes), moeda)}</span> em {nomeDoMes(mes.mes)}
                              {s !== null && (
                                <>
                                  , sugestão <span className="font-medium text-foreground tabular-nums">{formatar(def.unidade, s, moeda)}</span> pelo seu histórico ({nomeDoMes(inicioDoPassado)})
                                </>
                              )}
                            </>
                          ) : (
                            "A sugestão pelo seu histórico aparece depois da primeira sincronização."
                          )}
                        </span>
                      </span>
                      <span className="flex gap-1.5">
                        {s !== null && (
                          <Button variant="outline" size="xs" onClick={() => void salvar(id, s).then((ok) => setNota({ texto: ok ? `Meta de ${nomeNaFrase(def)} criada: ${formatar(def.unidade, s, moeda)}.` : "Não foi possível criar a meta agora." }))}>
                            Usar
                          </Button>
                        )}
                        <Button variant="ghost" size="xs" onClick={() => setDialogo({ metrica: id, alvo: s !== null ? String(s).replace(".", ",") : "", editando: false })}>
                          Definir
                        </Button>
                      </span>
                    </li>
                  )
                })}
              </ul>
            </section>
          )}

          {desligadas.size > 0 && (
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
              {desligadas.size === 1
                ? `A regra de detecção “${REGRAS.find((r) => desligadas.has(r.id))?.nome ?? "uma regra"}” foi desligada antes nesta empresa.`
                : `${desligadas.size} regras de detecção foram desligadas antes nesta empresa.`}
              <Button variant="link" size="xs" className="h-auto p-0" onClick={() => void voltarAoPadrao()}>
                Voltar ao padrão
              </Button>
            </p>
          )}
        </>
      )}

      <Dialog open={dialogo !== null} onOpenChange={(v) => { if (!v) { setDialogo(null); setErro(null) } }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{dialogo?.editando ? "Editar meta" : "Nova meta"}</DialogTitle>
            <DialogDescription>Meta de {nomeDoMes(mes.mes)}, sobre a Meta Ads.</DialogDescription>
          </DialogHeader>
          {dialogo && (
            <form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); void enviar() }}>
              <div className="flex flex-col gap-2">
                <Label htmlFor="meta-metrica">Métrica</Label>
                <Select value={dialogo.metrica} onValueChange={(v) => setDialogo({ ...dialogo, metrica: String(v ?? "") as IdDaMeta })} disabled={dialogo.editando}>
                  <SelectTrigger id="meta-metrica" className="w-full">
                    <SelectValue placeholder="Escolher métrica">{dialogo.metrica ? (defs[dialogo.metrica].meta ?? defs[dialogo.metrica].rotulo) : undefined}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {(dialogo.editando ? [dialogo.metrica as IdDaMeta] : semMeta).map((id) => (
                      <SelectItem key={id} value={id}>
                        {defs[id].meta ?? defs[id].rotulo}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {dialogo.metrica && <span className="text-xs text-muted-foreground">{defs[dialogo.metrica].maiorMelhor ? "Maior é melhor." : "Menor é melhor."}{defs[dialogo.metrica].cumulativa ? " Lida pelo ritmo do mês." : ""}</span>}
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="meta-alvo">Alvo</Label>
                <Input id="meta-alvo" inputMode="decimal" value={dialogo.alvo} onChange={(e) => setDialogo({ ...dialogo, alvo: e.target.value })} placeholder={dialogo.metrica ? (defs[dialogo.metrica].unidade === "brl" ? "R$\u00a00" : defs[dialogo.metrica].unidade === "x" ? "0,0x" : defs[dialogo.metrica].unidade === "pct" ? "0,0%" : "0") : ""} aria-invalid={Boolean(erro)} aria-describedby={erro ? "meta-erro" : undefined} />
              </div>
              {erro && (
                <p id="meta-erro" role="alert" className="text-sm text-destructive">
                  {erro}
                </p>
              )}
              <DialogFooter>
                <Button type="button" variant="ghost" onClick={() => setDialogo(null)}>
                  Cancelar
                </Button>
                <Button type="submit">{dialogo.editando ? "Salvar" : "Criar meta"}</Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
