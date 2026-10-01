// Período e comparação de verdade numa empresa real (fase 3 · PD-033 · PD-054 · PD-081). Os exemplos respondem por um
// período só ("1–30 set"); aqui o Período ▾ do topo vira datas, sempre até ontem no horário de Brasília (o dia de hoje
// ainda muda e a Meta Ads sincroniza até ontem).

export type IdDoPeriodo = "mes" | "7d" | "30d" | "mes_passado"
export type PeriodoReal = { id: IdDoPeriodo; rotulo: string; de: string; ate: string }
export type Comparar = "anterior" | "ano" | "nenhum"

const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"]

/** "AAAA-MM-DD" de hoje em Brasília. */
export function hojeEmBrasilia(agora = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit" }).format(agora)
}

export function somarDias(dia: string, n: number): string {
  const d = new Date(`${dia}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}

export const diasEntre = (de: string, ate: string) => Math.round((Date.parse(`${ate}T00:00:00Z`) - Date.parse(`${de}T00:00:00Z`)) / 86_400_000) + 1

/** "2026-09-30" → "30 set". */
export const diaCurto = (dia: string) => `${Number(dia.slice(8))} ${MESES[Number(dia.slice(5, 7)) - 1]}`
/** "1–30 set" ou "25 ago–23 set". */
export function faixa(de: string, ate: string): string {
  if (de.slice(0, 7) === ate.slice(0, 7)) return `${Number(de.slice(8))}–${diaCurto(ate)}`
  return `${diaCurto(de)}–${diaCurto(ate)}`
}

/**
 * As opções do Período ▾. "Este mês" vai do dia 1 até ontem; no dia 1 ainda não tem dia fechado e não aparece (a
 * primeira opção passa a ser o mês passado, que é a das metas do mês fechado).
 */
export function periodosReais(hoje = hojeEmBrasilia()): PeriodoReal[] {
  const ontem = somarDias(hoje, -1)
  const inicioDoMes = `${hoje.slice(0, 8)}01`
  const fimDoMesPassado = somarDias(inicioDoMes, -1)
  const inicioDoMesPassado = `${fimDoMesPassado.slice(0, 8)}01`
  const lista: PeriodoReal[] = []
  if (ontem >= inicioDoMes) lista.push({ id: "mes", rotulo: faixa(inicioDoMes, ontem), de: inicioDoMes, ate: ontem })
  lista.push({ id: "7d", rotulo: "Últimos 7 dias", de: somarDias(ontem, -6), ate: ontem })
  lista.push({ id: "30d", rotulo: "Últimos 30 dias", de: somarDias(ontem, -29), ate: ontem })
  lista.push({ id: "mes_passado", rotulo: faixa(inicioDoMesPassado, fimDoMesPassado), de: inicioDoMesPassado, ate: fimDoMesPassado })
  return lista
}

/** O período escolhido no topo (pelo rótulo); fora da lista, o primeiro. */
export function periodoReal(rotulo: string, hoje = hojeEmBrasilia()): PeriodoReal {
  const lista = periodosReais(hoje)
  return lista.find((p) => p.rotulo === rotulo) ?? lista[0]
}

/** A comparação do topo, como a API pede. */
export function compararDaApi(rotulo: string): Comparar {
  if (rotulo === "sem comparação") return "nenhum"
  if (rotulo === "vs mesmo período do ano anterior") return "ano"
  return "anterior"
}
