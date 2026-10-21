import type { Widget } from "@shared/widgets/esquema"
import type { PublicoDosCriativos } from "@/lib/conta/criativos"

// Idade e gênero dos criativos (PD-154) como widget da biblioteca (PD-104): na campanha e no detalhe do criativo.

const GENEROS: [string, string][] = [
  ["female", "Mulheres"],
  ["male", "Homens"],
  ["unknown", "Não informado"],
]

/** Idade × gênero numa métrica: as faixas de idade em ordem, uma série por gênero que aparece. */
export function idadeEGenero(p: PublicoDosCriativos, metrica: "investimento" | "resultado", titulo: string, periodo: string): Widget | null {
  const idades = [...new Set(p.faixas.map((f) => f.idade))].sort()
  const series = GENEROS.filter(([g]) => p.faixas.some((f) => f.genero === g && f[metrica] > 0)).map(([g, rotulo]) => ({
    rotulo,
    unidade: (metrica === "investimento" ? "brl" : "int") as "brl" | "int",
    valores: idades.map((i) => p.faixas.filter((f) => f.idade === i && f.genero === g).reduce((t, f) => t + f[metrica], 0)),
  }))
  if (!idades.length || !series.length) return null
  return { tipo: "barras_empilhadas", titulo, unidade: metrica === "investimento" ? "brl" : "int", fonte: "Meta Ads", periodo: { rotulo: periodo }, dados: { categorias: idades, series } }
}

