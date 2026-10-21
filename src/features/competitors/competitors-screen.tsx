import { Check } from "lucide-react"
import { useState, type FormEvent } from "react"
import { Link, useNavigate } from "react-router"

import { EstadoVazio } from "@/components/domain/estado-vazio"
import { TelaQueNaoCarregou } from "@/components/domain/falha-de-leitura"
import { Cascata, LinhaEmCascata } from "@/components/movimento/cascata"
import { useAskScreenContext } from "@/components/shell/ask-context"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { WidgetCartao } from "@/components/widgets/widget"
import { CartaoDeAnuncio } from "@/features/competitors/cartao-de-anuncio"
import { BarraNaCelula, CabecalhoDoMercado, EstadoDaConsulta, FaixaDeNumeros, Lacuna, NumeroDaFaixa } from "@/features/competitors/componentes"
import { escalaDosDias } from "@/features/competitors/dias-no-ar"
import { CABECA, LINK, NUMERO, PRIMEIRA, ULTIMA } from "@/features/competitors/estilo"
import { Favicon } from "@/features/competitors/favicon"
import { widgetMensal } from "@/features/competitors/widgets"
import { empresaAberta, type EmpresaReal } from "@/lib/conta/empresa-aberta"
import {
  adicionarConcorrentes,
  caminhoDaUrl,
  CHAVES_DAS_ETAPAS,
  compacto,
  dominioDe,
  ETAPAS,
  ETAPAS_EM_FRASE,
  numero,
  reais,
  rotuloDaPlataforma,
  rotuloDoFormato,
  textoDaFalha,
  useAnuncios,
  useMercado,
  useVisaoDoDominio,
  type ConcorrenteNaLista,
  type MercadoDaEmpresa,
  type VisaoDoDominio,
} from "@/lib/conta/mercado"
import { cn } from "@/lib/utils"
import { TIPO } from "@/styles/tipo"

// 17 Mercado › Concorrentes (PD-110 a PD-116 · contrato 17): o painel do projeto, como o do Ubersuggest. Sem projeto, o
// começo pelo site; com ele, o site da empresa no Google (a faixa de números que rola, o tráfego por mês e as palavras
// que mais trazem visita), os concorrentes numa tabela com o ícone do site e os anúncios mais novos no molde do cartão de
// criativo (PD-178). Tudo da API, nada de exemplo; sem o fornecedor, a Configuração pendente com a prévia (PD-176).

const dias = (n: number) => `${n} ${n === 1 ? "dia" : "dias"}`
const plataformasDe = (c: ConcorrenteNaLista) => c.paginas.map((p) => rotuloDaPlataforma(p.plataforma)).filter((x, i, a) => a.indexOf(x) === i)

export function CompetitorsScreen() {
  return empresaAberta ? <Concorrentes empresa={empresaAberta} /> : null
}

