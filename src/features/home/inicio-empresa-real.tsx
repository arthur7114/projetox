import { m } from "motion/react"
import { lazy, Suspense, useCallback, useEffect, useRef, useState, type ReactNode } from "react"
import { Link } from "react-router"

import { variacao } from "@shared/widgets/calculos"
import { unidadeDoWidget, type Melhor, type WidgetDo } from "@shared/widgets/esquema"
import { useConta } from "@/app/use-conta"
import { COLUNA_DA_CONVERSA } from "@/components/conversa/coluna"
import { FalhaDeLeitura, TelaQueNaoCarregou } from "@/components/domain/falha-de-leitura"
import { Panel } from "@/components/domain/panel"
import { NumeroQueRola } from "@/components/movimento/numero-que-rola"
import { CURVA, DURACAO, saidaDe } from "@/components/movimento/tokens"
import { useAskContext, useAskScreenContext } from "@/components/shell/ask-context"
import { FaixaDaFonte } from "@/components/shell/empresa-sem-fonte"
import { usePeriodoReal } from "@/components/shell/use-periodo-real"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { ComMediaMovel, MiniLinha } from "@/components/widgets/mini-linha"
import { MarcaDoTom, TagDeVariacao } from "@/components/widgets/tom"
import { WidgetCartao, WidgetPendente } from "@/components/widgets/widget"
import { frescorDaFonte, temDado, useConexoes, type Conexao } from "@/features/integrations/conexoes-dados"
import { ComecePorAqui } from "@/features/home/comece-por-aqui"
import { Destaque } from "@/features/home/destaque"
import { Insights } from "@/features/home/insights"
import type { ModoDoInicio } from "@/features/home/modo"
import { NumeroGrande } from "@/features/home/numero-grande"
import { emOrdem } from "@/features/intelligence/achado-texto"
import { desempenhoDaMetrica } from "@/features/performance/visoes"
import { campanhasParaClassificar, useTaxonomia } from "@/lib/conta/dashboards"
import { vocabDe, type EmpresaReal } from "@/lib/conta/empresa-aberta"
import { useAchadosReais, useMetasReais, useMidia, type IdDaMeta } from "@/lib/conta/dados"
import { useInsights } from "@/lib/conta/ia"
import { decorridoDoMes, fechadosDoMes, formatar, metricas, metricasComMeta, somar, valorDe, type DefinicaoDaMetrica, type IdDaMetrica } from "@/lib/conta/metricas"
import { diaCurto, noPeriodo, periodosReais } from "@/lib/conta/periodo"
import { cn } from "@/lib/utils"

// 01 Início (PD-083 · PD-087 · PD-135 a PD-138 · PD-164 · PD-185 · PD-186): a cabine da mídia, com a conversa no meio. Um
// painel só da Meta Ads, sem as abas de visão até haver GA4, loja ou CRM. De cima para baixo:
//
//                         Bom dia, Arthur                                      (ink-2)
//          100 conversões até hoje. No ritmo, 152 no fim de outubro.           (h1 Poppins; os números rolam)
//      ✕ 4 achados pedem ação     Meta Ads · Loja, atualizada até 14:05 de hoje
//                 ┌ a caixa de conversa, 720 px, centrada ┐
//                    [sugestão] [sugestão] [sugestão]
//                          GPT-6.1 Sol responde
//   ┌ destaque no oceano (5/12) ──┐ ┌ número ┐ ┌ número ┐
//   │ 100 que rola · área ciano   │ ├ número ┤ ├ número ┤   o gráfico atualiza o número (scrub)
//   └─────────────────────────────┘ └────────┘ └────────┘
//   ┌ cascata da meta (ou a faixa compacta sem meta) ┐ ┌ Em acompanhamento ┐
//   Insights                                                   leitura por IA
//   ┌▓ Precisa de ação ┐ ┌▓ Pode melhorar ┐ ┌▓ Indo bem ┐   até 3 por coluna, sem esticar
//
// A abertura é uma frase só (o momento autoral): a saudação aparece, a frase sobe com os números rolando, a caixa
// acende a borda, o destaque desenha a área ciano e os quatro números entram em cascata. Perguntar na caixa leva à
// conversa cinema (`conversa-do-inicio.tsx`): a frase e os números sobem e saem, e ficam recolhidos (montados) até
// "Voltar ao painel", para voltarem como estavam, sem rolar do zero.
//
// Sem dado da Meta Ads, "Comece por aqui" com o estado real de cada passo. Leitura que falha diz que falhou, com
// "Tentar de novo"; enquanto carrega, o esqueleto tem a geometria da tela. A tela relê os números ao voltar à aba e a
// cada 5 minutos (PD-138), e o número troca rolando do valor que estava.

