import type { BlocoDaEntrega, Entrega } from "@/lib/conta/agentes"

/** A entrega em Markdown, para "Exportar texto". */
export function entregaEmMarkdown(e: Entrega, agente: string): string {
  const bloco = (b: BlocoDaEntrega) =>
    b.tipo === "texto"
      ? b.texto
      : b.tipo === "lista"
        ? b.itens.map((x, i) => (b.numerada ? `${i + 1}. ${x}` : `- ${x}`)).join("\n")
        : b.tipo === "tabela"
          ? [`| ${b.colunas.join(" | ")} |`, `| ${b.colunas.map(() => "---").join(" | ")} |`, ...b.linhas.map((l) => `| ${l.join(" | ")} |`)].join("\n")
          : b.kpis.map((k) => `- **${k.rotulo}:** ${k.valor}${k.variacao ? ` (${k.variacao})` : ""}`).join("\n")
  return [
    `# ${e.titulo}`,
    `${agente}. Fontes: ${e.fontes}`,
    "",
    e.resumo,
    e.nota ? `\n> ${e.nota}` : "",
    "",
    `**Dado.** ${e.evidencia.dado}`,
    e.evidencia.interpretacao && `**Interpretação.** ${e.evidencia.interpretacao}`,
    e.evidencia.hipotese && `**Hipótese.** ${e.evidencia.hipotese}`,
    e.evidencia.recomendacao && `**Recomendação.** ${e.evidencia.recomendacao}`,
    ...(e.slides ?? []).map((s, i) => `\n## Slide ${i + 1}: ${s.titulo}\n${s.topicos.map((t) => `- ${t}`).join("\n")}${s.fala ? `\n\nFala: ${s.fala}` : ""}`),
    ...(e.pecas ?? []).map((p) => `- Peça ${p.formato}: ${p.titulo}. ${p.apoio}${p.chamada ? ` (${p.chamada})` : ""}`),
    ...e.secoes.map((s) => `\n## ${s.titulo}\n${s.blocos.map(bloco).join("\n\n")}`),
    e.proximosPassos.length ? `\n## Próximos passos\n${e.proximosPassos.map((p, i) => `${i + 1}. ${p}`).join("\n")}` : "",
  ]
    .filter((x): x is string => typeof x === "string")
    .join("\n")
}

/** O nome do arquivo vem do título da entrega, em português e sem acento: "plano-de-midia-de-outubro.md". */
function nomeDoArquivo(titulo: string): string {
  const nome = titulo
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/, "")
  return `${nome || "entrega"}.md`
}

/** Baixa a entrega como arquivo Markdown. */
export function baixarEntrega(e: Entrega, agente: string) {
  const url = URL.createObjectURL(new Blob([entregaEmMarkdown(e, agente)], { type: "text/markdown" }))
  const a = document.createElement("a")
  a.href = url
  a.download = nomeDoArquivo(e.titulo)
  a.click()
  // Firefox e Safari ainda leem a URL depois do clique: revogar na hora cancela o download.
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000)
}
