import { EXEMPLOS } from "@shared/widgets/exemplos"
import { NOME_DO_TIPO } from "@shared/widgets/esquema"
import { GradeDeWidgets } from "@/components/widgets/widget"

// Galeria da biblioteca de widgets (PD-104), só em desenvolvimento (`npm run dev`, rota /dev/widgets, fora do login):
// um exemplo de cada tipo, para conferir o desenho em 1440 e 390 px. Não entra no build de produção.

export function GaleriaDeWidgets() {
  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-8">
      <header className="flex flex-col gap-1">
        <h1 className="font-display text-2xl font-semibold">Biblioteca de widgets</h1>
        <p className="text-sm text-muted-foreground">
          {EXEMPLOS.length} tipos: {EXEMPLOS.map((w) => NOME_DO_TIPO[w.tipo]).join(", ")}.
        </p>
      </header>
      <GradeDeWidgets widgets={EXEMPLOS} />
      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-semibold">No chat (compacto)</h2>
        <div className="max-w-sm">
          <GradeDeWidgets widgets={EXEMPLOS.filter((w) => ["grade_criativos", "numeros", "linha", "cascata_meta"].includes(w.tipo)).map((w) => ({ ...w, largura: 12 }))} cx={{ moeda: "BRL", somenteLeitura: false, compacto: true }} />
        </div>
      </section>
    </main>
  )
}