const ConversaDoInicio = lazy(() => import("@/features/home/conversa-do-inicio").then((m) => ({ default: m.ConversaDoInicio })))

export function InicioDaEmpresaReal({ empresa }: { empresa: EmpresaReal }) {
  const { dados: fontes, erro, recarregar } = useConexoes(empresa.id)
  const conexao = fontes?.conexoes.find((c) => c.fonte === "meta_ads")
  if (!fontes) return erro ? <TelaQueNaoCarregou titulo="Início" oque="as fontes da empresa" tentar={recarregar} /> : <EsqueletoDoInicio />
  if (!temDado(conexao)) return <ComecePorAqui empresa={empresa} conexao={conexao} />
  return <Inicio empresa={empresa} conexao={conexao} relerFontes={recarregar} />
}

const definirMeta = (rotulo: string) => `/goals?nova=1&metrica=${encodeURIComponent(rotulo)}`
const melhorDe = (def: DefinicaoDaMetrica): Melhor => (def.id === "spend" ? "neutro" : def.maiorMelhor ? "maior" : "menor")
const nomeDoMes = (inicio: string) => new Intl.DateTimeFormat("pt-BR", { month: "long", timeZone: "UTC" }).format(new Date(`${inicio}T00:00:00Z`))

/** Relê ao voltar à aba (foco ou visibilidade) e a cada `ms` com a aba à vista; no máximo uma vez a cada 15 s. */
function useRelerAoVoltar(reler: () => void, ms = 5 * 60_000) {
  const ref = useRef(reler)
  useEffect(() => {
    ref.current = reler
  }, [reler])
  useEffect(() => {
    let ultima = Date.now()
    const talvez = () => {
      if (document.visibilityState !== "visible" || Date.now() - ultima < 15_000) return
      ultima = Date.now()
      ref.current()
    }
    window.addEventListener("focus", talvez)
    document.addEventListener("visibilitychange", talvez)
    const t = window.setInterval(talvez, ms)
    return () => {
      window.removeEventListener("focus", talvez)
      document.removeEventListener("visibilitychange", talvez)
      window.clearInterval(t)
    }
  }, [ms])
}

/**
 * O atraso de cada peça da abertura, contado da montagem da tela: o que chega tarde (os números depois da rede) entra
 * logo, sem esperar a fila que já passou.
 */
function useAberturaDaTela() {
  const [desde] = useState(() => performance.now())
  return useCallback((planejado: number) => Math.max(0, planejado - (performance.now() - desde) / 1000), [desde])
}

/** Uma peça da abertura: `aparece` só com opacidade; `sobe` com 8 px de subida. Monta já no estado final para a foto. */
function Entra({ atraso, como = "sobe", className, children }: { atraso: number; como?: "sobe" | "aparece"; className?: string; children: ReactNode }) {
  const [inicio] = useState(atraso)
  return (
    <m.div
      initial={como === "sobe" ? { opacity: 0, y: 8 } : { opacity: 0 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: DURACAO.enfase, ease: CURVA.chegada, delay: inicio }}
      className={className}
    >
      {children}
    </m.div>
  )
}

/**
 * O que sai quando a conversa ocupa a página (a frase do mês, os números, a cascata e os Insights): sobe e sai em 2/3 da
 * entrada, e fica recolhido e inerte, mas montado, para voltar como estava (o número não rola do zero, o gráfico não
 * redesenha). A largura não muda no recolhido, então nada mede de novo.
 */
function Recolhe({ modo, onSaiu, className, children }: { modo: ModoDoInicio; onSaiu?: () => void; className?: string; children: ReactNode }) {
  const visivel = modo === "painel"
  const recolhido = modo === "conversa" || modo === "voltando"
  return (
    <m.div
      initial={false}
      animate={visivel ? { opacity: 1, y: 0 } : { opacity: 0, y: -16 }}
      transition={visivel ? { duration: DURACAO.enfase, ease: CURVA.chegada } : { duration: saidaDe(DURACAO.enfase), ease: CURVA.saida }}
      onAnimationComplete={() => !visivel && onSaiu?.()}
      inert={!visivel || undefined}
      aria-hidden={recolhido || undefined}
      className={cn(recolhido && "h-0 overflow-hidden", className)}
      data-slot="recolhe"
    >
      {children}
    </m.div>
  )
}

