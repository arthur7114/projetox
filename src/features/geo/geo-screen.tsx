import { m } from "motion/react"
import { ArrowUpRight, Minus, Plus, TriangleAlert } from "lucide-react"
import { Fragment, useMemo, type ReactNode } from "react"
import { Link } from "react-router"

import { EstadoVazio } from "@/components/domain/estado-vazio"
import { NumeroQueRola } from "@/components/movimento/numero-que-rola"
import { BarrasDaMarca, SinalDeTrabalho } from "@/components/movimento/sinal-de-trabalho"
import { CURVA, DURACAO, atrasoDaCascata } from "@/components/movimento/tokens"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { WidgetCartao, WidgetPendente } from "@/components/widgets/widget"
import { BarraNaCelula, Variacao } from "@/features/competitors/componentes"
import { ConfiguracaoPendente } from "@/features/competitors/configuracao-pendente"
import { CABECA, LINK, NUMERO, PRIMEIRA, ULTIMA } from "@/features/competitors/estilo"
import { Favicon } from "@/features/competitors/favicon"
import { comColeta, pct, pontos, SITE_DO_MOTOR } from "@/features/geo/abas"
import { AreaDoGeo, type ContextoDoGeo } from "@/features/geo/area"
import { Preparar } from "@/features/geo/preparar"
import { useFazerComAgente } from "@/features/geo/use-fazer-com-agente"
import { widgetsDoPainel } from "@/features/geo/widgets"
import { empresaAberta } from "@/lib/conta/empresa-aberta"
import { dataCurta, diaDaSemana, emOrdemDeAcao, MOTORES, NOME_DA_OPORTUNIDADE, NOME_DO_GRUPO, NOME_DO_MOTOR, type Mudanca, type MonitorDeGeo, type Painel } from "@/lib/conta/geo"
import { cn } from "@/lib/utils"
import { TIPO } from "@/styles/tipo"

// 17G Visão geral do Monitor de GEO/AEO (PD-220 a PD-224): onde a marca aparece quando alguém pergunta ao ChatGPT, ao
// Gemini e ao Google com IA, na coleta escolhida comparada com a anterior. No topo, três números com o n (Presença,
// Participação com a posição entre as marcas acompanhadas, Seu site como fonte); embaixo, o que mudou desde a coleta
// anterior e as 3 ações abertas de maior oportunidade, com Fazer com agente; depois a presença em cada IA com a
// evolução e as fontes que as IAs citam. Sem posição média (PD-121). Sem a DataForSEO, ou com ela parada, a
// Configuração pendente com a prévia das IAs (PD-176 · PD-221); sem pergunta ligada, Preparar a primeira coleta (17G.5).

export function GeoScreen() {
  return empresaAberta ? <AreaDoGeo empresa={empresaAberta}>{(c) => <VisaoGeral {...c} />}</AreaDoGeo> : null
}

function VisaoGeral(c: ContextoDoGeo) {
  const { dados } = c
  const p = dados.painel
  if (!dados.perguntas.some((q) => q.ativa)) return <Preparar {...c} />
  // Sem coleta para mostrar e sem fonte, a Configuração pendente; com coleta guardada, o painel dela continua valendo.
  if (!p && (dados.coleta === "pendente" || dados.coleta === "parada")) return <Pendente dados={dados} />
  return (
    <>
      {dados.coleta === "parada" ? <AvisoDaParada dados={dados} /> : dados.coleta === "pronta" ? <AvisoDaColeta dados={dados} /> : null}
      {!p ? <SemColeta dados={dados} /> : <PainelDoGeo painel={p} dados={dados} coleta={c.coleta} />}
    </>
  )
}

/**
 * Sem a DataForSEO, ou com ela parada do nosso lado e sem coleta para mostrar (PD-176 · PD-221): a prévia das IAs que o
 * monitor vai ler e o que a pessoa faz agora. A parada é da plataforma: a pessoa não tem o que consertar.
 */
