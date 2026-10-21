import { rotuloDaCategoria } from "@shared/widgets/calculos"
import type { Criativo as CartaoDeCriativo } from "@shared/widgets/esquema"
import { EstadoVazio } from "@/components/domain/estado-vazio"
import { FalhaDeLeitura } from "@/components/domain/falha-de-leitura"
import { Panel } from "@/components/domain/panel"
import { Skeleton } from "@/components/ui/skeleton"
import { CONTEXTO_PADRAO } from "@/components/widgets/estilo"
import { GradeDeCriativos } from "@/features/performance/criativos/grade-de-criativos"
import { linkDoCriativo, useMelhoresCriativos } from "@/lib/conta/criativos"
import { cn } from "@/lib/utils"

// O histórico dos melhores criativos da conta (requisitos do William › 02 · PD-154 · PD-173), no Desempenho: os criativos
// acima da média da própria campanha em todo o histórico importado (13 meses), do menor custo por resultado relativo ao
// maior. Na mesma grade da campanha, com a miniatura que sobe; cada cartão abre o detalhe do criativo na campanha dele.

type Melhor = NonNullable<ReturnType<typeof useMelhoresCriativos>["dados"]>["criativos"][number]

function cartaoDe(a: Melhor): CartaoDeCriativo {
  // As quatro da grade da campanha, na mesma ordem: o 2 × 2 do cartão fica cheio, sem buraco embaixo.
  const numeros = ["investimento", "resultado", "custo", "ctr"].map((id) => a.numeros.find((x) => x.id === id)).filter((x): x is NonNullable<typeof x> => !!x)
  return {
    id: a.id,
    nome: a.nome,
    miniatura: a.miniatura,
    ...(a.formato ? { formato: a.formato } : {}),
    // Curto, para caber numa linha do cartão de 220 px: o custo já tem o nome na métrica logo abaixo.
    detalhe: a.custoRelativo !== null ? `Custo ${Math.round((1 - a.custoRelativo) * 100)}% abaixo da campanha` : undefined,
    ...(a.avaliacao ? { selo: { tom: a.avaliacao.tom, texto: a.avaliacao.texto } } : {}),
    metricas: numeros.map((x) => ({ rotulo: x.rotulo, valor: x.valor, unidade: x.unidade })),
    ...((a.ultimos7 ?? []).length > 1 ? { sparkline: a.ultimos7.map((d) => d.resultado) } : {}),
    ...(a.campanha ? { link: linkDoCriativo(a.campanha, a.id) } : {}),
  }
}

export function MelhoresCriativos({ empresa, ate, moeda }: { empresa: string; ate: string; moeda: string }) {
  const lido = useMelhoresCriativos(empresa, ate)
  const cx = { ...CONTEXTO_PADRAO, moeda }
  const lista = lido.dados?.criativos ?? []
  return (
    <Panel
      title="Melhores criativos da conta"
      titleId="melhores-criativos"
      meta={lido.dados ? `de ${rotuloDaCategoria(lido.dados.periodo.de)} a ${rotuloDaCategoria(lido.dados.periodo.ate)}, comparados dentro da campanha` : undefined}
      contentClassName="@container"
    >
      {!lido.dados ? (
        lido.erro ? (
          <FalhaDeLeitura oque="o histórico dos criativos" erro={lido.erro} tentar={lido.recarregar} />
        ) : (
          <div aria-busy className="grid grid-cols-[repeat(auto-fill,minmax(13.75rem,1fr))] gap-4">
            {Array.from({ length: 4 }, (_, i) => (
              <Skeleton key={i} className={cn("aspect-[1/2] w-full rounded-xl", i > 1 && "@max-2xl:hidden")} />
            ))}
          </div>
        )
      ) : !lista.length ? (
        <EstadoVazio forma="grade" nivel={3} titulo="Nenhum criativo acima da média ainda">
          Ainda não há criativo acima da média da campanha no histórico da conta. Os que gastarem menos por resultado que a média da própria campanha aparecem aqui.
        </EstadoVazio>
      ) : (
        <GradeDeCriativos cartoes={lista.map(cartaoDe)} cx={cx} rotulo="Melhores criativos da conta" />
      )}
    </Panel>
  )
}
