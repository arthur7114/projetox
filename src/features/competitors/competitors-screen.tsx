import { Check } from "lucide-react"
import { useState, type FormEvent } from "react"
import { Link, useNavigate } from "react-router"

import { TelaQueNaoCarregou } from "@/components/domain/falha-de-leitura"
import { useAskScreenContext } from "@/components/shell/ask-context"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"
import { WidgetCartao, WidgetPendente } from "@/components/widgets/widget"
import { CartaoDeAnuncio, IndicadoresDosAnuncios } from "@/features/competitors/cartao-de-anuncio"
import { CabecalhoDoMercado, EstadoDaConsulta, Lacuna, NumeroDoTopo } from "@/features/competitors/componentes"
import { widgetMensal } from "@/features/competitors/widgets"
import { empresaAberta, type EmpresaReal } from "@/lib/conta/empresa-aberta"
import {
  adicionarConcorrentes,
  CHAVES_DAS_ETAPAS,
  compacto,
  dominioDe,
  ETAPAS,
  ETAPAS_EM_FRASE,
  reais,
  rotuloDaPlataforma,
  textoDaFalha,
  useAnuncios,
  useMercado,
  useVisaoDoDominio,
  type ConcorrenteNaLista,
  type MercadoDaEmpresa,
} from "@/lib/conta/mercado"
import { cn } from "@/lib/utils"

// 17 Mercado › Concorrentes (PD-110 a PD-116 · contrato 17), no lugar da Análise competitiva em Beta (PD-087): o painel
// do projeto, como o do Ubersuggest. Sem projeto, o começo pelo site; com ele, o site da empresa no Google, os
// concorrentes (dossiê, páginas que anunciam e os números de anúncios) e os anúncios mais novos. Tudo da API, nada de
// exemplo; sem o fornecedor, "Configuração pendente".