/** O esqueleto da caixa de conversa enquanto ela carrega sob demanda: a mesma altura e a mesma borda, centrada. */
function EsqueletoDaCaixa() {
  return (
    <div className={cn(COLUNA_DA_CONVERSA, "flex flex-col items-center gap-2")}>
      <Skeleton className="h-[106px] w-full rounded-[11.2px]" />
      <div className="flex justify-center gap-2">
        {[148, 172, 196].map((w) => (
          <Skeleton key={w} className="h-8 rounded-md" style={{ width: w }} />
        ))}
      </div>
    </div>
  )
}

/** Os números, a cascata e os Insights no esqueleto: a geometria final, para nada pular quando o dado chega. */
function EsqueletoDosNumeros() {
  return (
    <div className="flex flex-col gap-8" aria-busy="true" aria-label="Carregando os números da Meta Ads">
      <div className="grid gap-4 lg:grid-cols-12">
        <Skeleton className="h-72 rounded-xl lg:col-span-5 lg:h-auto" />
        <div className="grid grid-cols-2 gap-4 lg:col-span-7">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-[168px] rounded-xl" />
          ))}
        </div>
      </div>
      <Skeleton className="h-[76px] rounded-xl" />
      <div className="flex flex-col gap-3">
        <Skeleton className="h-6 w-28" />
        <div className="grid items-start gap-4 lg:grid-cols-3">
          {[208, 176, 144].map((h) => (
            <Skeleton key={h} className="rounded-xl" style={{ height: h }} />
          ))}
        </div>
      </div>
    </div>
  )
}

/** O topo enquanto o dado chega: a saudação, as duas linhas da frase e a linha da fonte, centrados. */
function EsqueletoDoTopo() {
  return (
    <div className="flex flex-col items-center gap-3 pb-6" aria-hidden>
      <Skeleton className="h-5 w-36" />
      <Skeleton className="h-9 w-full max-w-[34rem]" />
      <Skeleton className="h-9 w-full max-w-[22rem]" />
      <Skeleton className="mt-1 h-4 w-full max-w-[26rem]" />
    </div>
  )
}

/** A tela inteira enquanto as fontes da empresa chegam. */
function EsqueletoDoInicio() {
  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col">
      <h1 className="sr-only">Início</h1>
      <EsqueletoDoTopo />
      <EsqueletoDaCaixa />
      <div className="pt-8">
        <EsqueletoDosNumeros />
      </div>
    </div>
  )
}

/** "Bom dia, Arthur": pela hora daqui e o primeiro nome da pessoa (sem o nome, só a saudação). */
function useSaudacao(): string {
  const conta = useConta()
  const nome = conta.modo === "dentro" ? (conta.eu?.pessoa?.nome ?? "").trim().split(/\s+/)[0] : ""
  const hora = new Date().getHours()
  const ola = hora >= 5 && hora < 12 ? "Bom dia" : hora >= 12 && hora < 18 ? "Boa tarde" : "Boa noite"
  return nome ? `${ola}, ${nome}` : ola
}

/** Um número da frase do mês: rola na entrada e ao trocar o período, em tinta cheia (o resto da frase em ink-2). */
function N({ v }: { v: string }) {
  return <NumeroQueRola valor={v} className="text-foreground" />
}