function Concorrentes({ empresa }: { empresa: EmpresaReal }) {
  const { dados, erro, recarregar } = useMercado(empresa.id)
  const [adicionar, setAdicionar] = useState(false)

  useAskScreenContext(
    "Mercado › Concorrentes",
    dados
      ? [
          dados.projeto ? `Site da empresa: ${dados.projeto.dominio}` : "Sem projeto: falta o site da empresa",
          `${dados.concorrentes.length} concorrentes: ${dados.concorrentes.map((c) => `${c.nome} (${c.dominio}, ${c.anuncios.ativos} anúncios ativos)`).join("; ") || "nenhum"}`,
          `${dados.palavras} palavras-chave acompanhadas`,
        ]
      : [],
  )

  if (erro && !dados) return <TelaQueNaoCarregou titulo="Concorrentes" oque="os concorrentes" erro={erro} tentar={recarregar} />
  if (!dados) {
    return (
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-8" aria-busy="true" aria-label="Carregando os concorrentes">
        <CabecalhoDoMercado titulo="Concorrentes" />
        <EsqueletoDoSite />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    )
  }
  if (!dados.projeto) return <Comeco empresa={empresa} />

  const p = dados.projeto
  const n = dados.concorrentes.length
  const puladas = CHAVES_DAS_ETAPAS.map((k, i) => (p.etapas[k] === "pulada" ? i : -1)).filter((i) => i >= 0)
  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-8">
      <CabecalhoDoMercado
        titulo="Concorrentes"
        detalhe={`${p.dominio} e ${n} ${n === 1 ? "concorrente" : "concorrentes"}, no Google e nas bibliotecas de anúncios do Brasil`}
        acoes={
          <>
            {p.etapa >= 5 && (
              <Link to="/competitors/novo" className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>
                Revisar o projeto
              </Link>
            )}
            <Button size="sm" onClick={() => setAdicionar(true)}>
              Adicionar concorrente
            </Button>
          </>
        }
      />

      {(p.etapa < 5 || puladas.length > 0 || dados.limiteAtingido) && (
        <div className="-mt-3 flex flex-col gap-3">
          {p.etapa < 5 ? (
            <Card size="sm">
              <CardContent className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
                <div className="flex min-w-0 flex-col gap-2">
                  <p className="text-sm font-semibold">
                    O projeto parou na etapa {p.etapa} de 4: {ETAPAS_EM_FRASE[Math.max(0, p.etapa - 1)]}
                  </p>
                  <ol className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground" aria-label="Etapas do projeto">
                    {ETAPAS.map((nome, i) => {
                      const estado = p.etapas[CHAVES_DAS_ETAPAS[i]]
                      return (
                        <li key={nome} className={cn("flex items-center gap-1", estado === "feita" && "text-foreground")}>
                          {estado === "feita" ? <Check aria-hidden className="size-3.5 text-good" /> : <span className="tabular-nums">{i + 1}</span>}
                          {nome}
                          {estado === "pulada" && " (pulada)"}
                          <span className="sr-only">{estado === "feita" ? ", feita" : estado === "pulada" ? "" : ", a fazer"}</span>
                        </li>
                      )
                    })}
                  </ol>
                </div>
                <Link to="/competitors/novo" className={cn(buttonVariants({ size: "sm" }))}>
                  Continuar
                </Link>
              </CardContent>
            </Card>
          ) : (
            puladas.length > 0 && (
              <p className="text-sm text-ink-2">
                {puladas.length === 1 ? "Etapa pulada" : "Etapas puladas"}: {puladas.map((i) => ETAPAS_EM_FRASE[i]).join(" e ")}.{" "}
                <Link to={`/competitors/novo?etapa=${puladas[0] + 1}`} className={LINK}>
                  Fazer agora
                </Link>
              </p>
            )
          )}
          {dados.limiteAtingido && <EstadoDaConsulta erro="limite_do_mes" />}
        </div>
      )}

      <SeuSite empresa={empresa} mercado={dados} />
      <ListaDeConcorrentes concorrentes={dados.concorrentes} adicionar={() => setAdicionar(true)} />
      <AnunciosRecentes empresa={empresa} mercado={dados} />

      <AdicionarConcorrente aberto={adicionar} empresa={empresa} fechar={() => setAdicionar(false)} feito={recarregar} />
    </div>
  )
}