const LINK = "font-medium text-link underline-offset-4 hover:underline"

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
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
        <CabecalhoDoMercado titulo="Concorrentes" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    )
  }
  if (!dados.projeto) return <Comeco empresa={empresa} />

  const p = dados.projeto
  const puladas = CHAVES_DAS_ETAPAS.map((k, i) => (p.etapas[k] === "pulada" ? i : -1)).filter((i) => i >= 0)
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <CabecalhoDoMercado
        titulo="Concorrentes"
        detalhe={`${p.dominio} e ${dados.concorrentes.length} ${dados.concorrentes.length === 1 ? "concorrente" : "concorrentes"} · Google e bibliotecas de anúncios, Brasil`}
        acoes={
          <>
            <Button size="sm" onClick={() => setAdicionar(true)}>
              Adicionar concorrente
            </Button>
            {p.etapa >= 5 && (
              <Link to="/competitors/novo" className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>
                Revisar o projeto
              </Link>
            )}
          </>
        }
      />

      {p.etapa < 5 ? (
        <Card size="sm">
          <CardContent className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
            <div className="flex min-w-0 flex-col gap-2">
              <p className="text-sm font-medium">
                O projeto parou na etapa {p.etapa} de 4: {ETAPAS_EM_FRASE[Math.max(0, p.etapa - 1)]}
              </p>
              <ol className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground" aria-label="Etapas do projeto">
                {ETAPAS.map((nome, i) => {
                  const estado = p.etapas[CHAVES_DAS_ETAPAS[i]]
                  return (
                    <li key={nome} className={cn("flex items-center gap-1", estado === "feita" && "text-foreground")}>
                      {estado === "feita" ? <Check aria-hidden className="size-3.5 text-emerald-700" /> : <span className="tabular-nums">{i + 1}</span>}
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
          <p className="text-sm text-muted-foreground">
            {puladas.length === 1 ? "Etapa pulada" : "Etapas puladas"}: {puladas.map((i) => ETAPAS_EM_FRASE[i]).join(" e ")}.{" "}
            <Link to={`/competitors/novo?etapa=${puladas[0] + 1}`} className={LINK}>
              Fazer agora
            </Link>
          </p>
        )
      )}
      {dados.limiteAtingido && <EstadoDaConsulta erro="limite_do_mes" />}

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
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <CabecalhoDoMercado titulo="Concorrentes" detalhe={empresa.nome} />
      <Card>
        <CardContent className="flex flex-col gap-8 py-2 lg:py-4">
          <div className="mx-auto flex w-full max-w-2xl flex-col items-center gap-5 text-center">
            <div className="flex flex-col gap-2">
              <h2 className="font-heading text-xl font-semibold text-balance">Adicione o site e veja quem disputa o seu público</h2>
              <p className="text-sm text-pretty text-muted-foreground">A IA lê o site, monta o resumo do negócio e encontra os concorrentes. Depois, o que eles anunciam chega aqui todo dia.</p>
            </div>
            <form onSubmit={enviar} className="flex w-full flex-col gap-2 text-left">
              <Label htmlFor="site-da-empresa" className="sr-only">
                Endereço do site
              </Label>
              <div className="flex flex-wrap gap-2">
                <Input id="site-da-empresa" value={site} onChange={(e) => setSite(e.target.value)} placeholder="suaempresa.com.br" className="min-w-0 flex-1 basis-56" aria-invalid={!!falha} aria-describedby={falha ? "erro-do-site-da-empresa" : undefined} />
                <Button type="submit" disabled={!site.trim()}>
                  Adicionar site
                </Button>
              </div>
              {falha && (
                <p id="erro-do-site-da-empresa" role="alert" className="text-xs text-destructive">
                  {falha}
                </p>
              )}
            </form>
          </div>
          <ol className="grid grid-cols-1 border-t border-border pt-6 md:grid-cols-3 md:divide-x md:divide-border">
            {[
              ["Adicione o site", "A IA monta o resumo do negócio e você vê o site no Google."],
              ["Confirme os concorrentes", "Sugeridos pelas buscas em comum. Marque, digite ou importe um CSV."],
              ["Veja os anúncios", "O que cada um anuncia na Meta, no Google e no LinkedIn, todo dia."],
            ].map(([t, d], i) => (
              <li key={t} className="flex gap-3 py-3 md:px-6 md:py-0 md:first:pl-0 md:last:pr-0">
                <span className="font-heading text-2xl leading-none font-semibold text-muted-foreground tabular-nums" aria-hidden>
                  {i + 1}
                </span>
                <span className="flex flex-col gap-1">
                  <span className="text-sm font-medium">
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

function SeuSite({ empresa, mercado }: { empresa: EmpresaReal; mercado: MercadoDaEmpresa }) {
  const dominio = mercado.projeto!.dominio
  const { dados: v, erro, recarregar } = useVisaoDoDominio(empresa.id, mercado.configurado.seo ? dominio : null)
  return (
    <section aria-labelledby="seu-site" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 id="seu-site" className="font-heading text-base font-semibold tracking-tight">
          {dominio} no Google
        </h2>
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
          <Link to="/competitors/trafego" className={LINK}>
            Tráfego
          </Link>
          <Link to="/competitors/posicoes" className={LINK}>
            Posições ({mercado.palavras})
          </Link>
          <Link to="/competitors/auditoria" className={LINK}>
            Auditoria do site
          </Link>
        </div>
      </div>
      {!mercado.configurado.seo ? (
        <EstadoDaConsulta erro="mercado_sem_configuracao" />
      ) : erro && !v ? (
        <EstadoDaConsulta erro={erro} tentar={recarregar} />
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <Card className="lg:col-span-5">
            <CardContent>
              {!v ? (
                <Skeleton className="h-40 w-full" />
              ) : (
                <dl className="grid grid-cols-2 gap-x-4 gap-y-5">
                  <NumeroDoTopo rotulo="Tráfego orgânico/mês" valor={compacto(v.trafegoOrganico)} />
                  <NumeroDoTopo rotulo="Palavras-chave" valor={compacto(v.palavrasOrganicas)} variacao={v.palavrasNovas > 0 ? `+${compacto(v.palavrasNovas)}` : undefined} />
                  <NumeroDoTopo rotulo="Autoridade" valor={v.autoridade ?? "—"} dica="Autoridade do domínio, de 0 a 100" />
                  <NumeroDoTopo rotulo="Backlinks" valor={compacto(v.backlinks)} variacao={v.backlinksNovos ? `+${compacto(v.backlinksNovos)}` : undefined} />
                  <NumeroDoTopo rotulo="Valor do tráfego" valor={reais(v.valorDoTrafego).replace(/,\d\d$/, "")} dica="Quanto o tráfego orgânico custaria em anúncio por mês" />
                  <NumeroDoTopo rotulo="Tráfego pago/mês" valor={compacto(v.trafegoPago)} />
                </dl>
              )}
            </CardContent>
          </Card>
          <div className="lg:col-span-7">
            {v ? (
              <WidgetCartao w={widgetMensal("Tráfego orgânico por mês", "Visitas", v.historico.map((h) => ({ mes: h.mes, valor: h.organico })), "int", "Visitas estimadas do Google")} className="h-full" />
            ) : (
              <WidgetPendente titulo="Tráfego orgânico por mês" estado="carregando" />
            )}
          </div>
        </div>
      )}
    </section>
  )
}

function ListaDeConcorrentes({ concorrentes, adicionar }: { concorrentes: ConcorrenteNaLista[]; adicionar: () => void }) {
  return (
    <section aria-labelledby="lista-de-concorrentes" className="flex flex-col gap-3">
      <h2 id="lista-de-concorrentes" className="font-heading text-base font-semibold tracking-tight">
        Concorrentes
      </h2>
      {concorrentes.length === 0 ? (
        <Lacuna
          titulo="Nenhum concorrente ainda"
          acao={
            <div className="flex flex-wrap gap-2">
              <Link to="/competitors/novo?etapa=2" className={cn(buttonVariants({ size: "sm" }))}>
                Ver os sugeridos
              </Link>
              <Button size="sm" variant="outline" onClick={adicionar}>
                Adicionar concorrente
              </Button>
            </div>
          }
        >
          A The Growth sugere os sites que disputam as mesmas buscas que o seu. Ou digite o endereço de um concorrente que você já conhece.
        </Lacuna>
      ) : (
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {concorrentes.map((c) => (
            <li key={c.id}>
              <Card size="sm" className="h-full">
                <CardHeader>
                  <CardTitle className="font-semibold">
                    <Link to={`/competitors/c/${c.id}`} className="hover:underline">
                      {c.nome}
                    </Link>
                  </CardTitle>
                  <CardDescription>{c.dominio}</CardDescription>
                </CardHeader>
                <CardContent className="flex flex-1 flex-col gap-3">
                  {c.resumo ? <p className="line-clamp-3 text-sm text-muted-foreground">{c.resumo}</p> : <p className="text-sm text-muted-foreground">Sem dossiê ainda.</p>}
                  {c.paginas.length > 0 ? (
                    <IndicadoresDosAnuncios i={c.anuncios} />
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      Sem página que anuncia confirmada.{" "}
                      <Link to={`/competitors/c/${c.id}#paginas`} className={LINK}>
                        Encontrar a página
                      </Link>
                    </p>
                  )}
                  <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-muted-foreground">
                    <span>{c.paginas.map((p) => rotuloDaPlataforma(p.plataforma)).filter((x, i, a) => a.indexOf(x) === i).join(" · ")}</span>
                    <Link to={`/competitors/c/${c.id}`} className={`text-sm ${LINK}`}>
                      Abrir
                    </Link>
                  </div>
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function AnunciosRecentes({ empresa, mercado }: { empresa: EmpresaReal; mercado: MercadoDaEmpresa }) {
  const temPaginas = mercado.concorrentes.some((c) => c.paginas.length > 0)
  const { dados, erro, recarregar } = useAnuncios(empresa.id, {})
  // Com concorrentes e sem página confirmada: o vazio diz o passo que traz os anúncios.
  if (!temPaginas) {
    if (!mercado.concorrentes.length) return null
    const primeiros = mercado.concorrentes.slice(0, 3)
    return (
      <section aria-labelledby="anuncios-recentes" className="flex flex-col gap-3">
        <h2 id="anuncios-recentes" className="font-heading text-base font-semibold tracking-tight">
          Anúncios mais novos
        </h2>
        {!mercado.configurado.anuncios ? (
          <EstadoDaConsulta erro="mercado_sem_configuracao" fonte="anuncios" />
        ) : (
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
        )}
      </section>
    )
  }
  const lista = dados?.anuncios ?? []
  return (
    <section aria-labelledby="anuncios-recentes" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 id="anuncios-recentes" className="font-heading text-base font-semibold tracking-tight">
          Anúncios mais novos
        </h2>
        <Link to="/competitors/anuncios" className={`text-sm ${LINK}`}>
          Ver a biblioteca
        </Link>
      </div>
      {erro && !dados ? (
        <EstadoDaConsulta erro={erro} fonte="anuncios" tentar={recarregar} />
      ) : !dados ? (
        <Skeleton className="h-72 w-full rounded-xl" />
      ) : lista.length === 0 ? (
        <Lacuna titulo="Nenhum anúncio no ar agora">A coleta roda todo dia de madrugada nas páginas confirmadas.</Lacuna>
      ) : (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {lista.slice(0, 4).map((a) => (
            <li key={a.id}>
              <CartaoDeAnuncio a={a} />
            </li>
          ))}
        </ul>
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
            <p role="alert" className="text-xs text-destructive">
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
