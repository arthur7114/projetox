// Confere a biblioteca de widgets (PD-104): cada exemplo passa no schema, cada tipo tem exemplo e nome, o resumo em
// texto sai, a cascata da meta bate com o exemplo do William e o schema recusa o que não pode entrar.
// Uso: npx tsx scripts/widgets/conferir.ts
import { cascataDaMeta } from "../../shared/widgets/calculos.ts"
import { NOME_DO_TIPO, TIPOS_DE_WIDGET, Widget } from "../../shared/widgets/esquema.ts"
import { EXEMPLOS } from "../../shared/widgets/exemplos.ts"
import { resumoDoWidget } from "../../shared/widgets/resumo.ts"

let falhas = 0
const falhar = (m: string) => {
  falhas++
  console.error("x", m)
}

for (const w of EXEMPLOS) {
  const r = Widget.safeParse(w)
  if (!r.success) falhar(`${w.tipo}: ${r.error.message}`)
  else if (!resumoDoWidget(r.data)) falhar(`${w.tipo}: resumo vazio`)
}
for (const t of TIPOS_DE_WIDGET) {
  if (!EXEMPLOS.some((w) => w.tipo === t)) falhar(`sem exemplo: ${t}`)
  if (!NOME_DO_TIPO[t]) falhar(`sem nome: ${t}`)
}

// O exemplo do William (notas/c-v4-00-11.md): atual 200, meta 300, tendência 280, previsão −20.
const c = cascataDaMeta({ atual: 200, meta: 300, diaDoMes: 20, diasNoMes: 30, tendencia: 280 })
if (Math.round(c.mtd) !== 0 || Math.round(c.previsao) !== -20) falhar(`cascata: mtd ${c.mtd}, previsão ${c.previsao}`)
const fim = cascataDaMeta({ atual: 200, meta: 300, diaDoMes: 30, diasNoMes: 30 })
if (Math.round(fim.mtd) !== -100 || Math.round(fim.tendencia) !== 200) falhar(`cascata no fim do mês: mtd ${fim.mtd}, tendência ${fim.tendencia}`)
// A leitura da meta (Arthur, 05/11): onde estamos, onde deveríamos estar hoje, a meta e onde o mês fecha, nessa ordem.
const ordem = cascataDaMeta({ atual: 185, meta: 1130, diaDoMes: 5, diasNoMes: 30 }).passos
if (ordem.map((p) => p.rotulo).join("|") !== "Até hoje|Esperado hoje|Meta do mês|Projeção") falhar(`cascata: ordem ${ordem.map((p) => p.rotulo).join("|")}`)
if (Math.round(ordem[1].valor) !== 188 || ordem.some((p) => p.tipo !== "total")) falhar("cascata: o esperado hoje é 1.130 × 5 ÷ 30, todas as barras do zero")

if (Widget.safeParse({ tipo: "criativo", titulo: "x", dados: { id: "1", nome: "a", miniatura: "http://x", metricas: [] } }).success) falhar("miniatura sem https passou")
if (Widget.safeParse({ tipo: "tabela", titulo: "x", dados: { colunas: [{ id: "a", rotulo: "A" }], linhas: [{ link: "https://fora.com", celulas: {} }] } }).success) falhar("link para fora do app passou")
if (Widget.safeParse({ tipo: "tabela", titulo: "x", dados: { colunas: [{ id: "a", rotulo: "A" }], linhas: [{ link: "//fora.com", celulas: {} }] } }).success) falhar("link de protocolo relativo passou")
if (Widget.safeParse({ tipo: "inventado", titulo: "x", dados: {} }).success) falhar("tipo desconhecido passou")

console.log(falhas ? `${falhas} falha(s)` : `ok: ${EXEMPLOS.length} exemplos, ${TIPOS_DE_WIDGET.length} tipos`)
process.exit(falhas ? 1 : 0)
