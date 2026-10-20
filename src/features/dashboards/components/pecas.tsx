import { WidgetCartao, WidgetPendente } from "@/components/widgets/widget"
import { rodapeDaPeca } from "@/features/dashboards/textos"
import { totalDaPeca, widgetDaPeca } from "@/features/dashboards/widgets-das-pecas"
import type { DadosDaPeca, Peca } from "@/lib/conta/dashboards"

// As peças de um dashboard (contrato 16.1 · PD-091) desenhadas pela biblioteca de widgets (PD-104): cada peça e o dado
// que a API calculou para o período (`POST /dados` ou o link público) viram um widget (`widgetDaPeca`). A mesma grade
// serve à prévia da conversa (16.2), ao dashboard (16.1) e à página compartilhada (16.3, só leitura, sem link para dentro).

const ALTURA: Record<Peca["tipo"], string> = { numeros: "h-16", barras: "h-48", tabela: "h-48", serie: "h-48" }
const PLURAL: Record<string, string> = { campanha: "campanhas", conjunto: "conjuntos", anuncio: "anúncios", dia: "dias", canal: "canais", campanha_site: "campanhas", consulta: "consultas", pagina: "páginas", produto: "produtos", etapa: "etapas" }

/** A grade de 12 colunas com as peças, na ordem do dashboard. */
export function GradeDePecas({
  pecas,
  dados,
  moeda,
  comparacao,
  carregando,
  somenteLeitura = false,
  ate = null,
}: {
  pecas: Peca[]
  /** O dado de cada peça (pelo id); `null` enquanto carrega ou se a leitura falhou. */
  dados: DadosDaPeca[] | null
  moeda: string
  comparacao: string | null
  carregando: boolean
  somenteLeitura?: boolean
  /** O último dia com dado ("dados até"). */
  ate?: string | null
}) {
  const porId = new Map((dados ?? []).map((d) => [d.id, d]))
  const cx = { moeda, somenteLeitura, compacto: false }
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      {pecas.map((p) => {
        const d = porId.get(p.id)
        if (!d) return <WidgetPendente key={p.id} titulo={p.titulo} largura={p.largura} estado={carregando ? "carregando" : "erro"} rodape={rodapeDaPeca(p)} altura={ALTURA[p.tipo]} />
        if ("erro" in d) return <WidgetPendente key={p.id} titulo={p.titulo} largura={p.largura} estado="erro" rodape={rodapeDaPeca(p)} />
        const w = widgetDaPeca(p, d, { comparacao, somenteLeitura, ate, moeda })
        if (!w) return <WidgetPendente key={p.id} titulo={p.titulo} largura={p.largura} estado="vazio" rodape={rodapeDaPeca(p)} vazio={`Nenhum dado de ${PLURAL[p.dimensao ?? "campanha"] ?? "linhas"} no período${p.filtro ? " com esse filtro" : ""}.`} />
        return <WidgetCartao key={p.id} w={w} cx={cx} extra={totalDaPeca(p, d)} />
      })}
    </div>
  )
}
