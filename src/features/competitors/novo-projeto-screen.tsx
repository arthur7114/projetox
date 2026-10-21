import { Check, ChevronRight, CircleAlert, Minus } from "lucide-react"
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react"
import { Link, useSearchParams } from "react-router"

import { TelaQueNaoCarregou } from "@/components/domain/falha-de-leitura"
import { useAskScreenContext } from "@/components/shell/ask-context"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Progress } from "@/components/ui/progress"
import { Skeleton } from "@/components/ui/skeleton"
import { BarrasQueSobem } from "@/features/competitors/componentes"
import {
  EtapaDasPalavras,
  EtapaDoResumo,
  EtapaDosConcorrentes,
  EtapaDosPrompts,
  type GeracaoDoResumo,
  type SugestoesDeConcorrentes,
  type SugestoesDePrompts,
} from "@/features/competitors/etapas-do-projeto"
import { chamarApi } from "@/lib/conta/api"
import { ERRO_DO_DOSSIE, gerarDossiePorPassos } from "@/lib/conta/dossie"
import { empresaAberta, type EmpresaReal } from "@/lib/conta/empresa-aberta"
import { sugerirPerguntas, useMonitorDeGeo } from "@/lib/conta/geo"
import {
  CHAVES_DAS_ETAPAS,
  dominioDe,
  ETAPAS,
  salvarAndamento,
  salvarProjeto,
  textoDaFalha,
  textoDoErroDoMercado,
  useMercado,
  type EstadoDaEtapa,
  type MercadoDaEmpresa,
  type Segmentacao,
  type SiteSemelhante,
} from "@/lib/conta/mercado"
import { cn } from "@/lib/utils"

// Mercado › Concorrentes › Novo projeto (PD-110 · PD-159 · contrato 17.1): o fluxo do Ubersuggest, na marca da The
// Growth.
//
//   site → configuração rápida → gerando o resumo (3 passos de verdade) → 1 Resumo → 2 Concorrentes → 3 Prompts de IA
//        → 4 Palavras-chave → projeto pronto
//
// A leitura do site e a busca dos concorrentes começam assim que o site entra, enquanto a pessoa responde a
// configuração rápida: quando ela chega aos 3 passos, o que já terminou aparece feito. Cada etapa pode ser pulada; o
// andamento (feita ou pulada), a etapa onde parou e as respostas ficam no banco, e quem já tem projeto abre onde parou
// (ou no resumo do projeto pronto, com "Fazer agora" nas puladas).

type Vista = "site" | "configuracao" | "gerando" | 1 | 2 | 3 | 4 | "pronto"
type Passo = { estado: "fila" | "andando" | "feito" | "falhou" | "sem_fonte"; detalhe?: string }

export function NovoProjetoScreen() {
  return empresaAberta ? <NovoProjeto empresa={empresaAberta} /> : null
}

function NovoProjeto({ empresa }: { empresa: EmpresaReal }) {
  const mercado = useMercado(empresa.id)
  if (mercado.erro && !mercado.dados) return <TelaQueNaoCarregou titulo="Novo projeto" oque="o projeto" erro={mercado.erro} tentar={mercado.recarregar} />
  if (!mercado.dados) return <Skeleton className="mx-auto h-96 w-full max-w-4xl rounded-xl" />
  return <Fluxo empresa={empresa} mercado={mercado.dados} recarregar={mercado.recarregar} />
}

/** A vista inicial: a etapa pedida (`?etapa=`), o resumo do projeto pronto ou onde a pessoa parou. */
function vistaInicial(m: MercadoDaEmpresa, pedida: string | null): Vista {
  if (!m.projeto) return "site"
  const n = Number(pedida)
  if (n >= 1 && n <= 4) return n as 1 | 2 | 3 | 4
  return m.projeto.etapa >= 5 ? "pronto" : (Math.max(1, m.projeto.etapa) as 1 | 2 | 3 | 4)
}

