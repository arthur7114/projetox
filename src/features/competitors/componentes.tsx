import { CircleAlert } from "lucide-react"
import { useState, type FormEvent, type ReactNode } from "react"
import { NavLink } from "react-router"

import { ExplorerSubNav } from "@/components/domain/explorer-controls"
import { BarrasDaMarca } from "@/components/movimento/sinal-de-trabalho"
import { NumeroQueRola } from "@/components/movimento/numero-que-rola"
import { CabecalhoDaPagina } from "@/components/shell/cabecalho-da-pagina"
import { TagDeVariacao } from "@/components/widgets/tom"
import { SUBNAV_ACTIVE, SUBNAV_ITEM } from "@/components/domain/subnav"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { MiniLinha } from "@/components/widgets/mini-linha"
import { ABAS_DO_MERCADO } from "@/features/competitors/abas"
import { ConfiguracaoPendente, type PreviaDoPendente } from "@/features/competitors/configuracao-pendente"
import { compacto, mesCurto, numero, reais, textoDoErroDoMercado, type Intencao, type VisaoDoDominio } from "@/lib/conta/mercado"
import { cn } from "@/lib/utils"
import { TIPO } from "@/styles/tipo"

// Peças comuns das telas de Mercado › Concorrentes (PD-110 · PD-113): o cabeçalho com as abas (Concorrentes, Anúncios e
// as telas do Ubersuggest), a busca por domínio ou palavra, o estado de quando a consulta não acontece (a Configuração
// pendente com a prévia do que vai aparecer, PD-176), a faixa de números do topo e os sinais das tabelas (intenção,
// dificuldade, tendência, a barra de proporção).

/** O cabeçalho de página da base (h1, a linha de dado, as ações) com as abas do Mercado, que grudam ao rolar. */
export function CabecalhoDoMercado({ titulo, detalhe, acoes }: { titulo: ReactNode; detalhe?: ReactNode; acoes?: ReactNode }) {
  // Fragmento da base: as abas ficam irmãs do conteúdo para grudar ao rolar; o -mb aproxima as abas do título dentro do
  // espaço de 32px entre os blocos da tela.
  return (
    <CabecalhoDaPagina
      titulo={titulo}
      resumo={detalhe}
      acoes={acoes}
      className="-mb-4"
      abas={
        <ExplorerSubNav label="Mercado">
          {ABAS_DO_MERCADO.map((a) => (
            <NavLink key={a.to} to={a.to} end={a.to === "/competitors"} className={({ isActive }) => (isActive ? SUBNAV_ACTIVE : SUBNAV_ITEM)}>
              {a.rotulo}
            </NavLink>
          ))}
        </ExplorerSubNav>
      }
    />
  )
}

/** O que a Configuração pendente mostra quando a tela não diz: os números de SEO e o tráfego por mês. */
const PREVIA_PADRAO: Record<"seo" | "anuncios", PreviaDoPendente> = {
  seo: { tipo: "numeros", itens: ["Tráfego orgânico", "Palavras-chave", "Autoridade", "Backlinks"], grafico: "Tráfego orgânico por mês" },
  anuncios: { tipo: "anuncios" },
}

/**
 * A consulta não aconteceu. Sem o fornecedor, a Configuração pendente com a prévia do que vai aparecer (PD-176); no
 * meio de um fluxo (`enquantoIsso`) ou de uma linha (`compacto`), a faixa curta. Limite do mês e fonte fora do ar numa
 * faixa com o porquê e, quando adianta, Tentar de novo.
 */