function Inicio({ empresa, conexao, relerFontes }: { empresa: EmpresaReal; conexao: Conexao; relerFontes: () => Promise<void> }) {
  const { setConversaNaTela } = useAskContext()
  const { periodo, comparar, rotuloComparacao } = usePeriodoReal()
  const midia = useMidia(empresa.id, periodo.de, periodo.ate, comparar)
  const { dados, erro, recarregar } = midia
  const lidasMetas = useMetasReais(empresa.id)
  const metas = lidasMetas.dados
  const lidos = useAchadosReais(empresa.id)
  const achados = lidos.dados
  const lidosInsights = useInsights(empresa.id)
  const insights = lidosInsights.dados
  // As campanhas ativas sem tipo, ou fora do padrão de nomes (PD-212): o aviso leva a Dados da empresa.
  const { dados: taxonomia } = useTaxonomia(empresa.id, true)
  const paraClassificar = taxonomia ? campanhasParaClassificar(taxonomia.campanhas, !!taxonomia.comPadrao).length : 0
  const defs = metricas(empresa.vocabulario)
  const voc = vocabDe(empresa.vocabulario)
  const moeda = conexao.moeda ?? "BRL"
  const comparando = comparar !== "nenhum"
  const doMes = periodo.id === "mes"
  const mes = decorridoDoMes()
  const alvos = Object.fromEntries((metas?.metas ?? []).map((m) => [m.metrica, m.alvo])) as Partial<Record<IdDaMeta, number>>
  const saudacao = useSaudacao()
  const atraso = useAberturaDaTela()
  // A cabine ou a conversa cinema (PD-186): quem pergunta na caixa leva a página à conversa.
  const [modo, setModo] = useState<ModoDoInicio>("painel")
  const saiu = useCallback(() => setModo((m) => (m === "saindo" ? "conversa" : m)), [])

  // A caixa de conversa está na página: o botão Perguntar à IA do topo sai enquanto o Início está aberto (PD-135).
  useEffect(() => {
    setConversaNaTela(true)
    return () => setConversaNaTela(false)
  }, [setConversaNaTela])

  useRelerAoVoltar(() => {
    void relerFontes()
    void recarregar()
    void lidasMetas.recarregar()
    void lidos.recarregar()
    void lidosInsights.recarregar()
  })

  const atual = somar(dados?.dias ?? [])
  const anterior = comparando ? somar(dados?.diasComparacao ?? []) : null
  const vivos = (achados?.achados ?? []).filter((a) => a.estado !== "resolvido" && a.estado !== "adiado")
  const acao = emOrdem(vivos.filter((a) => a.grupo === "action" && a.estado !== "decidido"))
  const acompanhando = vivos.filter((a) => a.estado === "decidido")
  const oportunidades = emOrdem(vivos.filter((a) => a.grupo === "opportunity" && a.estado !== "decidido"))
  // Cinco números grandes: o resultado (no destaque) e o custo dele, e as três de mídia do vocabulário (PD-048 · PD-097).
  const comMeta = metricasComMeta(empresa.vocabulario)
  const numeros: IdDaMetrica[] = empresa.vocabulario === "venda" ? ["leads", "cpl", "roas", "spend", "ctr"] : ["leads", "cpl", "ctr", "spend", "cpm"]

  const res = defs.leads
  const resultado = valorDe("leads", atual) ?? 0
  // A projeção do mês pelos dias fechados, até ontem (L-008): a Meta Ads atribui com atraso e o dia de hoje entra
  // parcial, então ele não puxa a projeção para baixo (a detecção no banco faz o mesmo). No dia 1, sem projeção.
  const fechados = fechadosDoMes()
  const resultadoFechado = valorDe("leads", somar((dados?.dias ?? []).filter((d) => d.dia < fechados.hoje))) ?? 0
  const projecao = doMes && fechados.fracao > 0 ? resultadoFechado / fechados.fracao : null
  const alvo = alvos.leads
  const doResultado = (n: number) => (Math.round(n) === 1 ? voc.resultadoSingular : voc.resultados)
  // A cascata segue a meta Principal que a pessoa marcou em Metas (PD-213), quando ela acumula no mês (o orçamento);
  // sem marca, o resultado, como sempre. A frase do mês (o h1) segue no resultado.
  const marcada = (metas?.metas ?? []).find((m) => m.principal)
  const daCascata: IdDaMeta = marcada && defs[marcada.metrica].cumulativa ? marcada.metrica : "leads"
  const defDaCascata = defs[daCascata]
  const atualDaCascata = valorDe(daCascata, atual) ?? 0
  const fechadoDaCascata = valorDe(daCascata, somar((dados?.dias ?? []).filter((d) => d.dia < fechados.hoje))) ?? 0
  const projecaoDaCascata = doMes && fechados.fracao > 0 ? fechadoDaCascata / fechados.fracao : null

  // A frase do mês (o h1): o resultado até hoje e onde o mês fecha no ritmo; fora do mês, o resultado do período.
  const fimDoMes = `no fim de ${nomeDoMes(mes.mes)}`
  const ritmo = doMes
    ? `${formatar("int", resultado)}${alvo ? ` de ${formatar("int", alvo)}` : ""} ${doResultado(alvo ?? resultado)} até hoje.${projecao !== null ? ` No ritmo, ${formatar("int", projecao)} ${fimDoMes}.` : ""}`
    : `${formatar("int", resultado)} ${doResultado(resultado)} ${noPeriodo(periodo)}.`
  const frase = doMes ? (
    <>
      <N v={formatar("int", resultado)} />
      {alvo ? (
        <>
          {" de "}
          <N v={formatar("int", alvo)} />
        </>
      ) : null}{" "}
      {doResultado(alvo ?? resultado)} até hoje.
      {projecao !== null && (
        <>
          {" "}
          {/* A segunda frase quebra inteira, nunca "No / ritmo". */}
          <span className="inline-block">
            No ritmo, <N v={formatar("int", projecao)} /> {fimDoMes}.
          </span>
        </>
      )}
    </>
  ) : (
    <>
      <N v={formatar("int", resultado)} /> {doResultado(resultado)} {noPeriodo(periodo)}.
    </>
  )
  const pedem = acao.length === 1 ? "1 achado pede ação" : `${acao.length} achados pedem ação`

  useAskScreenContext("Visão geral", [ritmo, ...numeros.slice(1).map((id) => `${defs[id].rotulo} ${formatar(defs[id].unidade, valorDe(id, atual), moeda)}`), ...acao.slice(0, 3).map((a) => `Precisa de ação: ${a.titulo}`)])

  /** O número grande de uma métrica, no formato da biblioteca (PD-104): valor, variação, meta do mês e minilinha. */
  const numeroDe = (id: IdDaMetrica): WidgetDo<"numero"> => {
    const def = defs[id]
    const meta = doMes ? alvos[id as IdDaMeta] : undefined
    return {
      tipo: "numero",
      titulo: def.rotulo,
      unidade: unidadeDoWidget(def.unidade),
      moeda,
      ...(comparando ? { comparacao: { rotulo: rotuloComparacao } } : {}),
      dados: {
        valor: valorDe(id, atual),
        ...(anterior ? { anterior: valorDe(id, anterior) } : {}),
        // A meta do mês; na métrica que acumula, lida pelo ritmo (o mesmo de Metas): "✓ no ritmo" e "55% da meta de 242".
        ...(meta !== undefined ? { meta, ...(def.cumulativa ? { ritmo: mes.fracao } : {}) } : {}),
        melhor: melhorDe(def),
        sparkline: (dados?.dias ?? []).map((d) => valorDe(id, d)),
      },
    }
  }
  // "Definir meta" só no mês corrente, depois de as metas chegarem, e em métrica que Metas aceita (PD-054).
  const semMeta = (id: IdDaMetrica) => doMes && !!metas && comMeta.includes(id as IdDaMeta) && alvos[id as IdDaMeta] === undefined

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col" data-slot="inicio" data-modo={modo}>
      {/* A cabine: a saudação, a frase do mês como h1, o que pede ação e a fonte, centrados no eixo da caixa. */}
      <Recolhe modo={modo} onSaiu={saiu}>
        <section aria-labelledby="frase-do-mes" className="flex flex-col items-center gap-3 pb-6 text-center">
          <Entra atraso={atraso(0)} como="aparece">
            <p className="text-[15px]/6 text-ink-2">{saudacao}</p>
          </Entra>
          {dados ? (
            <Entra atraso={atraso(0.06)}>
              <h1 id="frase-do-mes" className="max-w-[36ch] font-display text-[26px]/9 font-semibold tracking-[-0.015em] text-balance text-ink-2 sm:text-[30px]/10">
                <span className="sr-only">{ritmo}</span>
                <span aria-hidden>{frase}</span>
              </h1>
            </Entra>
          ) : (
            <>
              <h1 id="frase-do-mes" className="sr-only">
                Início
              </h1>
              {!erro && (
                <div className="flex w-full flex-col items-center gap-2" aria-hidden>
                  <Skeleton className="h-9 w-full max-w-[34rem]" />
                  <Skeleton className="h-9 w-full max-w-[22rem]" />
                </div>
              )}
            </>
          )}
          <Entra atraso={atraso(0.16)} como="aparece" className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
            {achados &&
              (acao.length > 0 ? (
                <Link
                  to="/intelligence"
                  className="inline-flex items-center gap-1.5 rounded-sm text-[13px]/[18px] font-medium text-foreground underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
                  data-slot="pedem-acao"
                >
                  <MarcaDoTom tom="ruim" />
                  {pedem}
                </Link>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-[13px]/[18px] text-ink-2" data-slot="pedem-acao">
                  <MarcaDoTom tom="bom" />
                  Nenhum achado pede ação
                </span>
              ))}
            {paraClassificar > 0 && (
              <Link
                to={taxonomia?.comPadrao ? "/data?aba=padrao" : "/data?aba=taxonomia"}
                className="rounded-sm text-[13px]/[18px] text-ink-2 underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
                data-slot="para-classificar"
              >
                {paraClassificar === 1 ? "1 campanha" : `${paraClassificar} campanhas`} {taxonomia?.comPadrao ? "fora do padrão de nomes" : "sem tipo"}.{" "}
                <span className="font-medium text-link">Classificar</span>
              </Link>
            )}
            <span className="text-xs/4 text-muted-foreground">
              Meta Ads · {conexao.contaNome}, {frescorDaFonte(conexao)}
            </span>
          </Entra>
          <div className="w-full text-left empty:hidden">
            <FaixaDaFonte empresa={empresa} conexao={conexao} />
          </div>
        </section>
      </Recolhe>

      <Entra atraso={atraso(0.22)} como="aparece">
        <Suspense fallback={<EsqueletoDaCaixa />}>
          <ConversaDoInicio
            empresa={empresa}
            modo={modo}
            onModo={setModo}
            contexto={
              dados ? (
                <CabineRecolhida
                  itens={numeros.map((id) => {
                    const v = variacao(valorDe(id, atual), anterior ? valorDe(id, anterior) : null, melhorDe(defs[id]))
                    return { id, rotulo: defs[id].rotulo, valor: formatar(defs[id].unidade, valorDe(id, atual), moeda), variacao: v, serie: (dados.dias ?? []).map((d) => valorDe(id, d)) }
                  })}
                  comparacao={comparando ? rotuloComparacao : null}
                />
              ) : null
            }
          />
        </Suspense>
      </Entra>

      <Recolhe modo={modo}>
        <div className="flex flex-col gap-8 pt-10">
          {!dados ? (
            erro ? (
              <FalhaDeLeitura oque="os números da Meta Ads" erro={erro} tentar={recarregar} />
            ) : (
              <EsqueletoDosNumeros />
            )
          ) : (
            <>
              {/* O momento autoral do Início (PD-163): o número do destaque rola enquanto a área ciano desenha, e os
                  quatro números entram em cascata, cada um rolando do zero. */}
              <section aria-label="Números do período" className="grid gap-4 lg:grid-cols-12">
                <Entra atraso={atraso(0.3)} como="aparece" className="flex min-w-0 lg:col-span-5">
                  <Destaque
                    className="w-full"
                    w={numeroDe("leads")}
                    dias={(dados.dias ?? []).map((d) => valorDe("leads", d) ?? 0)}
                    datas={(dados.dias ?? []).map((d) => d.dia)}
                    mes={doMes ? { dia: mes.dia, diasNoMes: mes.diasNoMes, alvo, projecao, metasLidas: !!metas, mes: mes.mes } : null}
                    para={desempenhoDaMetrica("leads")}
                    faixaDoPeriodo={periodo.rotulo}
                  />
                </Entra>
                {/* As minilinhas dos quatro em média de 7 dias (PD-193): custo e taxa por dia oscilam e viravam serrote. */}
                <div className="grid min-w-0 grid-cols-2 gap-4 lg:col-span-7">
                  <ComMediaMovel dias={7}>
                    {numeros.slice(1).map((id, i) => (
                      <Entra key={id} atraso={atraso(0.38 + i * 0.05)} className="min-w-0">
                        <NumeroGrande w={numeroDe(id)} para={desempenhoDaMetrica(id)} definirMeta={semMeta(id) ? definirMeta(defs[id].rotulo) : null} />
                      </Entra>
                    ))}
                  </ComMediaMovel>
                </div>
              </section>

              <div className="grid items-start gap-4 lg:grid-cols-12">
                <CascataDaMeta
                  className={acompanhando.length > 0 ? "lg:col-span-7" : "lg:col-span-12"}
                  rotulo={daCascata === "leads" ? res.rotulo : (defDaCascata.meta ?? defDaCascata.rotulo)}
                  unidade={defDaCascata.unidade === "brl" ? "brl" : "int"}
                  moeda={moeda}
                  atual={atualDaCascata}
                  alvo={alvos[daCascata]}
                  projecao={projecaoDaCascata}
                  mes={mes}
                  doMes={doMes}
                  metasLidas={!!metas}
                />
                {acompanhando.length > 0 && (
                  <Panel title="Em acompanhamento" titleId="em-acompanhamento" meta={String(acompanhando.length)} className="lg:col-span-5">
                    <ul className="flex flex-col divide-y divide-border/70">
                      {acompanhando.map((a) => (
                        <li key={a.id} className="flex flex-col gap-0.5 py-3 first:pt-0 last:pb-0">
                          <Link to={`/intelligence/${a.id}`} className="w-fit rounded-sm text-sm/5 font-semibold underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring">
                            {a.titulo}
                          </Link>
                          {a.decisao && <span className="text-[13px]/[18px] text-ink-2">Verificar em {diaCurto(a.decisao.verificarEm)}</span>}
                          {a.decisao?.criterio && <span className="text-xs/4 text-muted-foreground">{a.decisao.criterio}</span>}
                        </li>
                      ))}
                    </ul>
                  </Panel>
                )}
              </div>

              <Insights
                acao={acao}
                oportunidades={oportunidades}
                ia={insights?.insights ?? null}
                vocabulario={empresa.vocabulario}
                moeda={moeda}
                achados={achados ? "lidos" : lidos.erro ? { erro: lidos.erro, tentar: lidos.recarregar } : "carregando"}
              />
            </>
          )}
        </div>
      </Recolhe>
    </div>
  )
}

