import type { Widget } from "@shared/widgets/esquema"
import { CONTEXTO_PADRAO } from "@/components/widgets/estilo"
import { WidgetCartao, WidgetPendente } from "@/components/widgets/widget"
import { linkDoCriativo, usePublicoDosCriativos, type Criativo, type PublicoDosCriativos, type ResultadoDaCampanha } from "@/lib/conta/criativos"

// Os gráficos dos criativos da campanha (requisitos do William › 04 a 06 · PD-154): resultado por criativo,
// investimento por criativo e idade e gênero do investimento e do resultado. Widgets da biblioteca (PD-104).

const GENEROS: [string, string][] = [
  ["female", "Mulheres"],
  ["male", "Homens"],
  ["unknown", "Não informado"],
]

/** Idade × gênero numa métrica: as faixas de idade em ordem, uma série por gênero que aparece. */
function idadeEGenero(p: PublicoDosCriativos, metrica: "investimento" | "resultado", titulo: string, periodo: string): Widget | null {
  const idades = [...new Set(p.faixas.map((f) => f.idade))].sort()
  const series = GENEROS.filter(([g]) => p.faixas.some((f) => f.genero === g && f[metrica] > 0)).map(([g, rotulo]) => ({
    rotulo,
    unidade: (metrica === "investimento" ? "brl" : "int") as "brl" | "int",
    valores: idades.map((i) => p.faixas.filter((f) => f.idade === i && f.genero === g).reduce((t, f) => t + f[metrica], 0)),
  }))
  if (!idades.length || !series.length) return null
  return { tipo: "barras_empilhadas", titulo, unidade: metrica === "investimento" ? "brl" : "int", fonte: "Meta Ads", periodo: { rotulo: periodo }, dados: { categorias: idades, series } }
}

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
  const porCriativo = (metrica: "resultado" | "investimento", titulo: string): Widget | null => {
    const itens = [...lista]
      .sort((a, b) => b.eixos[metrica] - a.eixos[metrica])
      .slice(0, 12)
      .map((a) => ({ rotulo: a.nome.slice(0, 200), valor: a.eixos[metrica], link: linkDoCriativo(campanha, a.id) }))
    if (!itens.some((i) => i.valor > 0)) return null
    return { tipo: "barras_horizontais", titulo, unidade: metrica === "investimento" ? "brl" : "int", fonte: "Meta Ads", periodo: { rotulo: periodo.rotulo }, dados: { itens } }
  }
  const resultadoPorCriativo = porCriativo("resultado", `${resultado.rotulo} por criativo`)
  const investimentoPorCriativo = porCriativo("investimento", "Investimento por criativo")
  const tituloIdade = `Idade e gênero: investimento`
  const tituloIdadeRes = `Idade e gênero: ${resultado.rotulo.toLowerCase()}`
  const inv = publico.dados ? idadeEGenero(publico.dados, "investimento", tituloIdade, periodo.rotulo) : null
  const res = publico.dados ? idadeEGenero(publico.dados, "resultado", tituloIdadeRes, periodo.rotulo) : null
  const semIdade = "A Meta Ads ainda não mandou idade e gênero deste período (chegam os últimos 30 dias de cada sincronização)."
  return (
    <section aria-label="Gráficos dos criativos" className="grid gap-4 lg:grid-cols-2">
      {resultadoPorCriativo ? <WidgetCartao w={resultadoPorCriativo} cx={cx} /> : <WidgetPendente titulo={`${resultado.rotulo} por criativo`} estado="vazio" vazio={`Nenhum criativo com ${resultado.rotulo.toLowerCase()} no período.`} />}
      {investimentoPorCriativo ? <WidgetCartao w={investimentoPorCriativo} cx={cx} /> : <WidgetPendente titulo="Investimento por criativo" estado="vazio" />}
      {publico.dados ? (
        <>
          {inv ? <WidgetCartao w={inv} cx={cx} /> : <WidgetPendente titulo={tituloIdade} estado="vazio" vazio={semIdade} />}
          {res ? <WidgetCartao w={res} cx={cx} /> : <WidgetPendente titulo={tituloIdadeRes} estado="vazio" vazio={inv ? `Nenhum resultado (${resultado.rotulo.toLowerCase()}) por idade e gênero no período.` : semIdade} />}
        </>
      ) : (
        <>
          <WidgetPendente titulo={tituloIdade} estado={publico.erro ? "erro" : "carregando"} />
          <WidgetPendente titulo={tituloIdadeRes} estado={publico.erro ? "erro" : "carregando"} />
        </>
      )}
    </section>
  )
}
