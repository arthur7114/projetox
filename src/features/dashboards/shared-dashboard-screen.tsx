import { useEffect } from "react"
import { useParams } from "react-router"

import { BrandWordmark } from "@/components/shell/brand-mark"
import { Skeleton } from "@/components/ui/skeleton"
import { GradeDePecas } from "@/features/dashboards/components/pecas"
import { diaDoInstante, ROTULO_DA_COMPARACAO, textoDoDadoAte } from "@/features/dashboards/textos"
import { useDashboardCompartilhado } from "@/lib/conta/dashboards"
import { faixa } from "@/lib/conta/periodo"

// 16.3 Dashboard compartilhado (PD-070 · PD-091 · PD-096 · contrato 16.3): fora da shell e sem login. O link abre o
// dashboard vivo (as peças de agora, o dado da última sincronização) no período móvel escolhido ao compartilhar. Link
// revogado, de empresa arquivada ou inválido: a mesma mensagem, sem dizer qual (quem tem o link não precisa saber).

/** Página de link: fora dos buscadores enquanto aberta (a API também manda `noindex`). */
function useSemIndice(titulo: string | null) {
  useEffect(() => {
    const meta = document.createElement("meta")
    meta.name = "robots"
    meta.content = "noindex, nofollow"
    document.head.appendChild(meta)
    return () => meta.remove()
  }, [])
  useEffect(() => {
    if (!titulo) return
    const antes = document.title
    document.title = `${titulo} · The Growth OS`
    return () => {
      document.title = antes
    }
  }, [titulo])
}

export function SharedDashboardScreen() {
  const { token = "" } = useParams()
  const { dados, erro, carregando } = useDashboardCompartilhado(token || null)
  useSemIndice(dados?.titulo ?? null)
  const dadoAte = textoDoDadoAte(dados?.dadoAte ?? null)
  const semDado = dados && dados.fonte.estado !== "pronto"

  return (
    <div className="min-h-dvh bg-muted">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-8 sm:px-6">
        <header className="flex flex-col gap-4">
          <BrandWordmark className="h-5 w-auto self-start" />
          {dados ? (
            <div className="flex flex-col gap-1">
              <h1 className="font-display text-2xl font-semibold">{dados.titulo}</h1>
              <p className="text-sm text-muted-foreground">
                {dados.empresa} · {dados.periodo.rotulo} ({faixa(dados.periodo.de, dados.periodo.ate)})
              </p>
              {dadoAte && <p className="text-xs text-muted-foreground">Meta Ads, {dadoAte}</p>}
            </div>
          ) : carregando || (!erro && token) ? (
            <div className="flex flex-col gap-2" aria-busy>
              <Skeleton className="h-8 w-64" />
              <Skeleton className="h-4 w-48" />
            </div>
          ) : (
            <div className="flex flex-col gap-1">
              <h1 className="font-display text-2xl font-semibold">{erro === "muitos_pedidos" ? "Muitas aberturas seguidas." : erro === "sem_conexao" || erro === "erro_interno" ? "Não foi possível abrir agora." : "Este link não está mais disponível."}</h1>
              <p className="text-sm text-muted-foreground">
                {erro === "muitos_pedidos" ? "Tente de novo em um minuto." : erro === "sem_conexao" || erro === "erro_interno" ? "Tente de novo em instantes." : "Peça um link novo a quem compartilhou o dashboard."}
              </p>
            </div>
          )}
        </header>

        {dados && semDado && <p className="rounded-xl border border-dashed border-brand-slate/60 bg-card/60 px-4 py-3 text-sm text-muted-foreground">Os números da Meta Ads ainda não chegaram. Volte mais tarde.</p>}
        {/* O dashboard ficou sem peça que a empresa leia, ou mudou depois do link: diz isso em vez de abrir em branco. */}
        {dados && !semDado && !dados.pecas.length && (
          <p className="rounded-xl border border-dashed border-brand-slate/60 bg-card/60 px-4 py-3 text-sm text-muted-foreground">Este dashboard não tem peças para mostrar agora. Peça um link novo a quem compartilhou.</p>
        )}
        {dados && !semDado && dados.pecas.length > 0 && <GradeDePecas pecas={dados.pecas} dados={dados.dados} moeda={dados.moeda} comparacao={ROTULO_DA_COMPARACAO.anterior} carregando={false} ate={dados.dadoAte?.dia ?? null} somenteLeitura />}
        {!dados && carregando && <Skeleton className="h-64 w-full" />}

        {dados && (
          <p className="text-xs text-muted-foreground">
            Compartilhado {dados.compartilhadoPor ? `por ${dados.compartilhadoPor} ` : ""}em {diaDoInstante(dados.em)}. Só leitura.
          </p>
        )}
      </div>
    </div>
  )
}