/** Sem projeto: o painel vazio do Ubersuggest ("Adicione seu domínio"), com o campo e os três passos numerados. */
function Comeco({ empresa }: { empresa: EmpresaReal }) {
  const navigate = useNavigate()
  const [site, setSite] = useState("")
  const [falha, setFalha] = useState<string | null>(null)
  const enviar = (e: FormEvent) => {
    e.preventDefault()
    if (!dominioDe(site)) return setFalha("Use o endereço do site, como suaempresa.com.br.")
    navigate(`/competitors/novo?site=${encodeURIComponent(site.trim())}`)
  }
  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-8">
      <CabecalhoDoMercado titulo="Concorrentes" detalhe={empresa.nome} />
      <Card>
        <CardContent className="flex flex-col gap-10 py-6 lg:py-10">
          <div className="mx-auto flex w-full max-w-2xl flex-col items-center gap-6 text-center">
            <div className="flex flex-col gap-2">
              <h2 className="text-xl/7 font-semibold tracking-[-0.01em] text-balance">Adicione o site e veja quem disputa o seu público</h2>
              <p className="mx-auto max-w-[56ch] text-sm text-pretty text-muted-foreground">A IA lê o site, monta o resumo do negócio e encontra os concorrentes. Depois, o que eles anunciam chega aqui todo dia.</p>
            </div>
            <form onSubmit={enviar} className="flex w-full flex-col gap-2 text-left">
              <Label htmlFor="site-da-empresa" className="sr-only">
                Endereço do site
              </Label>
              <div className="flex flex-wrap gap-2 rounded-xl bg-card p-1.5 shadow-e2 transition-shadow focus-within:shadow-foco focus-within:ring-1 focus-within:ring-primary">
                <Input
                  id="site-da-empresa"
                  value={site}
                  onChange={(e) => setSite(e.target.value)}
                  placeholder="suaempresa.com.br"
                  className="h-10 min-w-0 flex-1 basis-56 border-0 bg-transparent text-[15px] shadow-none focus-visible:ring-0"
                  aria-invalid={!!falha}
                  aria-describedby={falha ? "erro-do-site-da-empresa" : undefined}
                />
                <Button type="submit" className="h-10 px-4" disabled={!site.trim()}>
                  Adicionar site
                </Button>
              </div>
              {falha && (
                <p id="erro-do-site-da-empresa" role="alert" className="text-xs text-bad">
                  {falha}
                </p>
              )}
            </form>
          </div>
          <ol className="grid grid-cols-1 border-t border-border pt-8 md:grid-cols-3 md:divide-x md:divide-border">
            {[
              ["Adicione o site", "A IA monta o resumo do negócio e você vê o site no Google."],
              ["Confirme os concorrentes", "Sugeridos pelas buscas em comum. Marque, digite ou importe um CSV."],
              ["Veja os anúncios", "O que cada um anuncia na Meta, no Google e no LinkedIn, todo dia."],
            ].map(([t, d], i) => (
              <li key={t} className="flex gap-3 py-3 md:px-6 md:py-0 md:first:pl-0 md:last:pr-0">
                <span className="font-display text-2xl leading-none font-semibold tabular-nums" aria-hidden>
                  {i + 1}
                </span>
                <span className="flex flex-col gap-1">
                  <span className="text-sm font-semibold">
                    <span className="sr-only">Passo {i + 1}: </span>
                    {t}
                  </span>
                  <span className="text-sm text-muted-foreground">{d}</span>
                </span>
              </li>
            ))}
          </ol>
        </CardContent>
      </Card>
    </div>
  )
}

function EsqueletoDoSite() {
  return (
    <div className="flex flex-col gap-4" aria-hidden>
      <Skeleton className="h-[7.25rem] w-full rounded-xl" />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Skeleton className="h-80 rounded-xl lg:col-span-7" />
        <Skeleton className="h-80 rounded-xl lg:col-span-5" />
      </div>
    </div>
  )
}

function SeuSite({ empresa, mercado }: { empresa: EmpresaReal; mercado: MercadoDaEmpresa }) {
  const dominio = mercado.projeto!.dominio
  const { dados: v, erro, recarregar } = useVisaoDoDominio(empresa.id, mercado.configurado.seo ? dominio : null)
  return (
    <section aria-labelledby="seu-site" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id="seu-site" className={TIPO.secao}>
          {dominio} no Google
        </h2>
        <nav aria-label="Mais do site no Google" className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
          <Link to="/competitors/trafego" className={LINK}>
            Tráfego
          </Link>
          <Link to="/competitors/posicoes" className={LINK}>
            Posições ({mercado.palavras})
          </Link>
          <Link to="/competitors/auditoria" className={LINK}>
            Auditoria do site
          </Link>
        </nav>
      </div>
      {!mercado.configurado.seo ? (
        <EstadoDaConsulta
          erro="mercado_sem_configuracao"
          nivel="h3"
          acao={
            mercado.palavras > 0 ? (
              <Link to="/competitors/posicoes" className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>
                {mercado.palavras === 1 ? "Ver a palavra acompanhada" : `Ver as ${mercado.palavras} palavras acompanhadas`}
              </Link>
            ) : undefined
          }
        />
      ) : erro && !v ? (
        <EstadoDaConsulta erro={erro} tentar={recarregar} />
      ) : !v ? (
        <EsqueletoDoSite />
      ) : (
        <SiteCarregado v={v} />
      )}
    </section>
  )
}