export function EstadoDaConsulta({
  erro,
  fonte = "seo",
  tentar,
  enquantoIsso,
  previa,
  acao,
  nivel,
  compacto = false,
  forma,
  className,
}: {
  erro: string | null | undefined
  fonte?: "seo" | "anuncios"
  tentar?: () => unknown
  /** O que a pessoa faz agora mesmo, sem a fonte (digitar, importar): deixa o estado na faixa curta. */
  enquantoIsso?: ReactNode
  /** O que aparece quando a fonte ligar (na Configuração pendente). */
  previa?: PreviaDoPendente
  /** A ação do agora na Configuração pendente. */
  acao?: ReactNode
  nivel?: "h2" | "h3"
  compacto?: boolean
  /** A forma da Configuração pendente (`faixa` numa seção secundária: a geometria da faixa de números). */
  forma?: "painel" | "faixa"
  className?: string
}) {
  const t = textoDoErroDoMercado(erro, fonte)
  const [tentando, setTentando] = useState(false)
  if (erro === "mercado_sem_configuracao" && !enquantoIsso && !compacto) {
    return <ConfiguracaoPendente texto={t.texto} previa={previa ?? PREVIA_PADRAO[fonte]} acao={acao} nivel={nivel} forma={forma} className={className} />
  }
  const pendente = erro === "mercado_sem_configuracao"
  const aviso = pendente || erro === "limite_do_mes" || erro === "fornecedor_sem_saldo" || erro === "fornecedor_nao_verificado" || erro === "fornecedor_recusou"
  return (
    <div role={pendente ? undefined : "alert"} data-slot="estado-da-consulta" className={cn("flex items-start gap-3 rounded-xl bg-card px-4 py-3.5 shadow-xs ring-1 ring-foreground/10", className)}>
      {pendente ? (
        <BarrasDaMarca modo="parado" className="mt-0.5 size-5" />
      ) : (
        <CircleAlert aria-hidden className={cn("mt-0.5 size-4 shrink-0", aviso ? "text-warn-mark" : "text-bad-mark")} />
      )}
      <div className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div className="flex min-w-0 flex-col gap-0.5 text-sm">
          <p className="font-semibold">{t.titulo}</p>
          <p className="text-pretty text-muted-foreground">
            {t.texto}
            {enquantoIsso && <> {enquantoIsso}</>}
          </p>
        </div>
        {t.tentar && tentar && (
          <Button
            variant="outline"
            size="sm"
            disabled={tentando}
            onClick={async () => {
              setTentando(true)
              try {
                await tentar()
              } finally {
                setTentando(false)
              }
            }}
          >
            {tentando ? "Tentando…" : "Tentar de novo"}
          </Button>
        )}
      </div>
    </div>
  )
}

/** A faixa de busca das telas do Ubersuggest: um campo e Buscar, com Brasil e português fixos. */
export function FaixaDeBusca({
  rotulo,
  inicial,
  placeholder,
  onBuscar,
  validar,
  invalido,
}: {
  rotulo: string
  inicial: string
  placeholder: string
  onBuscar: (valor: string) => void
  validar?: (v: string) => string | null
  invalido?: string
}) {
  const [valor, setValor] = useState(inicial)
  const [erro, setErro] = useState<string | null>(null)
  const enviar = (e: FormEvent) => {
    e.preventDefault()
    const v = validar ? validar(valor) : valor.trim() || null
    if (!v) return setErro(invalido ?? "Confira o que foi digitado.")
    setErro(null)
    onBuscar(v)
  }
  return (
    <form onSubmit={enviar} className="flex flex-col gap-1.5 rounded-xl bg-card p-4 shadow-xs ring-1 ring-foreground/10">
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex min-w-60 flex-1 flex-col gap-1.5">
          <Label htmlFor="busca-do-mercado">{rotulo}</Label>
          <Input id="busca-do-mercado" value={valor} onChange={(e) => setValor(e.target.value)} placeholder={placeholder} aria-invalid={!!erro} aria-describedby={erro ? "erro-da-busca" : undefined} />
        </div>
        <div className="flex flex-col gap-1.5">
          <span className="text-sm font-medium">Local</span>
          <span className="flex h-9 items-center text-sm text-ink-2">Brasil, em português</span>
        </div>
        <Button type="submit" className="h-9">
          Buscar
        </Button>
      </div>
      {erro && (
        <p id="erro-da-busca" role="alert" className="text-xs text-bad">
          {erro}
        </p>
      )}
    </form>
  )
}

const LETRA: Record<Intencao, { letra: string; nome: string }> = {
  informacional: { letra: "I", nome: "Informacional" },
  navegacional: { letra: "N", nome: "Navegacional" },
  comercial: { letra: "C", nome: "Comercial" },
  transacional: { letra: "T", nome: "Transacional" },
}

/** Intenção de busca, como o Ubersuggest: letras, a principal em destaque. */
export function Intencoes({ lista }: { lista: Intencao[] }) {
  if (!lista.length) return <span className="text-muted-foreground">—</span>
  return (
    <span className="inline-flex gap-1" aria-label={`Intenção: ${lista.map((i) => LETRA[i].nome).join(", ")}`}>
      {lista.map((i, n) => (
        <span
          key={i}
          title={LETRA[i].nome}
          aria-hidden
          className={cn("inline-flex size-5 items-center justify-center rounded-[5.2px] text-[11px] font-semibold", n === 0 ? "bg-foreground text-background" : "bg-muted text-ink-2")}
        >
          {LETRA[i].letra}
        </span>
      ))}
    </span>
  )
}