function Fluxo({ empresa, mercado, recarregar }: { empresa: EmpresaReal; mercado: MercadoDaEmpresa; recarregar: () => Promise<void> }) {
  const [params] = useSearchParams()
  const [vista, setVista] = useState<Vista>(() => vistaInicial(mercado, params.get("etapa")))
  const [resumo, setResumo] = useState<GeracaoDoResumo>({ estado: "parada", dossie: null, erro: null })
  const [passos, setPassos] = useState<{ site: Passo; resumo: Passo; concorrentes: Passo }>({ site: { estado: "fila" }, resumo: { estado: "fila" }, concorrentes: { estado: "fila" } })
  const [concorrentes, setConcorrentes] = useState<SugestoesDeConcorrentes>({ estado: "andando", lista: [], erro: null })
  const [prompts, setPrompts] = useState<SugestoesDePrompts>({ estado: "parada", temas: [], erro: null })
  const [promptsAdicionados, setPromptsAdicionados] = useState<number | null>(null)
  const abortar = useRef<AbortController | null>(null)
  const p = mercado.projeto
  const dominio = p?.dominio ?? ""

  useAskScreenContext("Mercado › Novo projeto", [
    `Montagem do projeto em 4 etapas (resumo do negócio, concorrentes, prompts de IA e palavras-chave)${dominio ? ` para ${dominio}` : ""}`,
    typeof vista === "number" ? `Etapa ${vista} de 4: ${ETAPAS[vista - 1]}` : vista === "pronto" ? "Projeto pronto" : "Começo do projeto",
  ])
  useEffect(() => () => abortar.current?.abort(), [])

  // ─── O que anda sozinho: a leitura do site, o resumo e os concorrentes sugeridos ───
  const buscarConcorrentes = useCallback(async () => {
    if (!mercado.configurado.seo) {
      setConcorrentes({ estado: "sem_fonte", lista: [], erro: null })
      setPassos((x) => ({ ...x, concorrentes: { estado: "sem_fonte", detalhe: "A busca pelo Google ainda não está ligada. Você digita os concorrentes." } }))
      return
    }
    setConcorrentes((c) => ({ ...c, estado: "andando", erro: null }))
    setPassos((x) => ({ ...x, concorrentes: { estado: "andando" } }))
    const r = await chamarApi<{ sugestoes: SiteSemelhante[] }>(`/api/empresas/${empresa.id}/mercado/sugestoes`)
    if (!r.ok) {
      setConcorrentes({ estado: "falhou", lista: [], erro: r.erro })
      setPassos((x) => ({ ...x, concorrentes: { estado: "falhou", detalhe: textoDoErroDoMercado(r.erro).titulo } }))
      return
    }
    const n = r.dados.sugestoes.length
    setConcorrentes({ estado: "pronta", lista: r.dados.sugestoes, erro: null })
    setPassos((x) => ({ ...x, concorrentes: { estado: "feito", detalhe: n ? `${n} ${n === 1 ? "site disputa" : "sites disputam"} as mesmas buscas` : "Nenhum site disputando as mesmas buscas ainda" } }))
  }, [empresa.id, mercado.configurado.seo])

  const lerSite = useCallback(
    (site: string) => {
      abortar.current?.abort()
      const controle = new AbortController()
      abortar.current = controle
      setResumo({ estado: "andando", dossie: null, erro: null })
      setPassos((x) => ({ ...x, site: { estado: "andando" }, resumo: { estado: "fila" } }))
      void gerarDossiePorPassos(
        empresa.id,
        `https://${site}`,
        (passo) => {
          if ("erro" in passo) {
            const texto = ERRO_DO_DOSSIE[passo.erro] ?? "A IA não conseguiu ler o site agora."
            setResumo({ estado: "falhou", dossie: null, erro: passo.erro })
            setPassos((x) =>
              x.site.estado === "feito"
                ? { ...x, resumo: { estado: "falhou", detalhe: texto } }
                : passo.erro === "site_inacessivel"
                  ? { ...x, site: { estado: "falhou", detalhe: "O site não abriu. Você preenche o resumo à mão." }, resumo: { estado: "falhou", detalhe: "Sem o site, sem resumo da IA." } }
                  : { ...x, site: { estado: "falhou", detalhe: texto }, resumo: { estado: "falhou" } },
            )
          } else if (passo.passo === "site") {
            const n = passo.paginas.length
            setPassos((x) => ({ ...x, site: { estado: "feito", detalhe: `${n} ${n === 1 ? "página lida" : "páginas lidas"}` }, resumo: { estado: "andando" } }))
          } else {
            const t = passo.dossie.topicos.length
            setResumo({ estado: "pronta", dossie: passo.dossie, erro: null })
            setPassos((x) => ({ ...x, site: x.site.estado === "feito" ? x.site : { estado: "feito" }, resumo: { estado: "feito", detalhe: t ? `${t} ${t === 1 ? "tópico encontrado" : "tópicos encontrados"}` : "Resumo pronto" } }))
          }
        },
        controle.signal,
      )
    },
    [empresa.id],
  )

  const comecar = (site: string) => {
    lerSite(site)
    void buscarConcorrentes()
  }

  const sugerirPrompts = useCallback(async () => {
    setPrompts((x) => ({ ...x, estado: "andando", erro: null }))
    const r = await sugerirPerguntas(empresa.id)
    setPrompts(r.ok ? { estado: "pronta", temas: r.dados.temas, erro: null } : { estado: "falhou", temas: [], erro: r.erro })
  }, [empresa.id])

  // Quem chega pelo painel com o site (`?site=`) e sem projeto começa direto, como o "Adicionar website" do Ubersuggest.
  const comecou = useRef(false)
  const [falhaDoSite, setFalhaDoSite] = useState<string | null>(null)
  const criarProjeto = async (entrada: string): Promise<string | null> => {
    const d = dominioDe(entrada)
    if (!d) return "Use o endereço do site, como suaempresa.com.br."
    const r = await salvarProjeto(empresa.id, { dominio: d, etapa: 1 })
    if (!r.ok) return textoDaFalha(r.erro)
    await recarregar()
    comecar(d)
    const s = mercado.projeto?.segmentacao
    setVista(s?.para && s?.foco ? "gerando" : "configuracao")
    return null
  }
  const doPainel = params.get("site")
  useEffect(() => {
    if (comecou.current || p || !doPainel) return
    comecou.current = true
    void criarProjeto(doPainel).then(setFalhaDoSite)
    // Só uma vez, ao abrir com o site do painel.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // ─── Andar entre as etapas ───
  const concluido = (p?.etapa ?? 0) >= 5
  const seguir = (de: 1 | 2 | 3 | 4) => async (estado: EstadoDaEtapa) => {
    const proxima = de + 1
    await Promise.all([salvarAndamento(empresa.id, { etapas: { [CHAVES_DAS_ETAPAS[de - 1]]: estado } }), proxima > (p?.etapa ?? 0) ? salvarProjeto(empresa.id, { etapa: proxima }) : null])
    await recarregar()
    setVista(concluido || de === 4 ? "pronto" : (proxima as 2 | 3 | 4))
    window.scrollTo({ top: 0 })
  }
  const ir = (v: Vista) => {
    setVista(v)
    window.scrollTo({ top: 0 })
  }

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <nav aria-label="Caminho" className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <ol className="flex items-center gap-1 text-xs text-muted-foreground">
          <li>
            <Link to="/competitors" className="hover:text-foreground hover:underline">
              Concorrentes
            </Link>
          </li>
          <li aria-hidden>
            <ChevronRight className="size-3" />
          </li>
          <li aria-current="page" className="text-foreground">
            {p ? `Projeto de ${dominio}` : "Novo projeto"}
          </li>
        </ol>
        {p && typeof vista === "number" && <Progresso vista={vista} etapas={p.etapas} ir={ir} />}
      </nav>

      {vista === "site" && <EtapaDoSite inicial={dominio || (doPainel ?? "")} falhaInicial={falhaDoSite} criar={criarProjeto} />}
      {vista === "configuracao" && p && (
        <ConfiguracaoRapida
          inicial={p.segmentacao}
          passoAtual={passos.site.estado === "feito" ? passos.resumo : passos.site}
          dominio={dominio}
          responder={(s) => void salvarAndamento(empresa.id, { segmentacao: s })}
          seguir={() => ir("gerando")}
        />
      )}
      {vista === "gerando" && p && <Gerando dominio={dominio} passos={passos} seguir={() => ir(1)} />}
      {vista === 1 && p && (
        <EtapaDoResumo
          empresa={empresa}
          dominio={dominio}
          para={p.segmentacao.para}
          geracao={resumo}
          lerSite={() => {
            lerSite(dominio)
            ir("gerando")
            if (concorrentes.estado !== "pronta") void buscarConcorrentes()
          }}
          avaliacoes={p.avaliacoes}
          voltar={() => ir("site")}
          seguir={seguir(1)}
        />
      )}
      {vista === 2 && (
        <EtapaDosConcorrentes
          empresa={empresa}
          mercado={mercado}
          sugestoes={concorrentes}
          tentarDeNovo={() => void buscarConcorrentes()}
          voltar={() => ir(1)}
          seguir={seguir(2)}
        />
      )}
      {vista === 3 && <EtapaDosPrompts empresa={empresa} sugestoes={prompts} sugerir={() => void sugerirPrompts()} voltar={() => ir(2)} seguir={seguir(3)} aoAdicionar={setPromptsAdicionados} />}
      {vista === 4 && <EtapaDasPalavras empresa={empresa} seoLigado={mercado.configurado.seo} voltar={() => ir(3)} seguir={seguir(4)} />}
      {vista === "pronto" && p && <Pronto empresa={empresa} mercado={mercado} promptsAdicionados={promptsAdicionados} ir={ir} />}
      <BuscaQuandoAbreNaEtapa2 vista={vista} estado={passos.concorrentes.estado} buscar={buscarConcorrentes} />
    </div>
  )
}

/** Quem volta direto à etapa 2 (sem passar pela leitura do site) busca os sugeridos ao abrir. */
function BuscaQuandoAbreNaEtapa2({ vista, estado, buscar }: { vista: Vista; estado: Passo["estado"]; buscar: () => Promise<void> }) {
  const buscou = useRef(false)
  useEffect(() => {
    if (vista !== 2 || estado !== "fila" || buscou.current) return
    buscou.current = true
    void buscar()
  }, [vista, estado, buscar])
  return null
}

/** As 4 etapas no topo, com o estado de cada uma; a etapa já vista abre com um clique. */
function Progresso({ vista, etapas, ir }: { vista: 1 | 2 | 3 | 4; etapas: Partial<Record<(typeof CHAVES_DAS_ETAPAS)[number], EstadoDaEtapa>>; ir: (v: Vista) => void }) {
  return (
    <ol className="flex flex-wrap items-center gap-x-1 gap-y-1 text-xs" aria-label="Etapas do projeto">
      {ETAPAS.map((nome, i) => {
        const n = (i + 1) as 1 | 2 | 3 | 4
        const estado = etapas[CHAVES_DAS_ETAPAS[i]]
        const atual = vista === n
        const pode = !atual && (estado || n < vista)
        const conteudo = (
          <>
            <span className={cn("flex size-4 items-center justify-center tabular-nums", estado === "feita" && !atual && "text-emerald-700")}>
              {estado === "feita" && !atual ? <Check className="size-3.5" aria-hidden /> : n}
            </span>
            {/* No celular, só a etapa atual leva o nome; as outras ficam no número ou no ✓ (o nome segue para o leitor de tela). */}
            <span className={cn(atual ? "font-medium text-foreground" : "sr-only text-muted-foreground sm:not-sr-only", pode && "group-hover:text-foreground")}>{nome}</span>
            {estado === "pulada" && !atual && <span aria-hidden className="hidden text-muted-foreground sm:inline">(pulada)</span>}
            <span className="sr-only">{atual ? ", etapa atual" : estado === "feita" ? ", feita" : estado === "pulada" ? ", pulada" : ""}</span>
          </>
        )
        return (
          <li key={nome} className="flex items-center gap-1" aria-current={atual ? "step" : undefined}>
            {i > 0 && <ChevronRight aria-hidden className="size-3 text-muted-foreground" />}
            {pode ? (
              <button type="button" onClick={() => ir(n)} className="group flex items-center gap-1 rounded-sm px-1 py-0.5 hover:bg-muted">
                {conteudo}
              </button>
            ) : (
              <span className="flex items-center gap-1 px-1 py-0.5">{conteudo}</span>
            )}
          </li>
        )
      })}
    </ol>
  )
}

// ─── O site ────────────────────────────────────────────────────────────────────────────────────────────────

function EtapaDoSite({ inicial, falhaInicial, criar }: { inicial: string; falhaInicial: string | null; criar: (site: string) => Promise<string | null> }) {
  const [site, setSite] = useState(inicial)
  const [falha, setFalha] = useState<string | null>(null)
  const [ocupado, setOcupado] = useState(false)
  const enviar = async (e: FormEvent) => {
    e.preventDefault()
    setOcupado(true)
    setFalha(await criar(site))
    setOcupado(false)
  }
  const erro = falha ?? falhaInicial
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-6 py-6">
      <div className="flex flex-col items-center gap-2 text-center">
        <h1 className="font-display text-2xl font-semibold text-balance">Seu mercado começa pelo seu site</h1>
        <p className="text-sm text-pretty text-muted-foreground">A IA lê o site e monta o resumo do negócio. Depois, a The Growth encontra quem disputa o seu público e acompanha o que eles anunciam.</p>
      </div>
      <Card>
        <CardContent>
          <form onSubmit={enviar} className="flex flex-col gap-2">
            <Label htmlFor="site-do-projeto">Endereço do site</Label>
            <div className="flex flex-wrap gap-2">
              <Input id="site-do-projeto" value={site} onChange={(e) => setSite(e.target.value)} placeholder="suaempresa.com.br" className="min-w-0 flex-1 basis-56" aria-invalid={!!erro} aria-describedby={erro ? "erro-do-site" : undefined} autoFocus />
              <Button type="submit" disabled={ocupado || !site.trim()} aria-busy={ocupado}>
                {ocupado ? "Começando…" : "Começar a análise"}
              </Button>
            </div>
            {erro && (
              <p id="erro-do-site" role="alert" className="text-xs text-destructive">
                {erro}
              </p>
            )}
          </form>
        </CardContent>
      </Card>
    </div>
  )
}