/**
 * A cabine recolhida (PD-194): na conversa cinema, os cinco números do período numa faixa só, logo embaixo da volta ao
 * painel, para a pessoa ver o número de que pergunta sem voltar ao painel (como os ativos com a linha do dia em cima do
 * chat da Perplexity Finance). Cada um com a variação no tom e a linha da média de 7 dias (PD-193), dita uma vez na
 * legenda da faixa. Só leitura: os destinos ficam no painel. No celular sai (a conversa precisa da altura).
 */
function CabineRecolhida({
  itens,
  comparacao,
}: {
  itens: { id: string; rotulo: string; valor: string; variacao: ReturnType<typeof variacao>; serie: (number | null)[] }[]
  comparacao: string | null
}) {
  const comLinha = itens.filter((i) => i.serie.filter((v) => v !== null).length >= 14).length > 0
  return (
    <section aria-label={`Os números do período${comparacao ? `, ${comparacao}` : ""}`} className="hidden flex-col gap-1.5 pt-1 sm:flex" data-slot="cabine-recolhida">
      {/* Em 24 px, o dado do dia por baixo virava serrote de novo: aqui só a média, que a legenda diz. */}
      <dl className="grid grid-cols-5 divide-x divide-border/70 rounded-[11.2px] border bg-card shadow-e1 [&_[data-slot=dado-do-dia]]:hidden">
        {itens.map((i) => (
          <div key={i.id} className="flex min-w-0 flex-col gap-1 px-3 pt-2 pb-2.5">
            <dt className="truncate text-xs/4 text-muted-foreground">{i.rotulo}</dt>
            <dd className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-0.5">
              <span className="text-sm/5 font-semibold whitespace-nowrap tabular-nums">{i.valor}</span>
              {i.variacao && <TagDeVariacao texto={i.variacao.texto} tom={i.variacao.tom} className="text-[11px]/4" />}
            </dd>
            <dd className="mt-0.5">
              <MiniLinha valores={i.serie} media={7} legenda={false} className="h-6" />
            </dd>
          </div>
        ))}
      </dl>
      {comLinha && (
        <p aria-hidden className="px-1 text-right text-[11px]/[14px] text-muted-foreground">
          Linhas: média de 7 dias
        </p>
      )}
    </section>
  )
}

