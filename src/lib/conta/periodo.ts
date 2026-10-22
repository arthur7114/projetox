// Período e comparação de verdade numa empresa real (fase 3 · PD-033 · PD-054 · PD-081 · PD-082). Os exemplos
// respondem por um período só ("1–30 set"); aqui o Período ▾ do topo vira datas, no horário de Brasília, como o
// Gerenciador de Anúncios da Meta conta: "Este mês" inclui hoje (parcial, atualizado de hora em hora) e os "últimos N
// dias" terminam ontem.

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
/** "1–30 set" · "25 ago–23 set" · "1 out" (um dia só). */
export function faixa(de: string, ate: string): string {
  if (de === ate) return diaCurto(de)
  if (de.slice(0, 7) === ate.slice(0, 7)) return `${Number(de.slice(8))}–${diaCurto(ate)}`
  return `${diaCurto(de)}–${diaCurto(ate)}`
}

/** As opções do Período ▾: este mês (do dia 1 até hoje), os últimos 7 e 30 dias (até ontem) e o mês passado. */
export function periodosReais(hoje = hojeEmBrasilia()): PeriodoReal[] {
  const ontem = somarDias(hoje, -1)
  const inicioDoMes = `${hoje.slice(0, 8)}01`
  const fimDoMesPassado = somarDias(inicioDoMes, -1)
  const inicioDoMesPassado = `${fimDoMesPassado.slice(0, 8)}01`
  const lista: PeriodoReal[] = []
  lista.push({ id: "mes", rotulo: faixa(inicioDoMes, hoje), de: inicioDoMes, ate: hoje })
  lista.push({ id: "7d", rotulo: "Últimos 7 dias", de: somarDias(ontem, -6), ate: ontem })
  lista.push({ id: "30d", rotulo: "Últimos 30 dias", de: somarDias(ontem, -29), ate: ontem })
  lista.push({ id: "mes_passado", rotulo: faixa(inicioDoMesPassado, fimDoMesPassado), de: inicioDoMesPassado, ate: fimDoMesPassado })
  return lista
}

/** O período dentro da frase: "nos últimos 7 dias" · "em 1–30 set". */
export function noPeriodo(p: PeriodoReal): string {
  return p.id === "7d" || p.id === "30d" ? `nos ${p.rotulo.toLowerCase()}` : `em ${p.rotulo}`
}

/** O período que abre: este mês; no dia 1, que ainda não tem dia fechado, os últimos 7 dias. */
export function periodoPadrao(hoje = hojeEmBrasilia()): PeriodoReal {
  const lista = periodosReais(hoje)
  return (hoje.endsWith("-01") ? lista.find((p) => p.id === "7d") : undefined) ?? lista[0]
}

/** O período escolhido no topo (pelo rótulo); fora da lista, o padrão. */
export function periodoReal(rotulo: string, hoje = hojeEmBrasilia()): PeriodoReal {
  return periodosReais(hoje).find((p) => p.rotulo === rotulo) ?? periodoPadrao(hoje)
}

/** A comparação do topo, como a API pede. */
export function compararDaApi(rotulo: string): Comparar {
  if (rotulo === "sem comparação") return "nenhum"
  if (rotulo === "vs mesmo período do ano anterior") return "ano"
  return "anterior"
}

// O período e a comparação na URL (L-009): `?periodo=30d&comparar=anterior`. O endereço guarda o id, não o rótulo,
// porque "1–19 out" muda com o dia.
const COMPARACOES = [
  { id: "anterior" as const, rotulo: "vs período anterior" },
  { id: "ano" as const, rotulo: "vs mesmo período do ano anterior" },
  { id: "nenhum" as const, rotulo: "sem comparação" },
]
export const ROTULOS_DE_COMPARACAO = COMPARACOES.map((c) => c.rotulo)

/** O rótulo do período que o endereço pede; id desconhecido ou ausente → null (vale o padrão). */
export function rotuloDoPeriodoNaUrl(id: string | null, hoje = hojeEmBrasilia()): string | null {
  return periodosReais(hoje).find((p) => p.id === id)?.rotulo ?? null
}
export function rotuloDaComparacaoNaUrl(id: string | null): string | null {
  return COMPARACOES.find((c) => c.id === id)?.rotulo ?? null
}
/** O id que vai no endereço, a partir do rótulo escolhido no topo. */
export function idDoPeriodoNaUrl(rotulo: string, hoje = hojeEmBrasilia()): IdDoPeriodo {
  return periodoReal(rotulo, hoje).id
}
export const idDaComparacaoNaUrl = (rotulo: string): Comparar => compararDaApi(rotulo)
