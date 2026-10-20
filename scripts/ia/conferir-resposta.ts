// Confere a leitura da resposta do Copiloto (PD-106): um campo torto não derruba a resposta inteira (a causa provável
// do "Não consegui responder agora" intermitente). Uso: npx tsx scripts/ia/conferir-resposta.ts
import { lerResposta } from "../../server/ia/copiloto.ts"

let falhas = 0
const conferir = (ok: boolean, regra: string) => {
  if (!ok) {
    falhas++
    console.error("x", regra)
  }
}

// O formato que derrubava: números na tabela e no KPI, sem semDado, sem sugestões.
const r = lerResposta({
  dado: "Vídeo 01 teve o menor custo por conversa.",
  tabela: { colunas: ["Anúncio", "Custo"], linhas: [["Vídeo 01", 5.2], ["Carrossel", 7.57]] },
  kpis: [{ rotulo: "Conversas", valor: 133 }, { rotulo: null, valor: "x" }],
  periodo: null,
})
conferir(!!r, "resposta com célula numérica é lida")
conferir(r?.tabela?.linhas[1][1] === "7,57", `número vira texto brasileiro (${r?.tabela?.linhas[1][1]})`)
conferir(r?.kpis?.length === 1 && r.kpis[0].valor === "133", "KPI sem rótulo sai, o outro fica")
conferir(r?.semDado === false && Array.isArray(r?.sugestoes) && r?.periodo === "", "faltas viram o padrão")
conferir(lerResposta({ dado: "" }) === null && lerResposta(null) === null, "sem dado, nula")
conferir(lerResposta({ dado: "Oi! Pergunte sobre a sua conta.", conversa: true })?.conversa === true, "saudação marcada como conversa")
console.log(falhas ? `${falhas} falha(s)` : "ok: leitura da resposta")
process.exit(falhas ? 1 : 0)