/** O contorno da cascata da meta (Atual, Meta, o que falta, Tendência, Previsão), parado e apagado: não é dado. */
function ContornoDaCascata() {
  const barras = [
    { base: 0, altura: 58 },
    { base: 0, altura: 100 },
    { base: 58, altura: 42 },
    { base: 0, altura: 86 },
    { base: 86, altura: 14 },
  ]
  return (
    <div aria-hidden className="relative hidden h-9 w-[4.5rem] shrink-0 items-end gap-1 border-b border-border sm:flex" data-slot="contorno-da-cascata">
      {barras.map((b, i) => (
        <span key={i} className={cn("relative flex-1 rounded-t-[2px]", i === 2 || i === 4 ? "bg-brand-slate/25" : "bg-brand-slate/40")} style={{ height: `${b.altura}%`, bottom: `${b.base}%` }} />
      ))}
    </div>
  )
}

/**
 * A cascata da meta do resultado (PD-137, o "widgetzinho" da reunião): Atual → Meta → o que falta hoje → Tendência →
 * Previsão. A tendência é a mesma projeção da frase do topo, para os dois números baterem. Só no mês corrente e com a
 * meta do resultado; sem ela, uma faixa compacta (PD-185) diz o que a cascata mostra e leva a Metas, no lugar do cartão
 * vazio de 300 px.
 */
