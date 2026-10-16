/**
 * Faixa das áreas em Beta (PD-087, exceção: Análise competitiva e Monitor de GEO). A área mostra dados de exemplo para
 * a pessoa conhecer o que vem, e a faixa no topo diz isso antes de qualquer número: marca fictícia, nada da empresa.
 */
export function FaixaBeta() {
  return (
    <p role="note" className="flex flex-wrap items-baseline gap-x-2 gap-y-1 rounded-xl bg-card px-4 py-3 text-sm ring-1 ring-foreground/10">
      <span className="font-medium">Beta · dados de exemplo para você conhecer a área.</span>
      <span className="text-muted-foreground">O monitoramento da sua marca ainda não está ligado.</span>
    </p>
  )
}