// ─── Configuração rápida ───────────────────────────────────────────────────────────────────────────────────

const PERGUNTAS: { chave: keyof Segmentacao; titulo: string; opcoes: { valor: string; rotulo: string; detalhe: string }[] }[] = [
  {
    chave: "para",
    titulo: "Para quem é este projeto?",
    opcoes: [
      { valor: "marca", rotulo: "Minha marca", detalhe: "A empresa em que eu trabalho" },
      { valor: "clientes", rotulo: "Um cliente", detalhe: "Cuido do marketing de outras empresas" },
    ],
  },
  {
    chave: "foco",
    titulo: "O que você quer ver primeiro?",
    opcoes: [
      { valor: "anuncios", rotulo: "Os anúncios dos concorrentes", detalhe: "Meta, Google e LinkedIn" },
      { valor: "google", rotulo: "Os concorrentes no Google", detalhe: "Tráfego, palavras-chave e posições" },
      { valor: "ias", rotulo: "A marca nas respostas das IAs", detalhe: "ChatGPT, Gemini e Google" },
    ],
  },
]

function ConfiguracaoRapida({ inicial, passoAtual, dominio, responder, seguir }: { inicial: Segmentacao; passoAtual: Passo; dominio: string; responder: (s: Segmentacao) => void; seguir: () => void }) {
  const [i, setI] = useState(() => Math.max(0, PERGUNTAS.findIndex((q) => !inicial[q.chave])))
  const primeira = useRef<HTMLButtonElement>(null)
  useEffect(() => primeira.current?.focus(), [i])
  const q = PERGUNTAS[i]
  const escolher = (valor: string) => {
    responder({ [q.chave]: valor } as Segmentacao)
    if (i + 1 < PERGUNTAS.length) setI(i + 1)
    else seguir()
  }
  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6 py-4">
      <div className="flex items-center gap-3">
        <Progress value={((i + 1) / PERGUNTAS.length) * 100} aria-label={`Pergunta ${i + 1} de ${PERGUNTAS.length}`} className="flex-1" />
        <Button variant="ghost" size="sm" onClick={seguir}>
          Pular
        </Button>
      </div>
      <div key={q.chave} className="flex flex-col gap-4 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-right-2 duration-300">
        <h1 className="text-center font-display text-2xl font-semibold text-balance">{q.titulo}</h1>
        <div className="flex flex-col gap-2" role="group" aria-label={q.titulo}>
          {q.opcoes.map((o, n) => (
            <button
              key={o.valor}
              ref={n === 0 ? primeira : undefined}
              type="button"
              onClick={() => escolher(o.valor)}
              className="flex flex-col items-start gap-0.5 rounded-xl bg-card px-4 py-3 text-left shadow-xs ring-1 ring-foreground/10 transition-[box-shadow,background-color] outline-none hover:bg-muted/60 hover:ring-primary/40 focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span className="text-sm font-medium">{o.rotulo}</span>
              <span className="text-xs text-muted-foreground">{o.detalhe}</span>
            </button>
          ))}
        </div>
      </div>
      <p className="flex items-center justify-center gap-2 text-xs text-muted-foreground" role="status">
        {passoAtual.estado === "andando" || passoAtual.estado === "fila" ? (
          <>
            <BarrasQueSobem className="size-3.5" />
            Enquanto isso, lendo {dominio}…
          </>
        ) : passoAtual.estado === "feito" ? (
          <>
            <Check className="size-3.5 text-emerald-700" aria-hidden />O resumo de {dominio} está pronto.
          </>
        ) : (
          <>A leitura de {dominio} não terminou. Você vê o porquê a seguir.</>
        )}
      </p>
    </div>
  )
}

