import { Check, ChevronDown, CircleAlert, Clock } from "lucide-react"
import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react"

import { SinalDeTrabalho } from "@/components/movimento/sinal-de-trabalho"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { EstadoDaConsulta } from "@/features/competitors/componentes"
import {
  confirmarPagina,
  diaEMes,
  LIMITE_DE_PAGINAS,
  linkDaPagina,
  removerPagina,
  resolverLinkDaPagina,
  textoDaFalha,
  textoDoErroDoMercado,
  useContasCandidatas,
  type BuscaDeContas,
  type Concorrente,
  type PaginaCandidata,
  type PaginaQueAnuncia,
  type Plataforma,
} from "@/lib/conta/mercado"
import { cn } from "@/lib/utils"
import { TIPO } from "@/styles/tipo"

// Contas que anunciam (contrato 17 · PD-190 a PD-192). A Meta vem primeiro e com o nome explícito, porque é onde quase
// todo concorrente anuncia: a busca ranqueia no servidor (o anúncio no Brasil que leva ao domínio decide) e sempre
// pergunta; a provável vem marcada no topo, com a evidência, e a pessoa confirma com um clique. Nenhuma destas? Colar o
// link (com prévia) ou buscar por outro nome. Google e LinkedIn numa linha cada, com estado e Tentar de novo próprios.

const LINK = "font-medium text-link underline-offset-4 hover:underline"
const NOMES: Record<Plataforma, { titulo: string; fonte: string }> = {
  meta: { titulo: "Meta", fonte: "Facebook e Instagram" },
  google: { titulo: "Google", fonte: "Central de Transparência" },
  linkedin: { titulo: "LinkedIn", fonte: "Biblioteca de anúncios" },
}
const NA_BIBLIOTECA: Record<Plataforma, string> = {
  meta: "Ver na Biblioteca de Anúncios",
  google: "Ver na Central de Transparência",
  linkedin: "Ver na biblioteca do LinkedIn",
}

type Busca = { dados: BuscaDeContas | null; erro: string | null; recarregar: () => Promise<void> }

export function ContasQueAnunciam({ c, recarregar }: { c: Concorrente; recarregar: () => Promise<void> }) {
  const doMeta = c.paginas.filter((p) => p.plataforma === "meta")
  // Sem conta da Meta confirmada, a busca já abre perguntando (sempre pergunta, nunca confirma sozinha). Quem chega do
  // painel ou do projeto pronto (`#paginas`) também.
  const [buscando, setBuscando] = useState(() => doMeta.length === 0 || window.location.hash === "#paginas")
  const [termo, setTermo] = useState<string | undefined>(undefined)
  const [refazendo, setRefazendo] = useState(false)
  const secao = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (window.location.hash === "#paginas") secao.current?.scrollIntoView({ block: "start" })
  }, [])

  const id = buscando ? c.id : null
  const meta = useContasCandidatas(id, "meta", termo)
  const google = useContasCandidatas(id, "google", termo)
  const linkedin = useContasCandidatas(id, "linkedin", termo)
  const buscas: Record<Plataforma, Busca> = { meta, google, linkedin }

  // Buscar de novo com o mesmo termo refaz a busca (o caminho igual não pede de novo sozinho).
  const buscarPor = async (novo: string | undefined) => {
    if (novo === termo) {
      setRefazendo(true)
      await Promise.all([meta.recarregar(), google.recarregar(), linkedin.recarregar()])
      setRefazendo(false)
    } else setTermo(novo)
  }

  return (
    <Card ref={secao} id="paginas" className="scroll-mt-20">
      <CardHeader className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <CardTitle className="font-semibold">Contas que anunciam</CardTitle>
          <CardDescription>Os anúncios de {c.nome} vêm das contas confirmadas aqui, coletados todo dia.</CardDescription>
        </div>
        {!buscando ? (
          <Button size="sm" variant="outline" onClick={() => setBuscando(true)}>
            Procurar contas
          </Button>
        ) : (
          c.paginas.length > 0 && (
            <Button size="sm" variant="ghost" onClick={() => setBuscando(false)}>
              Fechar a busca
            </Button>
          )
        )}
      </CardHeader>
      <CardContent className="flex flex-col gap-6">
        <BlocoDaMeta c={c} confirmadas={doMeta} busca={buscando ? meta : null} refazendo={refazendo} termo={termo} buscarPor={buscarPor} recarregar={recarregar} />
        <div className="flex flex-col divide-y divide-border/70 border-t border-border/70">
          {(["google", "linkedin"] as const).map((pl) => (
            <LinhaDaPlataforma
              key={pl}
              c={c}
              plataforma={pl}
              confirmadas={c.paginas.filter((p) => p.plataforma === pl)}
              busca={buscando ? buscas[pl] : null}
              refazendo={refazendo}
              recarregar={recarregar}
            />
          ))}
        </div>
      </CardContent>
    </Card>
  )
}

