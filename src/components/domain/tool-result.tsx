/** Lista em prosa (PD-046): "Meta Ads, Google Ads, E-mail e WhatsApp". */
const lista = new Intl.ListFormat("pt-BR", { style: "long", type: "conjunction" })

/** Saída de uma ferramenta da IA em linguagem de gente: chave → valor, sem JSON (PD-023 · ADR-001). */
export function ToolResult({ output }: { output: unknown }) {
  if (!output || typeof output !== "object") return null
  // Sigla fica como é (CPA · CPL · ROAS); o resto vira palavra: "maiorQueda" → "maior queda".
  const label = (k: string) => (/^[A-Z0-9]+$/.test(k) ? k : k.replace(/([A-Z])/g, " $1").toLowerCase())
  return (
    <dl className="grid grid-cols-[minmax(7rem,auto)_minmax(0,1fr)] gap-x-3 gap-y-1 text-xs">
      {Object.entries(output as Record<string, unknown>).map(([k, v]) => (
        <div key={k} className="contents">
          <dt className="text-muted-foreground first-letter:uppercase">{label(k)}</dt>
          <dd className="min-w-0">
            {/* Itens curtos viram frase; frases viram lista, uma por linha, em vez de uma cadeia de "·". */}
            {Array.isArray(v) ? (
              v.some((x) => String(x).length > 28) ? (
                <ul className="flex flex-col gap-0.5">
                  {v.map((x) => (
                    <li key={String(x)}>{String(x)}</li>
                  ))}
                </ul>
              ) : (
                lista.format(v.map(String))
              )
            ) : (
              String(v)
            )}
          </dd>
        </div>
      ))}
    </dl>
  )
}
