import type { Widget } from "@shared/widgets/esquema"
import { CONTEXTO_PADRAO } from "@/components/widgets/estilo"
import { WidgetCartao, WidgetPendente } from "@/components/widgets/widget"
import { idadeEGenero } from "@/features/performance/criativos/publico"
import { linkDoCriativo, usePublicoDosCriativos, type Criativo, type ResultadoDaCampanha } from "@/lib/conta/criativos"

// Os gráficos dos criativos da campanha (requisitos do William › 04 a 06 · PD-154 · PD-173): o ranking do resultado e o
// do investimento por criativo, com a miniatura de cada um (todo widget que fala de criativo leva a miniatura · direção
// visual de 20/10 › 3.2) e a parte de cada um no total, e idade e gênero do investimento e do resultado. Widgets da
// biblioteca (PD-104).

/** Os oito primeiros do ranking: a parte de cada um no total diz o resto. */
const NO_RANKING = 8

const pct = (v: number) => `${v.toLocaleString("pt-BR", { maximumFractionDigits: v < 10 ? 1 : 0 })}%`

export function GraficosDosCriativos({
  empresa,
  campanha,
  lista,
  resultado,
  periodo,
  moeda,
}: {
  empresa: string
  campanha: string
  lista: Criativo[]
  resultado: ResultadoDaCampanha
  periodo: { de: string; ate: string; rotulo: string }
  moeda: string
}) {
  const publico = usePublicoDosCriativos(empresa, periodo.de, periodo.ate, campanha)
  const cx = { ...CONTEXTO_PADRAO, moeda, compacto: true }
  const porCriativo = (metrica: "resultado" | "investimento", titulo: string, doTotal: string): Widget | null => {
    const total = lista.reduce((t, a) => t + a.eixos[metrica], 0)
    if (total <= 0) return null
    const itens = [...lista]
      .sort((a, b) => b.eixos[metrica] - a.eixos[metrica])
      .slice(0, NO_RANKING)
      .map((a) => ({
        rotulo: a.nome.slice(0, 200),
        valor: a.eixos[metrica],
        detalhe: `${pct((a.eixos[metrica] / total) * 100)} ${doTotal}`,
        miniatura: a.miniatura,
        ...(a.formato ? { formato: a.formato } : {}),
        link: linkDoCriativo(campanha, a.id),
      }))
    return {
      tipo: "ranking",
      titulo,
      unidade: metrica === "investimento" ? "brl" : "int",
      fonte: "Meta Ads",
      periodo: { rotulo: periodo.rotulo },
      dados: { melhor: metrica === "investimento" ? "neutro" : "maior", itens },
    }
  }
  const nomeDoResultado = resultado.rotulo.toLowerCase()
  const resultadoPorCriativo = porCriativo("resultado", `${resultado.rotulo} por criativo`, `do total de ${nomeDoResultado}`)
  const investimentoPorCriativo = porCriativo("investimento", "Investimento por criativo", "do investimento")
  const tituloIdade = `Idade e gênero: investimento`
  const tituloIdadeRes = `Idade e gênero: ${nomeDoResultado}`
  const inv = publico.dados ? idadeEGenero(publico.dados, "investimento", tituloIdade, periodo.rotulo) : null
  const res = publico.dados ? idadeEGenero(publico.dados, "resultado", tituloIdadeRes, periodo.rotulo) : null
  const semIdade = "A Meta Ads ainda não mandou idade e gênero deste período (chegam os últimos 30 dias de cada sincronização)."
  return (
    <section aria-label="Gráficos dos criativos" className="grid gap-4 lg:grid-cols-2">
      {resultadoPorCriativo ? <WidgetCartao w={resultadoPorCriativo} cx={cx} /> : <WidgetPendente titulo={`${resultado.rotulo} por criativo`} estado="vazio" vazio={`Nenhum criativo com ${nomeDoResultado} no período.`} />}
      {investimentoPorCriativo ? <WidgetCartao w={investimentoPorCriativo} cx={cx} /> : <WidgetPendente titulo="Investimento por criativo" estado="vazio" />}
      {publico.dados ? (
        <>
          {inv ? <WidgetCartao w={inv} cx={cx} /> : <WidgetPendente titulo={tituloIdade} estado="vazio" vazio={semIdade} />}
          {res ? <WidgetCartao w={res} cx={cx} /> : <WidgetPendente titulo={tituloIdadeRes} estado="vazio" vazio={inv ? `Nenhum resultado (${nomeDoResultado}) por idade e gênero no período.` : semIdade} />}
        </>
      ) : (
        <>
          <WidgetPendente titulo={tituloIdade} estado={publico.erro ? "erro" : "carregando"} forma="barras" />
          <WidgetPendente titulo={tituloIdadeRes} estado={publico.erro ? "erro" : "carregando"} forma="barras" />
        </>
      )}
    </section>
  )
}