function Contagem({ n }: { n: number }) {
  return (
    <span className={cn(TIPO.meta, "whitespace-nowrap tabular-nums text-muted-foreground")}>
      {n} de {LIMITE_DE_PAGINAS} confirmadas
    </span>
  )
}

function Confirmadas({ lista, recarregar }: { lista: PaginaQueAnuncia[]; recarregar: () => Promise<void> }) {
  const [tirando, setTirando] = useState<string | null>(null)
  if (!lista.length) return null
  return (
    <ul aria-label="Confirmadas" className="flex flex-col divide-y divide-border/70">
      {lista.map((p) => (
        <li key={p.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2.5 first:pt-0 last:pb-0">
          <div className="flex min-w-0 flex-col gap-0.5">
            <span className="text-sm font-medium break-words">{p.nome}</span>
            {/* O sinal de status (ícone e palavra, TypeUI): coletada em verde, falha em vermelho, na fila em cinza. */}
            <span className={cn(TIPO.secundario, "flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-muted-foreground")}>
              {p.falha ? (
                <span className="inline-flex items-center gap-1 font-medium text-bad">
                  <CircleAlert aria-hidden className="size-3.5 shrink-0" />A última coleta falhou
                </span>
              ) : p.coletadoEm ? (
                <span className="inline-flex items-center gap-1 font-medium text-good">
                  <Check aria-hidden className="size-3.5 shrink-0" />
                  Coletada em {diaEMes(p.coletadoEm.slice(0, 10))}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 font-medium text-ink-2">
                  <Clock aria-hidden className="size-3.5 shrink-0" />
                  Primeira coleta na fila
                </span>
              )}
              <span aria-hidden>·</span>
              <a href={linkDaPagina(p)} target="_blank" rel="noreferrer" className={LINK}>
                {NA_BIBLIOTECA[p.plataforma]}
              </a>
            </span>
          </div>
          <Button
            variant="ghost"
            size="xs"
            aria-label={`Tirar ${p.nome}`}
            disabled={tirando === p.id}
            onClick={async () => {
              setTirando(p.id)
              await removerPagina(p.id)
              await recarregar()
              setTirando(null)
            }}
          >
            {tirando === p.id ? "Tirando…" : "Tirar"}
          </Button>
        </li>
      ))}
    </ul>
  )
}

// ─── Meta ───────────────────────────────────────────────────────────────────────────────────────────────────

function BlocoDaMeta({
  c,
  confirmadas,
  busca,
  refazendo,
  termo,
  buscarPor,
  recarregar,
}: {
  c: Concorrente
  confirmadas: PaginaQueAnuncia[]
  busca: Busca | null
  refazendo: boolean
  termo?: string
  buscarPor: (t: string | undefined) => Promise<void>
  recarregar: () => Promise<void>
}) {
  const titulo = useId()
  const [confirmando, setConfirmando] = useState<string | null>(null)
  const [falha, setFalha] = useState<string | null>(null)
  const cheio = confirmadas.length >= LIMITE_DE_PAGINAS
  const ja = new Set(confirmadas.map((p) => p.idExterno))

  const confirmar = async (p: PaginaCandidata) => {
    setConfirmando(p.idExterno)
    setFalha(null)
    const r = await confirmarPagina(c.id, { plataforma: "meta", idExterno: p.idExterno, nome: p.nome, extra: { ...p.extra, evidencias: p.evidencias, nivel: p.nivel } })
    setConfirmando(null)
    if (!r.ok) return setFalha(r.erro)
    await recarregar()
  }

  return (
    <section aria-labelledby={titulo} className="flex flex-col gap-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h3 id={titulo} className={TIPO.secao}>
          Meta <span className="font-normal text-muted-foreground">(Facebook e Instagram)</span>
        </h3>
        <Contagem n={confirmadas.length} />
      </div>
      <Confirmadas lista={confirmadas} recarregar={recarregar} />
      {!busca ? (
        confirmadas.length === 0 && <p className="text-sm text-muted-foreground">Nenhuma conta da Meta confirmada.</p>
      ) : (
        <div className={cn("flex flex-col gap-4", confirmadas.length > 0 && "border-t border-border/70 pt-4")}>
          {falha && (
            <p role="alert" className="text-sm text-bad">
              {textoDaFalha(falha)}
            </p>
          )}
          <SugestoesDaMeta c={c} busca={busca} refazendo={refazendo} ja={ja} cheio={cheio} confirmando={confirmando} confirmar={confirmar} />
          {busca.erro !== "mercado_sem_configuracao" && <NenhumaDestas c={c} termo={termo} buscarPor={buscarPor} cheio={cheio} ja={ja} recarregar={recarregar} />}
        </div>
      )}
    </section>
  )
}

function SugestoesDaMeta({
  c,
  busca,
  refazendo,
  ja,
  cheio,
  confirmando,
  confirmar,
}: {
  c: Concorrente
  busca: Busca
  refazendo: boolean
  ja: Set<string>
  cheio: boolean
  confirmando: string | null
  confirmar: (p: PaginaCandidata) => Promise<void>
}) {
  const [tentando, setTentando] = useState(false)
  const tentar = async () => {
    setTentando(true)
    await busca.recarregar()
    setTentando(false)
  }
  const d = busca.dados
  if (refazendo || tentando || (!d && !busca.erro)) return <SinalDeTrabalho fase={`Procurando quem anuncia ${c.dominio} no Brasil`} />
  if (!d || d.estado === "falha") return <EstadoDaConsulta erro={d?.erro ?? busca.erro} fonte="anuncios" tentar={tentar} compacto={busca.erro !== "mercado_sem_configuracao"} />

  const fortes = d.candidatas.filter((x) => x.nivel !== "fraca")
  const fracas = d.candidatas.filter((x) => x.nivel === "fraca")
  const todasSemAnuncio = fracas.every((x) => x.anunciosNoBrasil === 0)
  const nome = d.termo
  const linha = (p: PaginaCandidata) => (
    <Candidata key={p.idExterno} p={p} confirmada={ja.has(p.idExterno)} cheio={cheio} confirmando={confirmando} confirmar={confirmar} />
  )
  return (
    <div className="flex flex-col gap-3">
      {fortes.length > 0 ? (
        <p className="text-sm">
          Encontrei {fortes.length === 1 ? "esta conta que parece" : "estas contas que parecem"} anunciar {nome}. Confere?
        </p>
      ) : (
        <p className="text-sm">
          Não achei conta que anuncie {nome} no Brasil.{" "}
          <span className="text-muted-foreground">{fracas.length ? "Veja as de nome parecido abaixo, cole o link da conta ou busque por outro nome." : "Cole o link da conta ou busque por outro nome."}</span>
        </p>
      )}
      {cheio && <p className="text-sm text-muted-foreground">Cabem {LIMITE_DE_PAGINAS} contas da Meta. Tire uma para confirmar outra.</p>}
      {fortes.length > 0 && <ul className="flex flex-col gap-1">{fortes.map(linha)}</ul>}
      {fracas.length > 0 && (
        <Collapsible defaultOpen={fortes.length === 0}>
          <CollapsibleTrigger className="group flex w-fit items-start gap-1.5 rounded-sm text-left text-sm font-medium text-link underline-offset-4 hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none">
            <ChevronDown aria-hidden className="mt-0.5 size-4 shrink-0 transition-transform duration-150 group-data-[panel-open]:rotate-180" />
            Ver {fracas.length} com nome parecido{todasSemAnuncio ? ", sem anúncio no Brasil" : ""}
          </CollapsibleTrigger>
          <CollapsibleContent>
            <ul className="mt-2 flex flex-col gap-1">{fracas.map(linha)}</ul>
          </CollapsibleContent>
        </Collapsible>
      )}
    </div>
  )
}

function Foto({ src, nome, grande = false }: { src: string | null; nome: string; grande?: boolean }) {
  const [quebrou, setQuebrou] = useState(false)
  const cls = cn("shrink-0 rounded-full", grande ? "size-12" : "size-9")
  if (src && !quebrou) return <img src={src} alt="" className={cn(cls, "bg-muted object-cover")} referrerPolicy="no-referrer" loading="lazy" onError={() => setQuebrou(true)} />
  return (
    <span aria-hidden className={cn(cls, "grid place-items-center bg-muted text-sm font-medium text-muted-foreground")}>
      {nome.trim().charAt(0).toUpperCase()}
    </span>
  )
}

const ROTULO_DO_NIVEL = { provavel: "Provável", pode_ser: "Pode ser", fraca: null } as const

function Candidata({
  p,
  confirmada,
  cheio,
  confirmando,
  confirmar,
}: {
  p: PaginaCandidata
  confirmada: boolean
  cheio: boolean
  confirmando: string | null
  confirmar: (p: PaginaCandidata) => Promise<void>
}) {
  const provavel = p.nivel === "provavel"
  const [decide, ...resto] = p.evidencias
  return (
    <li
      data-nivel={p.nivel}
      className={cn("flex flex-col gap-3 rounded-lg px-3 py-3 sm:flex-row sm:items-start", provavel ? "bg-primary-subtle ring-1 ring-primary/20" : "ring-1 ring-transparent")}
    >
      <div className="flex min-w-0 flex-1 gap-3">
        <Foto src={p.imagem} nome={p.nome} />
        <div className="flex min-w-0 flex-col gap-0.5">
          <p className="flex flex-wrap items-baseline gap-x-2">
            <span className="text-sm font-medium break-words">{p.nome}</span>
            {ROTULO_DO_NIVEL[p.nivel] && <span className={cn(TIPO.meta, "font-medium", provavel ? "text-primary" : "text-muted-foreground")}>{ROTULO_DO_NIVEL[p.nivel]}</span>}
          </p>
          {decide && <p className={cn(TIPO.secundario, "text-foreground")}>{decide}</p>}
          {(resto.length > 0 || p.detalhe) && <p className={cn(TIPO.secundario, "text-muted-foreground")}>{[resto.slice(0, 2).join(". "), p.detalhe].filter(Boolean).join(". ")}</p>}
          <a href={linkDaPagina(p)} target="_blank" rel="noreferrer" className={cn(TIPO.secundario, LINK, "w-fit")}>
            {NA_BIBLIOTECA[p.plataforma]}
          </a>
        </div>
      </div>
      <div className="shrink-0 pl-12 sm:pl-0">
        {confirmada ? (
          <span className="inline-flex h-8 items-center gap-1 text-sm font-medium text-good">
            <Check aria-hidden className="size-4 shrink-0" />
            Confirmada
          </span>
        ) : (
          !cheio && (
            <Button size="sm" variant={provavel ? "default" : "outline"} aria-label={`Confirmar ${p.nome}`} disabled={confirmando !== null} onClick={() => void confirmar(p)}>
              {confirmando === p.idExterno ? "Confirmando…" : "Confirmar"}
            </Button>
          )
        )}
      </div>
    </li>
  )
}

// ─── Nenhuma destas: colar o link ou buscar por outro nome ──────────────────────────────────────────────────

function NenhumaDestas({
  c,
  termo,
  buscarPor,
  cheio,
  ja,
  recarregar,
}: {
  c: Concorrente
  termo?: string
  buscarPor: (t: string | undefined) => Promise<void>
  cheio: boolean
  ja: Set<string>
  recarregar: () => Promise<void>
}) {
  const titulo = useId()
  const [link, setLink] = useState("")
  const [lendo, setLendo] = useState(false)
  const [falha, setFalha] = useState<string | null>(null)
  const [previa, setPrevia] = useState<PaginaCandidata | null>(null)
  const [confirmando, setConfirmando] = useState(false)
  const [outro, setOutro] = useState(termo ?? "")
  const campo = useRef<HTMLInputElement>(null)

  const ver = async (e: FormEvent) => {
    e.preventDefault()
    if (!link.trim()) return setFalha("link_vazio")
    setLendo(true)
    setFalha(null)
    setPrevia(null)
    const r = await resolverLinkDaPagina(c.id, link.trim())
    setLendo(false)
    if (!r.ok) return setFalha(r.erro)
    setPrevia(r.dados.candidata)
  }
  const confirmar = async () => {
    if (!previa) return
    setConfirmando(true)
    setFalha(null)
    const r = await confirmarPagina(c.id, { plataforma: "meta", idExterno: previa.idExterno, nome: previa.nome, extra: { ...previa.extra, origem: "link" } })
    setConfirmando(false)
    if (!r.ok) return setFalha(r.erro)
    setPrevia(null)
    setLink("")
    await recarregar()
  }
  const textoDoErro = (e: string) =>
    e === "link_vazio" ? "Cole o link da página ou da Biblioteca de Anúncios." : e === "dados_invalidos" ? "Cole um link de até 500 caracteres." : textoDaFalha(e)

  return (
    <section aria-labelledby={titulo} className="flex flex-col gap-5 rounded-lg bg-muted/50 p-4">
      <h4 id={titulo} className={TIPO.tituloDoCartao}>
        Nenhuma destas?
      </h4>
      <form onSubmit={ver} className="flex flex-col gap-1.5" noValidate>
        <Label htmlFor="link-da-conta">Cole o link da Biblioteca de Anúncios ou da página</Label>
        <div className="flex flex-wrap gap-2">
          <Input
            ref={campo}
            id="link-da-conta"
            value={link}
            onChange={(e) => setLink(e.target.value)}
            inputMode="url"
            autoComplete="off"
            aria-describedby="link-da-conta-dica"
            aria-invalid={falha && !previa ? true : undefined}
            className="min-w-0 flex-1 basis-56 bg-card"
          />
          <Button type="submit" size="sm" variant="outline" disabled={lendo} className="bg-card">
            {lendo ? "Lendo o link…" : "Ver a conta"}
          </Button>
        </div>
        <p id="link-da-conta-dica" className={cn(TIPO.secundario, "text-muted-foreground")}>
          Serve o link da página do anunciante na Biblioteca de Anúncios, da página no Facebook, do perfil no Instagram ou o ID da página.
        </p>
        {falha && (
          <p role="alert" className="text-sm text-bad">
            {textoDoErro(falha)}
          </p>
        )}
      </form>
      {lendo && <SinalDeTrabalho fase="Lendo a conta e os anúncios dela no Brasil" />}
      {previa && (
        <div role="group" aria-label={`Prévia de ${previa.nome}`} className="flex flex-col gap-3 rounded-lg bg-card p-4 shadow-xs ring-1 ring-foreground/10">
          <div className="flex min-w-0 gap-3">
            <Foto src={previa.imagem} nome={previa.nome} grande />
            <div className="flex min-w-0 flex-col gap-0.5">
              <span className="text-sm font-medium break-words">{previa.nome}</span>
              <span className={cn(TIPO.secundario, "tabular-nums text-muted-foreground")}>ID {previa.idExterno}</span>
              <span className={cn(TIPO.secundario, "text-foreground")}>
                {previa.anunciosNoBrasil
                  ? `${previa.anunciosNoBrasil.toLocaleString("pt-BR")} anúncio${previa.anunciosNoBrasil === 1 ? " ativo" : "s ativos"} no Brasil`
                  : "Nenhum anúncio ativo no Brasil agora"}
              </span>
              {previa.detalhe && <span className={cn(TIPO.secundario, "text-muted-foreground")}>{previa.detalhe}</span>}
              <a href={linkDaPagina(previa)} target="_blank" rel="noreferrer" className={cn(TIPO.secundario, LINK, "w-fit")}>
                {NA_BIBLIOTECA.meta}
              </a>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {ja.has(previa.idExterno) ? (
              <span className="text-sm text-muted-foreground">Esta conta já está confirmada.</span>
            ) : cheio ? (
              <span className="text-sm text-muted-foreground">Cabem {LIMITE_DE_PAGINAS} contas da Meta. Tire uma para confirmar esta.</span>
            ) : (
              <Button size="sm" onClick={() => void confirmar()} disabled={confirmando}>
                {confirmando ? "Confirmando…" : "Confirmar esta conta"}
              </Button>
            )}
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setPrevia(null)
                campo.current?.focus()
              }}
            >
              Cancelar
            </Button>
          </div>
        </div>
      )}
      <form
        className="flex flex-col gap-1.5"
        onSubmit={(e) => {
          e.preventDefault()
          void buscarPor(outro.trim().length >= 2 ? outro.trim() : undefined)
        }}
      >
        <Label htmlFor="outro-nome">Ou busque por outro nome</Label>
        <div className="flex flex-wrap gap-2">
          <Input id="outro-nome" value={outro} onChange={(e) => setOutro(e.target.value)} maxLength={80} aria-describedby="outro-nome-dica" className="min-w-0 flex-1 basis-56 bg-card" />
          <Button type="submit" size="sm" variant="outline" className="bg-card">
            Buscar
          </Button>
        </div>
        <p id="outro-nome-dica" className={cn(TIPO.secundario, "text-muted-foreground")}>
          A marca pode anunciar pela página do fundador ou do produto. Vazio, a busca usa {c.nome}.
        </p>
      </form>
    </section>
  )
}