/** Dificuldade 0–100 (SEO ou paga): o número com a régua de fácil, médio ou difícil (cor, tamanho e palavra no título). */
export function Dificuldade({ valor }: { valor: number | null }) {
  if (valor === null) return <span className="text-muted-foreground">—</span>
  const nivel = valor < 30 ? { cor: "bg-good-mark", nome: "fácil" } : valor < 60 ? { cor: "bg-warn-mark", nome: "médio" } : { cor: "bg-bad-mark", nome: "difícil" }
  return (
    <span className="inline-flex items-center gap-1.5 tabular-nums" title={`Dificuldade ${valor} de 100 (${nivel.nome})`}>
      <span aria-hidden className="relative h-1.5 w-8 overflow-hidden rounded-full bg-muted">
        <span className={cn("absolute inset-y-0 left-0 rounded-full", nivel.cor)} style={{ width: `${Math.max(6, Math.min(100, valor))}%` }} />
      </span>
      {valor}
      <span className="sr-only"> ({nivel.nome})</span>
    </span>
  )
}

/** Buscas dos últimos 12 meses numa minilinha (a coluna "Tendência" das ideias de palavras). */
export function MiniTendencia({ serie }: { serie: { mes: string; volume: number }[] }) {
  if (serie.length < 2) return <span className="text-muted-foreground">—</span>
  return (
    <span className="inline-block w-16" role="img" aria-label={`Buscas de ${mesCurto(serie[0].mes)} a ${mesCurto(serie.at(-1)!.mes)}: de ${numero(serie[0].volume)} a ${numero(serie.at(-1)!.volume)}`}>
      <MiniLinha valores={serie.map((s) => s.volume)} className="h-5" />
    </span>
  )
}

/**
 * A variação ao lado do número, pela `TagDeVariacao` da base: fundo suave do tom, a seta pelo sentido e o texto no tom
 * do "melhor" da métrica (nunca azul). Número sem sinal ganha o do tom ("38" bom vira "+38"); texto ("Em alta") vai sem seta.
 */
export function Variacao({ texto, tom = "bom", className }: { texto: string; tom?: "bom" | "ruim" | "neutro"; className?: string }) {
  const sinal = /^\d/.test(texto) ? (tom === "bom" ? "+" : tom === "ruim" ? "−" : "") : ""
  return <TagDeVariacao texto={`${sinal}${texto}`} tom={tom} className={cn("font-sans", className)} />
}

/** O número que rola quando é texto de número; o resto como veio. */
function Valor({ valor, className }: { valor: ReactNode; className?: string }) {
  if (typeof valor === "string" || typeof valor === "number") return <NumeroQueRola valor={String(valor)} className={className} />
  return <span className={className}>{valor}</span>
}

/** Um número do topo (num cartão ou na média do período), com a variação opcional. */
export function NumeroDoTopo({ rotulo, valor, variacao, dica }: { rotulo: string; valor: ReactNode; variacao?: string; dica?: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <dt className="truncate text-[13px]/[18px] font-medium text-muted-foreground" title={dica ?? rotulo}>
        {rotulo}
      </dt>
      <dd className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <Valor valor={valor} className={TIPO.kpiFaixa} />
        {variacao && <Variacao texto={variacao} />}
      </dd>
    </div>
  )
}

/** A faixa de números do topo (Ubersuggest): um cartão, colunas separadas por hairline, o número em Poppins 28 que rola. */
export function FaixaDeNumeros({ children, rotulo, className }: { children: ReactNode; rotulo: string; className?: string }) {
  return (
    <Card className={cn("gap-0 py-0", className)}>
      <dl
        aria-label={rotulo}
        className="grid grid-cols-2 lg:grid-flow-col lg:auto-cols-fr lg:grid-cols-none [&>*]:border-border max-lg:[&>*:nth-child(2n)]:border-l max-lg:[&>*:nth-child(n+3)]:border-t lg:[&>*+*]:border-l"
      >
        {children}
      </dl>
    </Card>
  )
}

