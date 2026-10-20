import { rotuloDaCategoria } from "@shared/widgets/calculos"
import { FalhaDeLeitura } from "@/components/domain/falha-de-leitura"
import { Panel } from "@/components/domain/panel"
import { Skeleton } from "@/components/ui/skeleton"
import { CartaoDoCriativo } from "@/components/widgets/cartoes"
import { CONTEXTO_PADRAO } from "@/components/widgets/estilo"
import { linkDoCriativo, useMelhoresCriativos } from "@/lib/conta/criativos"

// O histórico dos melhores criativos da conta (requisitos do William › 02 · PD-154), no Desempenho: os criativos acima
// da média da própria campanha em todo o histórico importado (13 meses), do menor custo por resultado relativo ao maior.
// Cada cartão abre o detalhe do criativo na campanha dele.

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
        lido.erro ? <FalhaDeLeitura oque="o histórico dos criativos" erro={lido.erro} tentar={lido.recarregar} /> : <Skeleton className="h-40 w-full" />
      ) : !lista.length ? (
        <p className="text-sm text-muted-foreground">Ainda não há criativo acima da média da campanha no histórico da conta.</p>
      ) : (
        <ul aria-label="Melhores criativos da conta" className="grid grid-cols-2 gap-3 @2xl:grid-cols-4">
          {lista.map((a) => {
            const custo = a.numeros.find((x) => x.id === "custo")
            const res = a.numeros.find((x) => x.id === "resultado")
            const inv = a.numeros.find((x) => x.id === "investimento")
            return (
              <li key={a.id} className="flex">
                <CartaoDoCriativo
                  cx={cx}
                  c={{
                    id: a.id,
                    nome: a.nome,
                    miniatura: a.miniatura,
                    ...(a.formato ? { formato: a.formato } : {}),
                    detalhe: a.custoRelativo !== null ? `${a.resultado.custo} ${Math.round((1 - a.custoRelativo) * 100)}% abaixo da campanha` : undefined,
                    ...(a.avaliacao ? { selo: { tom: a.avaliacao.tom, texto: a.avaliacao.texto } } : {}),
                    metricas: [inv, res, custo].filter((x): x is NonNullable<typeof x> => !!x).map((x) => ({ rotulo: x.rotulo, valor: x.valor, unidade: x.unidade })),
                    ...(a.campanha ? { link: linkDoCriativo(a.campanha, a.id) } : {}),
                  }}
                />
              </li>
            )
          })}
        </ul>
      )}
    </Panel>
  )
}