// ─── Google e LinkedIn ──────────────────────────────────────────────────────────────────────────────────────

function LinhaDaPlataforma({
  c,
  plataforma,
  confirmadas,
  busca,
  refazendo,
  recarregar,
}: {
  c: Concorrente
  plataforma: "google" | "linkedin"
  confirmadas: PaginaQueAnuncia[]
  busca: Busca | null
  refazendo: boolean
  recarregar: () => Promise<void>
}) {
  const titulo = useId()
  const [tentando, setTentando] = useState(false)
  const [confirmando, setConfirmando] = useState<string | null>(null)
  const [falha, setFalha] = useState<string | null>(null)
  const nome = NOMES[plataforma]
  const ja = new Set(confirmadas.map((p) => p.idExterno))
  const cheio = confirmadas.length >= LIMITE_DE_PAGINAS
  const tentar = async () => {
    setTentando(true)
    await busca?.recarregar()
    setTentando(false)
  }
  const confirmar = async (p: PaginaCandidata) => {
    setConfirmando(p.idExterno)
    setFalha(null)
    const r = await confirmarPagina(c.id, { plataforma, idExterno: p.idExterno, nome: p.nome, extra: p.extra })
    setConfirmando(null)
    if (!r.ok) return setFalha(r.erro)
    await recarregar()
  }

  let estado: ReactNode = null
  const d = busca?.dados ?? null
  // Sem a SearchAPI, a Configuração pendente da Meta já diz o porquê: as linhas não repetem.
  if (busca && busca.erro !== "mercado_sem_configuracao") {
    const erro = d?.estado === "falha" ? d.erro : !d ? busca.erro : null
    if (refazendo || tentando || (!d && !busca.erro)) {
      estado = <SinalDeTrabalho fase={plataforma === "google" ? "Procurando na Central de Transparência do Google" : "Procurando na biblioteca do LinkedIn"} />
    } else if (erro) {
      const t = textoDoErroDoMercado(erro, "anuncios")
      estado = (
        <div role="alert" className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm">
          <span className="text-muted-foreground">
            {erro === "fornecedor_indisponivel" ? `A ${plataforma === "google" ? "Central de Transparência" : "biblioteca do LinkedIn"} não respondeu agora.` : t.texto}
          </span>
          {t.tentar && (
            <Button size="xs" variant="outline" onClick={() => void tentar()} aria-label={`Tentar de novo no ${nome.titulo}`}>
              Tentar de novo
            </Button>
          )}
        </div>
      )
    } else if (d && d.candidatas.length === 0) {
      estado = (
        <p className="text-sm text-muted-foreground">
          {plataforma === "google" ? `Nenhum anunciante encontrado para ${d.termo}.` : `Nenhuma conta com anúncios no último ano para ${d.termo}.`}
        </p>
      )
    } else if (d) {
      estado = (
        <ul className="flex flex-col gap-1">
          {d.candidatas.map((p) => (
            <li key={p.idExterno} className="flex flex-col gap-2 py-1.5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex min-w-0 flex-col gap-0.5">
                <span className="text-sm font-medium break-words">{p.nome}</span>
                <span className={cn(TIPO.secundario, "text-muted-foreground")}>
                  {[p.evidencias[0], p.detalhe].filter(Boolean).join(". ")}
                  {" · "}
                  <a href={linkDaPagina(p)} target="_blank" rel="noreferrer" className={LINK}>
                    {NA_BIBLIOTECA[plataforma]}
                  </a>
                </span>
              </div>
              {ja.has(p.idExterno) ? (
                <span className="inline-flex items-center gap-1 text-sm font-medium text-good">
                  <Check aria-hidden className="size-4 shrink-0" />
                  Confirmada
                </span>
              ) : (
                !cheio && (
                  <Button size="sm" variant="outline" className="self-start sm:self-auto" aria-label={`Confirmar ${p.nome}`} disabled={confirmando !== null} onClick={() => void confirmar(p)}>
                    {confirmando === p.idExterno ? "Confirmando…" : "Confirmar"}
                  </Button>
                )
              )}
            </li>
          ))}
        </ul>
      )
    }
  }

  return (
    <section aria-labelledby={titulo} className="flex flex-col gap-2 py-4 last:pb-0">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h3 id={titulo} className={TIPO.tituloDoCartao}>
          {nome.titulo} <span className="font-normal text-muted-foreground">({nome.fonte})</span>
        </h3>
        <Contagem n={confirmadas.length} />
      </div>
      <Confirmadas lista={confirmadas} recarregar={recarregar} />
      {falha && (
        <p role="alert" className="text-sm text-bad">
          {textoDaFalha(falha)}
        </p>
      )}
      {estado ?? (confirmadas.length === 0 && <p className="text-sm text-muted-foreground">Nenhuma conta confirmada.</p>)}
    </section>
  )
}