function Pendente({ dados }: { dados: MonitorDeGeo }) {
  const n = dados.perguntas.filter((q) => q.ativa).length
  const motores = (dados.monitor.motores.length ? dados.monitor.motores : [...MOTORES]).map((x) => ({ nome: NOME_DO_MOTOR[x], dominio: SITE_DO_MOTOR[x] }))
  const parada = dados.coleta === "parada" ? dados.fonteParada : null
  return (
    <>
      <ConfiguracaoPendente
        titulo={parada ? "Coleta parada do nosso lado" : undefined}
        texto={
          parada
            ? `A coleta está parada do nosso lado desde ${dataCurta(parada.desde)}. ${n === 1 ? "A pergunta entra assim que ela voltar." : `As ${n} perguntas entram assim que ela voltar.`}`
            : `A coleta das respostas das IAs liga quando a plataforma terminar de configurar a fonte. ${n === 1 ? "A pergunta já está pronta" : `As ${n} perguntas já estão prontas`} para a primeira coleta.`
        }
        previa={{ tipo: "motores", motores }}
        acao={
          <Link to="/geo/perguntas" className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>
            Revisar as perguntas
          </Link>
        }
      />
      <PerguntasProntas dados={dados} titulo={dados.rodadas.length ? "Perguntas da próxima coleta" : "Perguntas da primeira coleta"} />
    </>
  )
}