function CascataDaMeta({
  rotulo,
  unidade = "int",
  moeda,
  atual,
  alvo,
  projecao,
  mes,
  doMes,
  metasLidas,
  className,
}: {
  rotulo: string
  /** A Principal em reais (o orçamento) ou em quantidade (o resultado · PD-213). */
  unidade?: "int" | "brl"
  moeda?: string
  atual: number
  alvo?: number
  projecao: number | null
  mes: ReturnType<typeof decorridoDoMes>
  doMes: boolean
  metasLidas: boolean
  className?: string
}) {
  const { setHeader } = useAskContext()
  const titulo = `Meta de ${rotulo.toLowerCase()} de ${nomeDoMes(mes.mes)}`
  if (doMes && !metasLidas)
    return (
      <div className={cn("grid min-w-0", className)}>
        <WidgetPendente titulo={titulo} estado="carregando" forma="barras" altura="h-14" />
      </div>
    )
  if (!doMes || !alvo) {
    const esteMes = periodosReais().find((p) => p.id === "mes")
    // A faixa da meta que falta (PD-194): o contorno apagado da cascata que vai aparecer (como no estado vazio), o que
    // falta e o que aparece com a meta, numa linha, e a ação. Plana (sem sombra): é um convite, não um número.
    return (
      <Card
        className={cn("min-w-0 flex-row flex-wrap items-center gap-x-5 gap-y-3 px-5 py-3.5 shadow-none", className)}
        data-slot="widget"
        data-tipo="cascata_meta"
      >
        <ContornoDaCascata />
        <div className="flex min-w-0 flex-1 basis-72 flex-col gap-0.5">
          <h2 className="text-sm/5 font-semibold">{doMes ? `Sem meta de ${rotulo.toLowerCase()} em ${nomeDoMes(mes.mes)}` : "A meta acompanha o mês corrente"}</h2>
          <p className="text-[13px]/[18px] text-ink-2">
            {doMes ? "Com ela, aparece aqui quanto falta por dia para chegar lá e onde o mês fecha." : "No mês corrente, aparece aqui quanto falta por dia para a meta e onde o mês fecha."}
          </p>
        </div>
        {doMes ? (
          <Link to={definirMeta(rotulo)} className={cn(buttonVariants({ variant: "outline", size: "sm" }), "shrink-0")}>
            Definir meta
          </Link>
        ) : (
          esteMes && (
            <Button variant="outline" size="sm" className="shrink-0" onClick={() => setHeader({ period: esteMes.rotulo })}>
              Ver este mês
            </Button>
          )
        )}
      </Card>
    )
  }
  const w: WidgetDo<"cascata_meta"> = {
    tipo: "cascata_meta",
    titulo,
    unidade,
    ...(moeda ? { moeda } : {}),
    fonte: "Meta Ads",
    periodo: { rotulo: `dia ${mes.dia} de ${mes.diasNoMes}` },
    dados: { atual, meta: alvo, diaDoMes: mes.dia, diasNoMes: mes.diasNoMes, melhor: unidade === "brl" ? "neutro" : "maior", ...(projecao !== null ? { tendencia: projecao } : {}) },
  }
  return <WidgetCartao w={w} className={className} />
}