function SiteCarregado({ v }: { v: VisaoDoDominio }) {
  const primeiraPagina = v.posicoes.p1_3 + v.posicoes.p4_10
  const palavras = v.principaisPalavras.slice(0, 6)
  const maisVisitas = Math.max(0, ...palavras.map((p) => p.visitas))
  return (
    <div className="flex flex-col gap-4">
      <FaixaDeNumeros rotulo={`${v.dominio} no Google`}>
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
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <WidgetCartao
          w={widgetMensal("Tráfego orgânico por mês", "Visitas", v.historico.map((h) => ({ mes: h.mes, valor: h.organico })), "int", "Visitas estimadas do Google")}
          className="lg:col-span-7"
        />
        <Card className="gap-0 pb-0 lg:col-span-5" role="region" aria-labelledby="palavras-que-trazem">
          <div className="flex items-baseline justify-between gap-3 px-5 pb-4">
            <h3 id="palavras-que-trazem" className={TIPO.tituloDoCartao}>
              Palavras que mais trazem visita
            </h3>
            <Link to="/competitors/trafego?aba=palavras" className={cn("text-sm", LINK)}>
              Ver todas
            </Link>
          </div>
          {palavras.length === 0 ? (
            <p className="px-5 pb-5 text-sm text-muted-foreground">O Google ainda não registra palavra-chave que traga visita ao site.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className={cn(CABECA, PRIMEIRA)}>Palavra-chave</TableHead>
                  <TableHead className={cn(CABECA, NUMERO)}>Posição</TableHead>
                  <TableHead className={cn(CABECA, NUMERO, ULTIMA)}>Visitas/mês</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {palavras.map((p) => (
                  <TableRow key={p.palavra} className="hover:bg-muted/60">
                    <TableCell className={cn(PRIMEIRA, "max-w-0 py-2 whitespace-normal")}>
                      <span className="block truncate font-medium">{p.palavra}</span>
                      {p.url && <span className="block truncate text-xs text-muted-foreground">{caminhoDaUrl(p.url)}</span>}
                    </TableCell>
                    <TableCell className={cn(NUMERO, "w-20")}>{p.posicao ?? "—"}</TableCell>
                    <TableCell className={cn(ULTIMA, "w-32")}>
                      <BarraNaCelula valor={p.visitas} maximo={maisVisitas}>
                        {numero(p.visitas)}
                      </BarraNaCelula>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </Card>
      </div>
    </div>
  )
}

function ListaDeConcorrentes({ concorrentes, adicionar }: { concorrentes: ConcorrenteNaLista[]; adicionar: () => void }) {
  const maisAtivos = Math.max(0, ...concorrentes.map((c) => c.anuncios.ativos))
  return (
    <section aria-labelledby="lista-de-concorrentes" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id="lista-de-concorrentes" className={TIPO.secao}>
          Concorrentes
          {concorrentes.length > 0 && <span className="ml-2 text-sm font-normal text-muted-foreground tabular-nums">{concorrentes.length}</span>}
        </h2>
        {concorrentes.some((c) => c.paginas.length > 0) && (
          <Link to="/competitors/anuncios" className={cn("text-sm", LINK)}>
            Ver os anúncios
          </Link>
        )}
      </div>
      {concorrentes.length === 0 ? (
        <Card className="py-0">
          <EstadoVazio
            titulo="Nenhum concorrente ainda"
            nivel={3}
            forma="tabela"
            acao={
              <>
                <Link to="/competitors/novo?etapa=2" className={cn(buttonVariants({ size: "sm" }))}>
                  Ver os sugeridos
                </Link>
                <Button size="sm" variant="outline" onClick={adicionar}>
                  Adicionar concorrente
                </Button>
              </>
            }
          >
            A The Growth sugere os sites que disputam as mesmas buscas que o seu. Ou digite o endereço de um concorrente que você já conhece.
          </EstadoVazio>
        </Card>
      ) : (
        <Card className="gap-0 py-0">
          <Table className="hidden md:table">
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className={cn(CABECA, PRIMEIRA)}>Concorrente</TableHead>
                <TableHead className={cn(CABECA, NUMERO)}>Anúncios ativos</TableHead>
                <TableHead className={cn(CABECA, NUMERO)}>Novos em 7 dias</TableHead>
                <TableHead className={cn(CABECA, NUMERO)}>No ar (mediana)</TableHead>
                <TableHead className={CABECA}>Formato que mais usa</TableHead>
                <TableHead className={cn(CABECA, ULTIMA)}>Onde anuncia</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {concorrentes.map((c) => (
                <TableRow key={c.id} className="hover:bg-muted/60">
                  <TableCell className={cn(PRIMEIRA, "max-w-0 py-2.5 whitespace-normal")}>
                    <NomeDoConcorrente c={c} />
                  </TableCell>
                  {c.paginas.length === 0 ? (
                    <TableCell colSpan={5} className={cn(ULTIMA, "text-sm text-muted-foreground")}>
                      Sem página que anuncia confirmada.{" "}
                      <Link to={`/competitors/c/${c.id}#paginas`} className={LINK}>
                        Encontrar a página
                      </Link>
                    </TableCell>
                  ) : (
                    <>
                      <TableCell className="w-36">
                        <BarraNaCelula valor={c.anuncios.ativos} maximo={maisAtivos}>
                          {numero(c.anuncios.ativos)}
                        </BarraNaCelula>
                      </TableCell>
                      <TableCell className={cn(NUMERO, "w-28")}>{numero(c.anuncios.novos7d)}</TableCell>
                      <TableCell className={cn(NUMERO, "w-32")}>{c.anuncios.medianaNoAr === null ? "—" : dias(Math.round(c.anuncios.medianaNoAr))}</TableCell>
                      <TableCell className="w-40 text-ink-2">{c.anuncios.formatoMaisUsado ? rotuloDoFormato(c.anuncios.formatoMaisUsado) : "—"}</TableCell>
                      <TableCell className={cn(ULTIMA, "w-36 text-ink-2")}>{plataformasDe(c).join(", ")}</TableCell>
                    </>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <ul className="flex flex-col divide-y divide-border md:hidden">
            {concorrentes.map((c) => (
              <li key={c.id} className="flex flex-col gap-2 px-4 py-3">
                <NomeDoConcorrente c={c} />
                {c.paginas.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    Sem página que anuncia confirmada.{" "}
                    <Link to={`/competitors/c/${c.id}#paginas`} className={LINK}>
                      Encontrar a página
                    </Link>
                  </p>
                ) : (
                  <p className="text-[13px]/[18px] text-ink-2 tabular-nums">
                    {numero(c.anuncios.ativos)} {c.anuncios.ativos === 1 ? "anúncio ativo" : "anúncios ativos"}, {numero(c.anuncios.novos7d)} novos em 7 dias
                    {c.anuncios.medianaNoAr !== null && `, no ar há ${dias(Math.round(c.anuncios.medianaNoAr))}`}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </Card>
      )}
    </section>
  )
}

function NomeDoConcorrente({ c }: { c: ConcorrenteNaLista }) {
  return (
    <div className="flex min-w-0 items-start gap-2.5">
      <Favicon dominio={c.dominio} nome={c.nome} className="mt-0.5" />
      <div className="flex min-w-0 flex-col gap-0.5">
        <span className="flex min-w-0 items-baseline gap-2">
          <Link to={`/competitors/c/${c.id}`} className="truncate font-medium underline-offset-4 hover:underline">
            {c.nome}
          </Link>
          <span className="truncate text-xs text-muted-foreground">{c.dominio}</span>
        </span>
        {c.resumo && <span className="line-clamp-1 max-w-[60ch] text-[13px]/[18px] text-ink-2">{c.resumo}</span>}
      </div>
    </div>
  )
}

function AnunciosRecentes({ empresa, mercado }: { empresa: EmpresaReal; mercado: MercadoDaEmpresa }) {
  const temPaginas = mercado.concorrentes.some((c) => c.paginas.length > 0)
  const { dados, erro, recarregar } = useAnuncios(empresa.id, {})
  const titulo = (
    <h2 id="anuncios-recentes" className={TIPO.secao}>
      Anúncios mais novos
    </h2>
  )
  // Sem fonte, a prévia do que vai aparecer; com concorrentes e sem página confirmada, o vazio diz o passo que traz os
  // anúncios.
  if (!mercado.configurado.anuncios) {
    if (!mercado.concorrentes.length) return null
    return (
      <section aria-labelledby="anuncios-recentes" className="flex flex-col gap-4">
        {titulo}
        <EstadoDaConsulta erro="mercado_sem_configuracao" fonte="anuncios" nivel="h3" />
      </section>
    )
  }
  if (!temPaginas) {
    if (!mercado.concorrentes.length) return null
    const primeiros = mercado.concorrentes.slice(0, 3)
    return (
      <section aria-labelledby="anuncios-recentes" className="flex flex-col gap-4">
        {titulo}
        <Lacuna titulo="Os anúncios dos concorrentes aparecem aqui">
          <p>Confirme a página que anuncia por cada concorrente. A primeira coleta começa logo depois; as próximas, todo dia de madrugada.</p>
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
            {primeiros.map((c) => (
              <li key={c.id}>
                <Link to={`/competitors/c/${c.id}#paginas`} className={LINK}>
                  Confirmar a página de {c.nome}
                </Link>
              </li>
            ))}
          </ul>
        </Lacuna>
      </section>
    )
  }
  const lista = (dados?.anuncios ?? []).slice(0, 4)
  return (
    <section aria-labelledby="anuncios-recentes" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        {titulo}
        <Link to="/competitors/anuncios" className={cn("text-sm", LINK)}>
          Ver a biblioteca
        </Link>
      </div>
      {erro && !dados ? (
        <EstadoDaConsulta erro={erro} fonte="anuncios" tentar={recarregar} />
      ) : !dados ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-hidden>
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="aspect-[3/5] w-full rounded-xl" />
          ))}
        </div>
      ) : lista.length === 0 ? (
        <Lacuna titulo="Nenhum anúncio no ar agora">A coleta roda todo dia de madrugada nas páginas confirmadas.</Lacuna>
      ) : (
        <Cascata>
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {lista.map((a, i) => (
              <LinhaEmCascata key={a.id} i={i}>
                <CartaoDeAnuncio a={a} escalaDias={escalaDosDias(lista)} />
              </LinhaEmCascata>
            ))}
          </ul>
        </Cascata>
      )}
    </section>
  )
}

function AdicionarConcorrente({ aberto, empresa, fechar, feito }: { aberto: boolean; empresa: EmpresaReal; fechar: () => void; feito: () => Promise<void> }) {
  const [site, setSite] = useState("")
  const [nome, setNome] = useState("")
  const [falha, setFalha] = useState<string | null>(null)
  const [ocupado, setOcupado] = useState(false)
  const salvar = async (e: FormEvent) => {
    e.preventDefault()
    const d = dominioDe(site)
    if (!d) return setFalha("Use o endereço do site, como concorrente.com.br.")
    setOcupado(true)
    setFalha(null)
    const r = await adicionarConcorrentes(empresa.id, [d], "manual", [nome.trim() || null])
    setOcupado(false)
    if (!r.ok) return setFalha(textoDaFalha(r.erro))
    if (!r.dados.length) return setFalha("Esse site já está na lista (ou é o seu).")
    setSite("")
    setNome("")
    fechar()
    await feito()
  }
  return (
    <Dialog open={aberto} onOpenChange={(v) => !v && fechar()}>
      <DialogContent>
        <form onSubmit={salvar} className="flex flex-col gap-4">
          <DialogHeader>
            <DialogTitle>Adicionar concorrente</DialogTitle>
            <DialogDescription>Cabem 10 por empresa. Depois, confirme as páginas que anunciam por ele.</DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="site-do-concorrente">Site</Label>
            <Input id="site-do-concorrente" value={site} onChange={(e) => setSite(e.target.value)} placeholder="concorrente.com.br" aria-invalid={!!falha} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="nome-do-novo-concorrente">Nome (opcional)</Label>
            <Input id="nome-do-novo-concorrente" value={nome} onChange={(e) => setNome(e.target.value)} maxLength={120} />
          </div>
          {falha && (
            <p role="alert" className="text-xs text-bad">
              {falha}
            </p>
          )}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={fechar}>
              Cancelar
            </Button>
            <Button type="submit" disabled={ocupado || !site.trim()}>
              {ocupado ? "Adicionando…" : "Adicionar"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