/** Sem coleta ainda: as perguntas ligadas, por tema, com o lugar de cada IA em tracejado (a resposta chega ali). */
function PerguntasProntas({ dados, titulo }: { dados: MonitorDeGeo; titulo: string }) {
  const ativas = dados.perguntas.filter((q) => q.ativa)
  if (!ativas.length) return null
  const motores = dados.monitor.motores.length ? dados.monitor.motores : [...MOTORES]
  const nomeDoTema = (id: string | null) => dados.temas.find((t) => t.id === id)?.nome ?? ""
  const ordenadas = [...ativas].sort((a, b) => (nomeDoTema(a.tema) || "~").localeCompare(nomeDoTema(b.tema) || "~") || a.texto.localeCompare(b.texto))
  const visiveis = ordenadas.slice(0, 8)
  const temas = [...new Set(visiveis.map((q) => nomeDoTema(q.tema)))]
  return (
    <section aria-labelledby="perguntas-prontas" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id="perguntas-prontas" className={TIPO.secao}>
          {titulo}
        </h2>
        <Link to="/geo/perguntas" className={cn("text-sm", LINK)}>
          {ativas.length > visiveis.length ? `Ver as ${ativas.length}` : "Ver as perguntas"}
        </Link>
      </div>
      <Card className="gap-0 py-0">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className={cn(CABECA, PRIMEIRA)}>Pergunta</TableHead>
              {motores.map((x) => (
                <TableHead key={x} className={cn(CABECA, "max-md:hidden")}>
                  <span className="inline-flex items-center gap-1.5">
                    <Favicon dominio={SITE_DO_MOTOR[x]} nome={NOME_DO_MOTOR[x]} className="size-3.5" />
                    {NOME_DO_MOTOR[x]}
                  </span>
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {temas.map((t) => (
              <Fragment key={t}>
                {temas.length > 1 && (
                  <TableRow className="hover:bg-transparent">
                    <TableCell colSpan={motores.length + 1} className={cn(PRIMEIRA, "h-8 bg-muted/30 py-1 text-xs font-semibold text-ink-2")}>
                      {t || "Sem tema"}
                    </TableCell>
                  </TableRow>
                )}
                {visiveis
                  .filter((q) => nomeDoTema(q.tema) === t)
                  .map((q) => (
                    <TableRow key={q.id} className="hover:bg-muted/60">
                      <TableCell className={cn(PRIMEIRA, "max-w-96 py-2.5 whitespace-normal")}>{q.texto}</TableCell>
                      {motores.map((x) => (
                        <TableCell key={x} className="max-md:hidden">
                          <span aria-hidden className="block h-4 w-16 border-b-2 border-dashed border-brand-slate" />
                          <span className="sr-only">Sem coleta ainda</span>
                        </TableCell>
                      ))}
                    </TableRow>
                  ))}
              </Fragment>
            ))}
          </TableBody>
        </Table>
      </Card>
    </section>
  )
}

/** A coleta em andamento (as barras trabalhando e o progresso) ou a última que falhou. */
function AvisoDaColeta({ dados }: { dados: MonitorDeGeo }) {
  const aberta = dados.rodadas.find((r) => r.estado === "pedida" || r.estado === "coletando" || r.estado === "analisando")
  if (aberta) {
    const feito = aberta.respostas ? Math.round((100 * aberta.prontas) / aberta.respostas) : 0
    return (
      <Card size="sm" className="gap-3 px-5">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
          <SinalDeTrabalho fase={aberta.estado === "analisando" ? "Escrevendo as ações…" : "Coletando as respostas das IAs…"} className="text-sm font-medium" />
          <span className="text-[13px]/[18px] text-muted-foreground tabular-nums">
            {aberta.respostas ? `${aberta.prontas} de ${aberta.respostas} respostas` : "na fila"}, pode levar até 1 hora
          </span>
        </div>
        <Progress value={feito} aria-label="Andamento da coleta" />
      </Card>
    )
  }
  const ultima = dados.rodadas[0]
  if (ultima?.estado === "erro") {
    const motivo = ultima.erro ? MOTIVO_DA_FALHA[ultima.erro] : undefined
    const proxima = dados.monitor.ativo && dados.monitor.proximaEm ? `A próxima sai ${diaDaSemana(dados.monitor.proximaEm)}.` : "A agenda está desligada: use Rodar agora."
    return (
      <p role="status" className="rounded-xl bg-warn-subtle px-4 py-3 text-sm text-warn-strong">
        {motivo ? (
          <span>
            <span className="font-semibold">A coleta de {dataCurta(ultima.criadaEm)} não rodou:</span> {motivo}
          </span>
        ) : (
          <span>
            <span className="font-semibold">A coleta de {dataCurta(ultima.criadaEm)} não trouxe respostas.</span> {proxima}
          </span>
        )}
      </p>
    )
  }
  return null
}

/** Quando a DataForSEO recusou pela conta da plataforma: tentar de novo não resolve, e a pessoa sabe a quem avisar. */
const MOTIVO_DA_FALHA: Record<string, string> = {
  dataforseo_nao_verificada: "a DataForSEO, a fonte das respostas, só libera a coleta depois que a conta da plataforma é verificada. Avise a equipe da The Growth.",
  dataforseo_sem_saldo: "a conta da plataforma na DataForSEO, a fonte das respostas, ficou sem saldo. Avise a equipe da The Growth.",
  dataforseo_recusada: "a DataForSEO, a fonte das respostas, recusou o acesso da plataforma. Avise a equipe da The Growth.",
}

/** A coleta parada do nosso lado com um painel antigo na tela (PD-221): uma linha acima dele, sem alarme. */
function AvisoDaParada({ dados }: { dados: MonitorDeGeo }) {
  if (!dados.fonteParada) return null
  const n = dados.perguntas.filter((q) => q.ativa).length
  return (
    <Card size="sm" role="status" className="flex-row items-center gap-3 px-5">
      <BarrasDaMarca modo="parado" className="size-5 shrink-0" />
      <p className="text-sm">
        <span className="font-medium">A coleta está parada do nosso lado desde {dataCurta(dados.fonteParada.desde)}.</span>{" "}
        <span className="text-muted-foreground">
          {n === 1 ? "A pergunta entra" : `As ${n} perguntas entram`} assim que ela voltar. Abaixo, a última coleta pronta.
        </span>
      </p>
    </Card>
  )
}

/** O vazio da base (EstadoVazio) num cartão, com o contorno da tabela por pergunta atrás da mensagem. */
function Vazio({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <Card className="py-0">
      <EstadoVazio titulo={titulo} forma="tabela">
        {children}
      </EstadoVazio>
    </Card>
  )
}

function SemColeta({ dados }: { dados: MonitorDeGeo }) {
  const aberta = dados.rodadas.some((r) => r.estado === "pedida" || r.estado === "coletando" || r.estado === "analisando")
  // Fechou pronta sem painel: nenhuma IA respondeu às perguntas ligadas.
  const pronta = dados.rodadas.find((r) => r.estado === "pronta")
  if (pronta && !aberta) {
    return <Vazio titulo="A coleta não trouxe respostas">Na coleta de {dataCurta(pronta.criadaEm)}, nenhuma IA respondeu às perguntas ligadas. A próxima sai na agenda, ou use Rodar agora.</Vazio>
  }
  // Já houve coleta (aberta ou que falhou): as perguntas que entram, nunca "Nenhuma coleta ainda" (PD-221).
  if (dados.rodadas.length) {
    return <PerguntasProntas dados={dados} titulo={aberta ? "Perguntas desta coleta" : "Perguntas da próxima coleta"} />
  }
  return (
    <Vazio titulo="Nenhuma coleta ainda">
      {dados.monitor.ativo && dados.monitor.proximaEm ? `A primeira sai ${diaDaSemana(dados.monitor.proximaEm)}, ou agora, em Rodar agora.` : "A agenda está desligada: use Rodar agora ou ligue a agenda em Configurar."}
    </Vazio>
  )
}

/** O painel da coleta escolhida. */
function PainelDoGeo({ painel: p, dados, coleta }: { painel: Painel; dados: MonitorDeGeo; coleta: string | null }) {
  const w = useMemo(() => widgetsDoPainel(p, dados.acoes), [p, dados.acoes])
  return (
    <>
      <AindaNaoAparece painel={p} dados={dados} coleta={coleta} />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <CartaoPresenca painel={p} />
        <CartaoParticipacao painel={p} />
        <CartaoSite painel={p} />
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-start">
        <OQueMudou painel={p} coleta={coleta} className="lg:col-span-7" />
        <FacaEstaSemana dados={dados} coleta={coleta} className="lg:col-span-5" />
      </div>
      <PresencaPorIa painel={p} />
      {w.evolucao ? <WidgetCartao w={{ ...w.evolucao, largura: 12 }} /> : <WidgetPendente titulo="Evolução da presença" estado="vazio" rodape="A linha aparece a partir da segunda coleta." altura="h-24" largura={12} />}
      <Fontes painel={p} />
    </>
  )
}

/**
 * A coleta funcionou e a marca não aparece em nenhuma resposta (contrato 17G, 24/10): com os três números em zero, a
 * tela parecia quebrada. A manchete diz que a coleta rodou, quantas respostas vieram, quem as IAs citam no lugar e
 * leva às perguntas em que dá para entrar. Some quando a marca aparece em pelo menos uma resposta.
 */
function AindaNaoAparece({ painel: p, dados, coleta }: { painel: Painel; dados: MonitorDeGeo; coleta: string | null }) {
  if (p.rodada.estado !== "pronta" || p.respostas.validas === 0 || (p.presenca.valor ?? 0) > 0) return null
  const marca = dados.marcas.find((x) => x.tipo === "propria")?.nome ?? empresaAberta?.nome ?? "sua marca"
  const ias = p.porMotor.filter((x) => x.presenca.base > 0).length
  const citadas = p.marcas.filter((x) => x.tipo !== "propria" && x.respostas > 0).sort((a, b) => b.respostas - a.respostas).slice(0, 3)
  const lista = citadas.map((x) => `${x.nome} (${x.respostas})`)
  const quem = lista.length > 1 ? `${lista.slice(0, -1).join(", ")} e ${lista[lista.length - 1]}` : lista[0]
  const perguntas = `${comColeta("/geo/perguntas", coleta)}${coleta ? "&" : "?"}filtro=sem_voce`
  return (
    <Card className="gap-3 px-6" role="region" aria-labelledby="ainda-nao-aparece" data-slot="geo-ainda-nao-aparece">
      <h2 id="ainda-nao-aparece" className={TIPO.tituloDoCartao}>
        A coleta funcionou. {marca} ainda não aparece nas respostas.
      </h2>
      <p className="max-w-[72ch] text-sm text-pretty text-ink-2">
        Em {dataCurta(p.rodada.em)}, {ias === 1 ? "uma IA respondeu" : `${ias} IAs responderam`} {p.respostas.validas} {p.respostas.validas === 1 ? "vez" : "vezes"} às suas perguntas e nenhuma resposta citou {marca}.
        {quem ? ` No lugar, elas citam ${quem}.` : ""} É o ponto de partida: as ações abaixo dizem por onde começar a aparecer.
      </p>
      <Link to={perguntas} className={cn("w-fit text-sm", LINK)}>
        Ver o que cada IA respondeu
      </Link>
    </Card>
  )
}

/** Um número do topo: o título, o valor que rola, a variação e a linha do n. */
function Numero({ id, titulo, valor, variacao, base, children }: { id: string; titulo: string; valor: string; variacao?: ReturnType<typeof pontos>; base: ReactNode; children?: ReactNode }) {
  return (
    <Card className="gap-4 px-6" role="region" aria-labelledby={id}>
      <h2 id={id} className={TIPO.tituloDoCartao}>
        {titulo}
      </h2>
      <div className="flex flex-col gap-1.5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <NumeroQueRola valor={valor} className={TIPO.numeroDestaque} />
          {variacao && (
            <span title={variacao.nome}>
              <Variacao texto={variacao.texto} tom={variacao.tom} />
              <span className="sr-only">, {variacao.nome}</span>
            </span>
          )}
        </div>
        <p className="text-sm text-ink-2">{base}</p>
      </div>
      {children}
    </Card>
  )
}

function CartaoPresenca({ painel: p }: { painel: Painel }) {
  const com = Math.round(((p.presenca.valor ?? 0) * p.presenca.base) / 100)
  return (
    <Numero id="presenca" titulo="Presença" valor={pct(p.presenca.valor)} variacao={pontos(p.presenca.valor, p.presenca.anterior)} base={`A marca aparece em ${com} de ${p.presenca.base} respostas.`} />
  )
}

/** As cores da participação: a sua marca no azul do "agora", os concorrentes nas séries extras, o resto em névoa. */
const COR_DA_MARCA = ["bg-chart-1", "bg-chart-3", "bg-chart-4", "bg-chart-2"]

function CartaoParticipacao({ painel: p }: { painel: Painel }) {
  const acompanhadas = p.marcas.filter((x) => x.tipo !== "outra").sort((a, b) => b.respostas - a.respostas)
  const posicao = acompanhadas.findIndex((x) => x.tipo === "propria") + 1
  // As marcas que as IAs citam sem que a empresa acompanhe: muitas vezes é o concorrente de verdade.
  const outras = p.marcas.filter((x) => x.tipo === "outra").slice(0, 4)
  const marcas = acompanhadas.filter((x) => (x.participacao ?? 0) > 0).sort((a, b) => (b.tipo === "propria" ? 1 : 0) - (a.tipo === "propria" ? 1 : 0) || (b.participacao ?? 0) - (a.participacao ?? 0))
  const fatias = marcas.slice(0, 5).map((x, i) => {
    const outros = marcas.slice(0, i).filter((y) => y.tipo !== "propria").length
    return { nome: x.tipo === "propria" ? `${x.nome} (você)` : x.nome, valor: x.participacao ?? 0, cor: x.tipo === "propria" ? "bg-chart-5" : (COR_DA_MARCA[outros] ?? "bg-brand-slate") }
  })
  const resto = Math.max(0, 100 - fatias.reduce((s, f) => s + f.valor, 0))
  if (resto >= 1 && fatias.length) fatias.push({ nome: "Outras", valor: resto, cor: "bg-brand-slate/50" })
  return (
    <Numero
      id="participacao"
      titulo="Participação"
      valor={pct(p.participacao.valor)}
      variacao={pontos(p.participacao.valor, p.participacao.anterior)}
      base={
        p.participacao.valor === null
          ? acompanhadas.length > 1
            ? "Nenhuma marca acompanhada apareceu nesta coleta."
            : "Acompanhe um concorrente para comparar."
          : acompanhadas.length > 1 && posicao > 0
            ? `${posicao}ª de ${acompanhadas.length} marcas acompanhadas.`
            : "Acompanhe um concorrente para comparar."
      }
    >
      {fatias.length > 0 && (
        <div className="flex flex-col gap-2.5 border-t border-border pt-4">
          <m.div
            aria-hidden
            className="flex h-2.5 origin-left gap-0.5 overflow-hidden rounded-full"
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: DURACAO.dado, ease: CURVA.chegada, delay: 0.15 }}
          >
            {fatias.map((f) => (
              <span key={f.nome} className={cn("h-full first:rounded-l-full last:rounded-r-full", f.cor)} style={{ width: `${f.valor}%` }} />
            ))}
          </m.div>
          <ul className="grid grid-cols-1 gap-x-4 gap-y-1 text-[13px]/[18px] sm:grid-cols-2">
            {fatias.map((f) => (
              <li key={f.nome} className="flex min-w-0 items-center gap-2">
                <span aria-hidden className={cn("size-2 shrink-0 rounded-full", f.cor)} />
                <span className={cn("truncate", f.nome.endsWith("(você)") ? "font-medium" : "text-ink-2")}>{f.nome}</span>
                <span className="ml-auto tabular-nums text-muted-foreground">{pct(f.valor)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {outras.length > 0 && (
        <div className="flex flex-col gap-1.5 border-t border-border pt-4 text-[13px]/[18px]">
          <span className="text-muted-foreground">As IAs também citam</span>
          <span className="text-ink-2">{outras.map((x) => `${x.nome} (${x.respostas})`).join(", ")}</span>
          <Link to="?configurar=1" className={cn("w-fit", LINK)}>
            Acompanhar uma delas
          </Link>
        </div>
      )}
    </Numero>
  )
}

function CartaoSite({ painel: p }: { painel: Painel }) {
  const rival = p.dominios.find((d) => d.marca?.tipo === "concorrente")
  const n = p.fontes.respostasComVoce
  return (
    <Numero
      id="seu-site"
      titulo="Seu site como fonte"
      valor={String(n)}
      base={p.fontes.respostasComFonte ? `${n === 1 ? "resposta cita" : "respostas citam"} o seu site, de ${p.fontes.respostasComFonte} com fonte.` : "Nenhuma resposta desta coleta citou fonte."}
    >
      {rival?.marca && (
        <p className="flex items-center gap-2 border-t border-border pt-4 text-[13px]/[18px] text-ink-2">
          <Favicon dominio={rival.dominio} />
          <span className="min-w-0 truncate">
            O site de {rival.marca.nome} aparece em {rival.respostas} {rival.respostas === 1 ? "resposta" : "respostas"}.
          </span>
        </p>
      )}
    </Numero>
  )
}

function textoDaMudanca(x: Mudanca): string {
  if (x.tipo === "entrou") return "passou a citar você"
  if (x.tipo === "saiu") return "deixou de citar você"
  return `passou a citar ${x.marca?.nome ?? "um concorrente"}, e não você`
}

/** O que mudou desde a coleta anterior, por pergunta e IA (PD-220): a manchete da semana. */
function OQueMudou({ painel: p, coleta, className }: { painel: Painel; coleta: string | null; className?: string }) {
  return (
    <Card className={cn("gap-4 px-5", className)} role="region" aria-labelledby="o-que-mudou">
      <h2 id="o-que-mudou" className={TIPO.tituloDoCartao}>
        {p.anterior ? `O que mudou desde ${dataCurta(p.anterior.em)}` : "O que mudou"}
      </h2>
      {!p.anterior ? (
        <p className="text-sm text-muted-foreground">A comparação começa na próxima coleta.</p>
      ) : p.mudancas.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nenhuma IA mudou o que diz nas suas perguntas.</p>
      ) : (
        <ul className="flex flex-col divide-y divide-border">
          {p.mudancas.map((x, i) => {
            const Icone = x.tipo === "entrou" ? Plus : x.tipo === "saiu" ? Minus : TriangleAlert
            const corpo = (
              <>
                <Icone aria-hidden className={cn("mt-0.5 size-4 shrink-0", x.tipo === "entrou" ? "text-good" : x.tipo === "saiu" ? "text-bad" : "text-warn-strong")} />
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="text-sm">
                    <span className="font-medium">{NOME_DO_MOTOR[x.motor]}</span> {textoDaMudanca(x)}
                  </span>
                  <span className="truncate text-[13px]/[18px] text-muted-foreground">“{x.texto}”</span>
                </span>
              </>
            )
            return (
              <li key={`${x.tipo}-${x.pergunta ?? x.texto}-${x.motor}-${x.marca?.id ?? i}`} className="py-2.5 first:pt-0 last:pb-0">
                {x.pergunta ? (
                  <Link to={`${comColeta("/geo/perguntas", coleta)}${coleta ? "&" : "?"}pergunta=${x.pergunta}`} className="flex items-start gap-2.5 rounded-sm outline-none hover:bg-muted/40 focus-visible:ring-2 focus-visible:ring-ring">
                    {corpo}
                  </Link>
                ) : (
                  <span className="flex items-start gap-2.5">{corpo}</span>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </Card>
  )
}

/** As 3 ações abertas de maior oportunidade (PD-224), com Fazer com agente. */
function FacaEstaSemana({ dados, coleta, className }: { dados: MonitorDeGeo; coleta: string | null; className?: string }) {
  const fazer = useFazerComAgente(dados)
  const abertas = emOrdemDeAcao(dados.acoes.filter((a) => a.estado === "a_fazer" || a.estado === "andamento"))
  return (
    <Card className={cn("gap-4 px-5", className)} role="region" aria-labelledby="faca-esta-semana">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="faca-esta-semana" className={TIPO.tituloDoCartao}>
          Faça esta semana
        </h2>
        {dados.acoes.length > 0 && (
          <Link to={comColeta("/geo/acoes", coleta)} className={cn("text-sm", LINK)}>
            Todas as ações{abertas.length > 3 ? ` (${abertas.length})` : ""}
          </Link>
        )}
      </div>
      {abertas.length === 0 ? (
        <p className="text-sm text-muted-foreground">{dados.acoes.length ? "Nenhuma ação aberta. A próxima coleta pode trazer outras." : "As ações chegam com a próxima coleta."}</p>
      ) : (
        <ol className="flex flex-col divide-y divide-border">
          {abertas.slice(0, 3).map((a, i) => (
            <li key={a.id} className="grid grid-cols-[1.5rem_minmax(0,1fr)] gap-x-2 py-3 first:pt-0 last:pb-0">
              <span className="font-display text-base leading-5 font-semibold text-muted-foreground tabular-nums">{i + 1}</span>
              <span className="flex min-w-0 flex-col gap-1.5">
                <span className="text-sm font-semibold">{a.titulo}</span>
                <span className="text-[13px]/[18px] text-muted-foreground">
                  {NOME_DO_GRUPO[a.grupo]} · oportunidade {NOME_DA_OPORTUNIDADE[a.oportunidade]}
                  {a.estado === "andamento" ? " · em andamento" : ""}
                </span>
                <span>
                  <Button size="xs" variant="outline" onClick={() => void fazer(a)}>
                    Fazer com agente
                  </Button>
                </span>
              </span>
            </li>
          ))}
        </ol>
      )}
    </Card>
  )
}

/** A presença em cada IA, com o logotipo dela, a variação e a barra que cresce uma vez. */
function PresencaPorIa({ painel: p }: { painel: Painel }) {
  return (
    <section aria-labelledby="presenca-por-ia" className="flex min-w-0 flex-col gap-4">
      <h2 id="presenca-por-ia" className={TIPO.secao}>
        Presença em cada IA
      </h2>
      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {p.porMotor.map((x, i) => {
          const d = pontos(x.presenca.valor, x.anterior)
          const semBase = x.presenca.base === 0
          return (
            <li key={x.motor} className="flex flex-col gap-3 rounded-xl bg-card p-5 shadow-xs ring-1 ring-foreground/10">
              <span className="flex min-w-0 items-center gap-2 text-sm font-medium">
                <Favicon dominio={SITE_DO_MOTOR[x.motor]} nome={NOME_DO_MOTOR[x.motor]} className="size-5" />
                <span className="truncate">{NOME_DO_MOTOR[x.motor]}</span>
              </span>
              {semBase ? (
                <p className="text-sm text-muted-foreground">{x.falhas > 0 ? `A coleta falhou nesta IA (${x.falhas} ${x.falhas === 1 ? "pergunta" : "perguntas"}).` : "Sem resposta de IA nesta coleta."}</p>
              ) : (
                <>
                  <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <NumeroQueRola valor={pct(x.presenca.valor)} className={TIPO.kpi} />
                    {d && (
                      <span title={d.nome}>
                        <Variacao texto={d.texto} tom={d.tom} />
                        <span className="sr-only">, {d.nome}</span>
                      </span>
                    )}
                  </span>
                  <span aria-hidden className="h-1.5 overflow-hidden rounded-full bg-muted">
                    <m.span
                      className="block h-full origin-left rounded-full bg-chart-5"
                      style={{ width: `${Math.max(2, x.presenca.valor ?? 0)}%` }}
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{ duration: DURACAO.dado, ease: CURVA.chegada, delay: 0.15 + atrasoDaCascata(i) }}
                    />
                  </span>
                  <span className="text-xs text-muted-foreground">
                    em {Math.round(((x.presenca.valor ?? 0) * x.presenca.base) / 100)} de {x.presenca.base} respostas
                    {x.semIa > 0 && `, ${x.semIa} sem resposta de IA`}
                  </span>
                </>
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}

/** As fontes que as respostas usam: o site com o ícone, de quem é, a barra de contagem e a página mais citada. */
function Fontes({ painel: p }: { painel: Painel }) {
  const lista = p.dominios.slice(0, 10)
  const mais = Math.max(0, ...lista.map((d) => d.respostas))
  return (
    <Card className="gap-0 pb-0" role="region" aria-labelledby="fontes-citadas">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 px-5 pb-4">
        <h2 id="fontes-citadas" className={TIPO.tituloDoCartao}>
          Fontes que as IAs citam
        </h2>
        <span className="text-xs text-muted-foreground tabular-nums">
          {p.fontes.dominios} sites em {p.fontes.respostasComFonte} respostas
        </span>
      </div>
      {lista.length === 0 ? (
        <p className="px-5 pb-5 text-sm text-muted-foreground">Nenhuma resposta desta coleta citou fonte.</p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className={cn(CABECA, PRIMEIRA)}>Site</TableHead>
              <TableHead className={cn(CABECA, NUMERO)}>Respostas</TableHead>
              <TableHead className={cn(CABECA, ULTIMA, "max-sm:hidden")}>Página mais citada</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {lista.map((d) => {
              const pagina = d.paginas[0]
              return (
                <TableRow key={d.dominio} className="hover:bg-muted/60">
                  <TableCell className={cn(PRIMEIRA, "py-2.5")}>
                    <span className="flex min-w-0 items-center gap-2">
                      <Favicon dominio={d.dominio} />
                      <span className="truncate font-medium">{d.dominio}</span>
                      {d.marca && (
                        <span className={cn("shrink-0 rounded-[5.2px] px-1.5 py-0.5 text-[11px]/[14px] font-medium", d.marca.tipo === "propria" ? "bg-primary-subtle text-primary-hover" : "bg-muted text-ink-2")}>
                          {d.marca.tipo === "propria" ? "Seu site" : d.marca.nome}
                        </span>
                      )}
                    </span>
                  </TableCell>
                  <TableCell className="w-32">
                    <BarraNaCelula valor={d.respostas} maximo={mais}>
                      {d.respostas}
                    </BarraNaCelula>
                  </TableCell>
                  <TableCell className={cn(ULTIMA, "max-w-0 max-sm:hidden")}>
                    {pagina ? (
                      <a href={pagina.url} target="_blank" rel="noreferrer noopener" className="flex min-w-0 items-center gap-1 text-[13px]/[18px] text-ink-2 hover:text-link hover:underline">
                        <span className="truncate">{pagina.titulo ?? pagina.url.replace(/^https?:\/\//, "")}</span>
                        <ArrowUpRight aria-hidden className="size-3.5 shrink-0" />
                      </a>
                    ) : (
                      "—"
                    )}
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      )}
    </Card>
  )
}