/** Uma coluna da faixa: rótulo, o número, a variação e uma linha de contexto em `ink-2`. */
export function NumeroDaFaixa({
  rotulo,
  valor,
  variacao,
  tom,
  detalhe,
  dica,
}: {
  rotulo: string
  valor: ReactNode
  variacao?: string
  tom?: "bom" | "ruim" | "neutro"
  detalhe?: ReactNode
  dica?: string
}) {
  return (
    <div className="flex min-w-0 flex-col gap-2 px-5 py-4">
      <dt className="truncate text-[13px]/[18px] font-medium text-muted-foreground" title={dica ?? rotulo}>
        {rotulo}
      </dt>
      <dd className="flex flex-col gap-1.5">
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <Valor valor={valor} className={TIPO.kpi} />
          {variacao && <Variacao texto={variacao} tom={tom} />}
        </span>
        {detalhe && <span className="truncate text-[13px]/[18px] text-ink-2">{detalhe}</span>}
      </dd>
    </div>
  )
}

/**
 * Um site no Google na faixa de 4 números (PD-178): tráfego orgânico com o valor em anúncio, palavras-chave com as novas e
 * as da primeira página, autoridade e backlinks com os domínios. A mesma no painel (o site da empresa) e no detalhe do
 * concorrente, no lugar exato da Configuração pendente em `faixa`.
 */
export function FaixaDoSite({ v, className }: { v: VisaoDoDominio; className?: string }) {
  const primeiraPagina = v.posicoes.p1_3 + v.posicoes.p4_10
  return (
    <FaixaDeNumeros rotulo={`${v.dominio} no Google`} className={className}>
      <NumeroDaFaixa
        rotulo="Tráfego orgânico"
        valor={compacto(v.trafegoOrganico)}
        detalhe={v.valorDoTrafego ? `por mês, vale ${reais(v.valorDoTrafego).replace(/,\d\d$/, "")} em anúncio` : "visitas por mês"}
        dica="Visitas estimadas do Google por mês"
      />
      <NumeroDaFaixa
        rotulo="Palavras-chave"
        valor={compacto(v.palavrasOrganicas)}
        variacao={v.palavrasNovas > 0 ? compacto(v.palavrasNovas) : undefined}
        detalhe={`${numero(primeiraPagina)} na primeira página`}
      />
      <NumeroDaFaixa rotulo="Autoridade" valor={v.autoridade === null ? "—" : String(v.autoridade)} detalhe="de 0 a 100" dica="Autoridade do domínio, de 0 a 100, pela força dos backlinks" />
      <NumeroDaFaixa
        rotulo="Backlinks"
        valor={compacto(v.backlinks)}
        variacao={v.backlinksNovos ? compacto(v.backlinksNovos) : undefined}
        detalhe={v.dominiosReferentes !== null ? `de ${compacto(v.dominiosReferentes)} domínios` : undefined}
      />
    </FaixaDeNumeros>
  )
}

/** Participação numa coluna de tabela (direção visual › 3.6): o número à direita com a barra azul a 10% atrás. */
export function BarraNaCelula({ valor, maximo, children }: { valor: number; maximo: number; children: ReactNode }) {
  const pct = maximo > 0 ? Math.max(2, Math.min(100, (valor / maximo) * 100)) : 0
  return (
    <span className="relative ml-auto flex w-full max-w-28 items-center justify-end rounded-[3px] px-1.5 py-0.5">
      <span aria-hidden className="absolute inset-y-0 right-0 rounded-[3px] bg-primary/10" style={{ width: `${pct}%` }} />
      <span className="relative tabular-nums">{children}</span>
    </span>
  )
}

/** As barras que sobem do símbolo da marca como sinal de trabalho (PD-159): o desenho único de `BarrasDaMarca` (PD-163). */
export function BarrasQueSobem({ modo = "trabalhando", className }: { modo?: "trabalhando" | "pronto"; className?: string }) {
  return <BarrasDaMarca modo={modo} className={className} />
}

/** Tracejado de lacuna (PD-046): o lugar vazio diz o que falta e o que fazer. */
export function Lacuna({ titulo, children, acao }: { titulo: string; children?: ReactNode; acao?: ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-2 rounded-xl border border-dashed border-brand-slate px-6 py-6">
      <p className={TIPO.tituloDoCartao}>{titulo}</p>
      {children && <div className="max-w-[60ch] text-sm text-pretty text-muted-foreground">{children}</div>}
      {acao && <div className="pt-1">{acao}</div>}
    </div>
  )
}