// ─── Gerando o resumo do negócio ───────────────────────────────────────────────────────────────────────────

function Gerando({ dominio, passos, seguir }: { dominio: string; passos: { site: Passo; resumo: Passo; concorrentes: Passo }; seguir: () => void }) {
  const lista: { chave: keyof typeof passos; nome: string }[] = [
    { chave: "site", nome: `Lendo ${dominio}` },
    { chave: "resumo", nome: "Escrevendo o resumo do negócio" },
    { chave: "concorrentes", nome: "Encontrando os concorrentes" },
  ]
  const terminou = (x: Passo) => x.estado === "feito" || x.estado === "falhou" || x.estado === "sem_fonte"
  const tudo = lista.every((l) => terminou(passos[l.chave]))
  const resumoPronto = terminou(passos.resumo)
  // Os 3 terminaram: segue sozinho para o resumo (sem esperar de enfeite).
  useEffect(() => {
    if (tudo) seguir()
  }, [tudo, seguir])
  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6 py-4">
      <div className="flex flex-col items-center gap-2 text-center">
        <h1 className="font-display text-2xl font-semibold text-balance">Gerando o resumo do negócio</h1>
        <p className="text-sm text-muted-foreground">Cada passo marca quando termina de verdade.</p>
      </div>
      <ol className="flex flex-col rounded-xl bg-card shadow-xs ring-1 ring-foreground/10" aria-live="polite">
        {lista.map(({ chave, nome }) => {
          const x = passos[chave]
          return (
            <li key={chave} className="flex items-start gap-3 border-b border-border px-4 py-3 last:border-0">
              <span className="mt-0.5 flex size-4 shrink-0 items-center justify-center">
                {x.estado === "andando" ? (
                  <BarrasQueSobem />
                ) : x.estado === "feito" ? (
                  <Check className="size-4 text-emerald-700 motion-safe:animate-in motion-safe:zoom-in-50 duration-200" aria-hidden />
                ) : x.estado === "falhou" ? (
                  <CircleAlert className="size-4 text-amber-600" aria-hidden />
                ) : x.estado === "sem_fonte" ? (
                  <Minus className="size-4 text-muted-foreground" aria-hidden />
                ) : (
                  <span className="size-1.5 rounded-full bg-brand-slate" aria-hidden />
                )}
              </span>
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className={cn("text-sm", x.estado === "fila" ? "text-muted-foreground" : "font-medium")}>
                  {nome}
                  <span className="sr-only">
                    {x.estado === "andando" ? ": em andamento" : x.estado === "feito" ? ": feito" : x.estado === "falhou" ? ": não deu certo" : x.estado === "sem_fonte" ? ": fonte não ligada" : ": na fila"}
                  </span>
                </span>
                {x.detalhe && <span className="text-xs text-muted-foreground">{x.detalhe}</span>}
              </span>
            </li>
          )
        })}
      </ol>
      {resumoPronto && !tudo && (
        <div className="flex justify-center">
          <Button size="sm" onClick={seguir}>
            Ver o resumo
          </Button>
        </div>
      )}
    </div>
  )
}

// ─── Projeto pronto ────────────────────────────────────────────────────────────────────────────────────────

function Pronto({ empresa, mercado, promptsAdicionados, ir }: { empresa: EmpresaReal; mercado: MercadoDaEmpresa; promptsAdicionados: number | null; ir: (v: Vista) => void }) {
  const geo = useMonitorDeGeo(empresa.id)
  const p = mercado.projeto!
  const nc = mercado.concorrentes.length
  const perguntas = geo.dados ? geo.dados.perguntas.filter((q) => q.ativa).length : promptsAdicionados
  const semPagina = mercado.concorrentes.filter((c) => c.paginas.length === 0)
  const resultado: string[] = [
    "Salvo no contexto da empresa",
    nc ? `${nc} ${nc === 1 ? "concorrente acompanhado" : "concorrentes acompanhados"}` : "Nenhum concorrente ainda",
    perguntas ? `${perguntas} ${perguntas === 1 ? "pergunta" : "perguntas"} no Monitor de GEO` : "Nenhuma pergunta ainda",
    mercado.palavras ? `${mercado.palavras} ${mercado.palavras === 1 ? "palavra" : "palavras"}, posição conferida toda semana` : "Nenhuma palavra ainda",
  ]
  const pendentes = CHAVES_DAS_ETAPAS.filter((k) => p.etapas[k] !== "feita").length
  // O primeiro passo depois do projeto, pelo que a pessoa quis ver primeiro na configuração rápida.
  const destino =
    p.segmentacao.foco === "google"
      ? { rotulo: "Ver o tráfego no Google", para: "/competitors/trafego" }
      : p.segmentacao.foco === "ias"
        ? { rotulo: "Abrir o Monitor de GEO", para: "/geo" }
        : { rotulo: "Ver os concorrentes", para: "/competitors" }
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-6 py-4">
      <div className="flex flex-col items-center gap-3 text-center">
        <BarrasQueSobem modo="pronto" className="size-10" />
        <h1 className="font-display text-2xl font-semibold text-balance">{pendentes ? "Projeto quase pronto" : "Projeto pronto"}</h1>
        <p className="text-sm text-pretty text-muted-foreground">
          {pendentes
            ? `${p.dominio} está no Mercado. ${pendentes === 1 ? "Falta uma etapa" : `Faltam ${pendentes} etapas`}, que você faz agora ou quando quiser.`
            : `${p.dominio} e os concorrentes estão no Mercado. A coleta de anúncios roda todo dia e a posição no Google, toda semana.`}
        </p>
      </div>
      <ol className="flex flex-col rounded-xl bg-card shadow-xs ring-1 ring-foreground/10" aria-label="Etapas do projeto">
        {ETAPAS.map((nome, i) => {
          const estado = p.etapas[CHAVES_DAS_ETAPAS[i]]
          return (
            <li key={nome} className="flex items-center gap-3 border-b border-border px-4 py-3 last:border-0">
              <span className="flex size-4 shrink-0 items-center justify-center">
                {estado === "feita" ? <Check className="size-4 text-emerald-700" aria-hidden /> : <Minus className="size-4 text-muted-foreground" aria-hidden />}
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="text-sm font-medium">
                  {nome}
                  <span className="sr-only">{estado === "feita" ? ", feita" : estado === "pulada" ? ", pulada" : ", a fazer"}</span>
                </span>
                <span className="text-xs text-muted-foreground">{estado === "feita" ? resultado[i] : estado === "pulada" ? "Pulada" : "A fazer"}</span>
              </span>
              <Button variant={estado === "feita" ? "ghost" : "outline"} size="xs" onClick={() => ir((i + 1) as 1 | 2 | 3 | 4)} aria-label={`${estado === "feita" ? "Revisar" : "Fazer agora"}: ${nome}`}>
                {estado === "feita" ? "Revisar" : "Fazer agora"}
              </Button>
            </li>
          )
        })}
      </ol>
      {nc > 0 && semPagina.length > 0 && mercado.configurado.anuncios && (
        <p className="text-center text-sm text-muted-foreground">
          Para ver os anúncios, confirme a página que anuncia por {semPagina.length === 1 ? semPagina[0].nome : `cada concorrente (faltam ${semPagina.length})`}.{" "}
          <Link to={`/competitors/c/${semPagina[0].id}#paginas`} className="font-medium text-link underline-offset-4 hover:underline">
            Confirmar {semPagina.length === 1 ? "a página" : `a de ${semPagina[0].nome}`}
          </Link>
        </p>
      )}
      <div className="flex flex-wrap justify-center gap-2">
        <Link to={destino.para} className={cn(buttonVariants())}>
          {destino.rotulo}
        </Link>
        {destino.para !== "/competitors" && (
          <Link to="/competitors" className={cn(buttonVariants({ variant: "outline" }))}>
            Ver os concorrentes
          </Link>
        )}
      </div>
    </div>
  )
}
