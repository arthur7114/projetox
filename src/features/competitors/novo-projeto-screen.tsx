import { X } from "lucide-react"
import { useRef, useState, type FormEvent, type ReactNode } from "react"
import { Link, useNavigate, useSearchParams } from "react-router"

import { TelaQueNaoCarregou } from "@/components/domain/falha-de-leitura"
import { useAskScreenContext } from "@/components/shell/ask-context"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Textarea } from "@/components/ui/textarea"
import { EstadoDaConsulta, Lacuna } from "@/features/competitors/componentes"
import { chamarApi } from "@/lib/conta/api"
import { useApi } from "@/lib/conta/dados"
import { empresaAberta, type EmpresaReal } from "@/lib/conta/empresa-aberta"
import {
  adicionarConcorrentes,
  compacto,
  dominioDe,
  ETAPAS,
  lerCsvDeDominios,
  numero,
  salvarPalavras,
  salvarProjeto,
  textoDaFalha,
  useMercado,
  usePalavrasSugeridas,
  useSugestoesDeConcorrentes,
  type MercadoDaEmpresa,
} from "@/lib/conta/mercado"
import { cn } from "@/lib/utils"

// Mercado › Concorrentes › Novo projeto (PD-110 · contrato 17), como o do Ubersuggest: o site e as 4 etapas.
//   1 Resumo do negócio   o dossiê da empresa (contrato da frente IA: GET, POST gerar {site}, PUT), que a IA lê do site
//   2 Concorrentes        sugeridos pela DataForSEO, marcados, digitados ou de um CSV (até 10)
//   3 Prompts de IA       ficam no Monitor de GEO: a etapa leva até lá
//   4 Palavras-chave      as do site e as dos concorrentes, para o acompanhamento de posição (até 50)
// A etapa fica no banco (`mercado_projetos.etapa`): quem sai no meio volta onde parou.

type TipoDeNegocio = "ecommerce" | "servicos" | "saas" | "negocio_local" | "infoproduto" | "industria" | "outro"
const TIPOS: { id: TipoDeNegocio; rotulo: string }[] = [
  { id: "ecommerce", rotulo: "Loja virtual" },
  { id: "servicos", rotulo: "Serviços" },
  { id: "saas", rotulo: "Software por assinatura" },
  { id: "negocio_local", rotulo: "Negócio local" },
  { id: "infoproduto", rotulo: "Cursos e infoprodutos" },
  { id: "industria", rotulo: "Indústria ou venda para empresas" },
  { id: "outro", rotulo: "Outro" },
]

/** O dossiê da empresa, no contrato da frente IA, Configurações e MCP. */
type Dossie = {
  marca: string | null
  dominio: string | null
  site: string | null
  tipoDeNegocio: TipoDeNegocio | null
  segmento: string | null
  idioma: string | null
  local: string | null
  sobre: string | null
  produtos: string | null
  topicos: string[]
  vantagem: string | null
  clientesAlvo: string | null
  objetivos: string | null
}
type DossieSalvo = Dossie & { administrador: boolean; atualizadoEm: string | null }

const LINK = "font-medium text-link underline-offset-4 hover:underline"
const MAX_CONCORRENTES = 10
const MAX_PALAVRAS = 50

export function NovoProjetoScreen() {
  return empresaAberta ? <NovoProjeto empresa={empresaAberta} /> : null
}

function NovoProjeto({ empresa }: { empresa: EmpresaReal }) {
  const mercado = useMercado(empresa.id)
  useAskScreenContext("Mercado › Novo projeto", ["Montagem do projeto em 4 etapas: resumo do negócio, concorrentes, prompts de IA e palavras-chave"])
  if (mercado.erro && !mercado.dados) return <TelaQueNaoCarregou titulo="Novo projeto" oque="o projeto" erro={mercado.erro} tentar={mercado.recarregar} />
  if (!mercado.dados) return <Skeleton className="mx-auto h-96 w-full max-w-4xl rounded-xl" />
  return <Fluxo empresa={empresa} mercado={mercado.dados} recarregar={mercado.recarregar} />
}

function Fluxo({ empresa, mercado, recarregar }: { empresa: EmpresaReal; mercado: MercadoDaEmpresa; recarregar: () => Promise<void> }) {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [etapa, setEtapa] = useState(mercado.projeto ? Math.min(mercado.projeto.etapa, 4) : 0)
  const [gerado, setGerado] = useState<{ dossie: Dossie } | { erro: string } | null>(null)
  const ir = async (n: number) => {
    await salvarProjeto(empresa.id, { etapa: Math.min(n, 5) })
    await recarregar()
    if (n > 4) return navigate("/competitors")
    setEtapa(n)
    window.scrollTo({ top: 0 })
  }

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
      <nav aria-label="Caminho" className="text-sm text-muted-foreground">
        <Link to="/competitors" className="hover:text-foreground hover:underline">
          Concorrentes
        </Link>
        <span aria-hidden> / </span>
        <span>Novo projeto</span>
      </nav>
      {etapa > 0 && <Progresso etapa={etapa} dominio={mercado.projeto?.dominio ?? ""} />}
      {etapa === 0 && (
        <EtapaDoSite
          empresa={empresa}
          inicial={mercado.projeto?.dominio ?? params.get("site") ?? ""}
          seguir={(promessa) => {
            setGerado(null)
            void promessa.then(setGerado)
            setEtapa(1)
            void recarregar()
          }}
        />
      )}
      {etapa === 1 && mercado.projeto && <EtapaDoResumo empresa={empresa} dominio={mercado.projeto.dominio} gerado={gerado} voltar={() => setEtapa(0)} seguir={() => ir(2)} />}
      {etapa === 2 && <EtapaDosConcorrentes empresa={empresa} mercado={mercado} voltar={() => setEtapa(1)} seguir={() => ir(3)} />}
      {etapa === 3 && <EtapaDosPrompts voltar={() => setEtapa(2)} seguir={() => ir(4)} />}
      {etapa === 4 && <EtapaDasPalavras empresa={empresa} voltar={() => setEtapa(3)} seguir={() => ir(5)} />}
    </div>
  )
}

function Progresso({ etapa, dominio }: { etapa: number; dominio: string }) {
  return (
    <ol className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm" aria-label={`Projeto de ${dominio}`}>
      {ETAPAS.map((e, i) => (
        <li key={e} aria-current={etapa === i + 1 ? "step" : undefined} className={cn("flex items-center gap-2", etapa === i + 1 ? "font-medium text-foreground" : "text-muted-foreground")}>
          <span className={cn("flex size-6 items-center justify-center rounded-full text-xs tabular-nums", etapa > i + 1 ? "bg-foreground text-background" : etapa === i + 1 ? "bg-primary text-primary-foreground" : "bg-muted")}>{i + 1}</span>
          {e}
        </li>
      ))}
    </ol>
  )
}

/** Rodapé fixo das etapas: voltar, pular, "Etapa N de 4" e continuar. */
function Rodape({ etapa, voltar, pular, continuar, rotulo = "Continuar", ocupado, desabilitado, aviso }: { etapa: number; voltar?: () => void; pular?: () => void; continuar: () => void; rotulo?: string; ocupado?: boolean; desabilitado?: boolean; aviso?: ReactNode }) {
  return (
    <div className="sticky bottom-0 z-10 -mx-1 flex flex-col gap-2 border-t border-border bg-canvas/95 px-1 py-3 backdrop-blur-none">
      {aviso && <div className="text-sm">{aviso}</div>}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          {voltar && (
            <Button variant="outline" size="sm" onClick={voltar}>
              Voltar
            </Button>
          )}
          {pular && (
            <Button variant="ghost" size="sm" onClick={pular}>
              Pular
            </Button>
          )}
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-muted-foreground">Etapa {etapa} de 4</span>
          <Button size="sm" onClick={continuar} disabled={ocupado || desabilitado} aria-busy={ocupado}>
            {ocupado ? "Salvando…" : rotulo}
          </Button>
        </div>
      </div>
    </div>
  )
}

// ─── 0 · O site ─────────────────────────────────────────────────────────────────────────────────────────────

function EtapaDoSite({ empresa, inicial, seguir }: { empresa: EmpresaReal; inicial: string; seguir: (gerar: Promise<{ dossie: Dossie } | { erro: string }>) => void }) {
  const [site, setSite] = useState(inicial)
  const [falha, setFalha] = useState<string | null>(null)
  const [ocupado, setOcupado] = useState(false)
  const enviar = async (e: FormEvent) => {
    e.preventDefault()
    const dominio = dominioDe(site)
    if (!dominio) return setFalha("Use o endereço do site, como exemplo.com.br.")
    setOcupado(true)
    setFalha(null)
    const r = await salvarProjeto(empresa.id, { dominio, etapa: 1 })
    setOcupado(false)
    if (!r.ok) return setFalha(textoDaFalha(r.erro))
    // A IA lê o site enquanto a etapa 1 abre (não salva: a pessoa revisa antes).
    const gerar = chamarApi<{ dossie: Dossie }>(`/api/empresas/${empresa.id}/dossie/gerar`, { method: "POST", corpo: { site: `https://${dominio}` } }).then((x) => (x.ok ? { dossie: x.dados.dossie } : { erro: x.erro }))
    seguir(gerar)
  }
  return (
    <Card>
      <CardContent className="flex flex-col gap-6 py-4">
        <div className="flex flex-col gap-2">
          <h1 className="font-display text-2xl font-semibold">Comece pelo site da empresa</h1>
          <p className="max-w-prose text-sm text-muted-foreground">
            A IA lê o site e monta o resumo do negócio; depois sugerimos os concorrentes, levamos aos prompts do Monitor de GEO e às palavras-chave que vale acompanhar no Google.
          </p>
        </div>
        <form onSubmit={enviar} className="flex flex-col gap-2">
          <Label htmlFor="site-do-projeto">Endereço do site</Label>
          <div className="flex flex-wrap gap-2">
            <Input id="site-do-projeto" value={site} onChange={(e) => setSite(e.target.value)} placeholder="suaempresa.com.br" className="min-w-60 flex-1" aria-invalid={!!falha} autoFocus />
            <Button type="submit" disabled={ocupado || !site.trim()}>
              {ocupado ? "Começando…" : "Começar a análise"}
            </Button>
          </div>
          {falha && (
            <p role="alert" className="text-xs text-destructive">
              {falha}
            </p>
          )}
        </form>
        <ol className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-3">
          {[
            ["O seu site", "O resumo do negócio e os números no Google"],
            ["Os concorrentes", "Sugeridos pelo seu site, com os anúncios e o SEO deles"],
            ["As palavras-chave", "A posição do seu site para cada uma, toda semana"],
          ].map(([t, d], i) => (
            <li key={t} className="flex gap-3">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-muted text-xs tabular-nums">{i + 1}</span>
              <span className="flex flex-col">
                <span className="font-medium">{t}</span>
                <span className="text-muted-foreground">{d}</span>
              </span>
            </li>
          ))}
        </ol>
      </CardContent>
    </Card>
  )
}

// ─── 1 · Resumo do negócio ──────────────────────────────────────────────────────────────────────────────────

function EtapaDoResumo({ empresa, dominio, gerado, voltar, seguir }: { empresa: EmpresaReal; dominio: string; gerado: { dossie: Dossie } | { erro: string } | null; voltar: () => void; seguir: () => Promise<void> }) {
  const salvo = useApi<DossieSalvo>(`/api/empresas/${empresa.id}/dossie`)
  // Sem o contrato do dossiê neste deploy (rota inexistente), a etapa segue sem resumo.
  if (salvo.erro === "nao_encontrado" && !salvo.dados) {
    return (
      <div className="flex flex-col gap-6">
        <Titulo titulo="Resumo do seu negócio" texto="O resumo do negócio vem do Contexto da empresa." />
        <Lacuna titulo="O resumo do negócio ainda não está disponível" acao={<Link to="/settings" className={LINK}>Abrir Configurações</Link>}>
          Preencha o contexto da empresa em Configurações; ele vira o resumo usado aqui e pelos agentes.
        </Lacuna>
        <Rodape etapa={1} voltar={voltar} continuar={() => void seguir()} />
      </div>
    )
  }
  if (salvo.erro && !salvo.dados) return <EstadoDaConsulta erro={salvo.erro} tentar={salvo.recarregar} />
  if (!salvo.dados) return <Skeleton className="h-96 w-full rounded-xl" />
  // Vale o que a IA acabou de ler do site; sem ele, o que já está salvo.
  const daIa = gerado && "dossie" in gerado ? gerado.dossie : null
  const temSalvo = Boolean(salvo.dados.sobre || salvo.dados.produtos || salvo.dados.topicos.length)
  if (!daIa && !temSalvo && gerado === null) {
    return (
      <div className="flex flex-col gap-6">
        <Titulo titulo="Gerando o resumo do negócio" texto={`Lendo ${dominio}: o que a empresa faz, os produtos, os tópicos e os clientes.`} />
        <Skeleton className="h-96 w-full rounded-xl" />
      </div>
    )
  }
  return <FormularioDoResumo key={daIa ? "ia" : "salvo"} empresa={empresa} dominio={dominio} inicial={{ ...salvo.dados, ...(daIa ?? {}) }} administrador={salvo.dados.administrador} falhaDaIa={gerado && "erro" in gerado ? gerado.erro : null} voltar={voltar} seguir={seguir} />
}

function Titulo({ titulo, texto }: { titulo: string; texto: string }) {
  return (
    <div className="flex flex-col gap-1">
      <h1 className="font-display text-2xl font-semibold">{titulo}</h1>
      <p className="max-w-prose text-sm text-muted-foreground">{texto}</p>
    </div>
  )
}

function FormularioDoResumo({
  empresa,
  dominio,
  inicial,
  administrador,
  falhaDaIa,
  voltar,
  seguir,
}: {
  empresa: EmpresaReal
  dominio: string
  inicial: Dossie
  administrador: boolean
  falhaDaIa: string | null
  voltar: () => void
  seguir: () => Promise<void>
}) {
  const [d, setD] = useState<Dossie>({ ...inicial, marca: inicial.marca ?? empresa.nome, dominio: inicial.dominio ?? dominio })
  const [topico, setTopico] = useState("")
  const [ocupado, setOcupado] = useState(false)
  const [falha, setFalha] = useState<string | null>(null)
  const muda = <K extends keyof Dossie>(k: K, v: Dossie[K]) => setD((x) => ({ ...x, [k]: v }))
  const criar = async () => {
    setFalha(null)
    if (administrador) {
      setOcupado(true)
      const r = await chamarApi(`/api/empresas/${empresa.id}/dossie`, { method: "PUT", corpo: { ...d, origem: "site" } })
      setOcupado(false)
      if (!r.ok) return setFalha(textoDaFalha(r.erro))
    }
    setOcupado(true)
    await seguir()
    setOcupado(false)
  }
  return (
    <div className="flex flex-col gap-6">
      <Titulo titulo="Resumo do seu negócio" texto="Revise o que a IA encontrou no site. O resumo vira o contexto da empresa para os agentes, o Perguntar à IA e as sugestões das próximas etapas." />
      {falhaDaIa && (
        <p role="status" className="text-sm text-muted-foreground">
          {falhaDaIa === "ia_sem_configuracao" ? (
            <>
              A IA do espaço não está ligada, então o resumo não foi lido do site. <Link to="/integrations?categoria=ia" className={LINK}>Conectar a IA</Link> ou preencha à mão.
            </>
          ) : falhaDaIa === "site_inacessivel" ? (
            "Não foi possível abrir o site. Preencha à mão ou tente mais tarde."
          ) : (
            "A IA não conseguiu ler o site agora. Preencha à mão ou tente mais tarde."
          )}
        </p>
      )}
      {!administrador && <p className="text-sm text-muted-foreground">Só o Administrador da empresa salva o resumo. Você pode seguir para as próximas etapas.</p>}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card size="sm">
          <CardContent className="flex flex-col gap-4">
            <CampoDeTexto id="marca" rotulo="Marca" valor={d.marca} onChange={(v) => muda("marca", v)} desabilitado={!administrador} />
            <div className="flex flex-col gap-1.5">
              <span className="text-sm font-medium">Domínio do site</span>
              <span className="text-sm text-muted-foreground">{dominio}</span>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="tipo-de-negocio">Tipo de negócio</Label>
              <Select value={d.tipoDeNegocio ?? ""} onValueChange={(v) => muda("tipoDeNegocio", (v as TipoDeNegocio) || null)} disabled={!administrador}>
                <SelectTrigger id="tipo-de-negocio" className="w-full">
                  <SelectValue>{TIPOS.find((t) => t.id === d.tipoDeNegocio)?.rotulo ?? "Escolha"}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {TIPOS.map((t) => (
                    <SelectItem key={t.id} value={t.id}>
                      {t.rotulo}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <CampoDeTexto id="segmento" rotulo="Segmento" valor={d.segmento} onChange={(v) => muda("segmento", v)} desabilitado={!administrador} />
            <CampoDeTexto id="local" rotulo="Idioma e local" valor={[d.idioma === "pt-BR" ? "Português" : d.idioma, d.local].filter(Boolean).join(" · ") || "Português · Brasil"} onChange={() => undefined} desabilitado />
            <CampoDeTexto id="sobre" rotulo="Sobre o negócio" valor={d.sobre} onChange={(v) => muda("sobre", v)} longo desabilitado={!administrador} />
            <CampoDeTexto id="produtos" rotulo="Principais produtos ou recursos" valor={d.produtos} onChange={(v) => muda("produtos", v)} longo desabilitado={!administrador} />
          </CardContent>
        </Card>
        <Card size="sm">
          <CardContent className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-sm font-medium">Tópicos</span>
                <span className="text-xs text-muted-foreground tabular-nums">{d.topicos.length}/15</span>
              </div>
              {d.topicos.length > 0 && (
                <ul className="flex flex-wrap gap-1.5">
                  {d.topicos.map((t) => (
                    <li key={t} className="flex items-center gap-1 rounded-sm bg-muted py-0.5 pr-1 pl-2 text-xs">
                      {t}
                      {administrador && (
                        <button type="button" aria-label={`Tirar ${t}`} className="rounded-sm p-0.5 hover:bg-background" onClick={() => muda("topicos", d.topicos.filter((x) => x !== t))}>
                          <X className="size-3" aria-hidden />
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              )}
              {administrador && d.topicos.length < 15 && (
                <form
                  className="flex gap-2"
                  onSubmit={(e) => {
                    e.preventDefault()
                    const t = topico.trim()
                    if (t && !d.topicos.includes(t)) muda("topicos", [...d.topicos, t.slice(0, 80)])
                    setTopico("")
                  }}
                >
                  <Input value={topico} onChange={(e) => setTopico(e.target.value)} placeholder="Adicionar tópico" aria-label="Adicionar tópico" className="h-8" />
                  <Button type="submit" variant="outline" size="sm">
                    Adicionar
                  </Button>
                </form>
              )}
            </div>
            <CampoDeTexto id="vantagem" rotulo="Vantagem competitiva" valor={d.vantagem} onChange={(v) => muda("vantagem", v)} longo desabilitado={!administrador} />
            <CampoDeTexto id="clientes" rotulo="Clientes-alvo" valor={d.clientesAlvo} onChange={(v) => muda("clientesAlvo", v)} longo desabilitado={!administrador} />
          </CardContent>
        </Card>
      </div>
      <Rodape
        etapa={1}
        voltar={voltar}
        continuar={() => void criar()}
        rotulo={administrador ? "Salvar e continuar" : "Continuar"}
        ocupado={ocupado}
        aviso={
          falha ? (
            <span role="alert" className="text-destructive">
              {falha}
            </span>
          ) : (
            <span className="text-muted-foreground">Dá para mudar depois em Configurações › Contexto da empresa.</span>
          )
        }
      />
    </div>
  )
}

function CampoDeTexto({ id, rotulo, valor, onChange, longo, desabilitado }: { id: string; rotulo: string; valor: string | null; onChange: (v: string | null) => void; longo?: boolean; desabilitado?: boolean }) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{rotulo}</Label>
      {longo ? (
        <Textarea id={id} value={valor ?? ""} onChange={(e) => onChange(e.target.value || null)} rows={4} disabled={desabilitado} />
      ) : (
        <Input id={id} value={valor ?? ""} onChange={(e) => onChange(e.target.value || null)} disabled={desabilitado} />
      )}
    </div>
  )
}

// ─── 2 · Concorrentes ───────────────────────────────────────────────────────────────────────────────────────

type Escolha = { dominio: string; nome: string | null; origem: "sugerido" | "manual" | "csv" }

function EtapaDosConcorrentes({ empresa, mercado, voltar, seguir }: { empresa: EmpresaReal; mercado: MercadoDaEmpresa; voltar: () => void; seguir: () => Promise<void> }) {
  const sugestoes = useSugestoesDeConcorrentes(empresa.id, mercado.configurado.seo)
  const ja = new Set(mercado.concorrentes.map((c) => c.dominio))
  const [extras, setExtras] = useState<Escolha[]>([])
  const [marcados, setMarcados] = useState<Set<string>>(new Set())
  const [url, setUrl] = useState("")
  const [falha, setFalha] = useState<string | null>(null)
  const [ocupado, setOcupado] = useState(false)
  const arquivo = useRef<HTMLInputElement>(null)
  const vagas = MAX_CONCORRENTES - ja.size
  const escolhidos = marcados.size
  const passou = escolhidos > vagas

  const linhas: (Escolha & { palavrasEmComum?: number; trafego?: number })[] = [
    ...extras,
    ...(sugestoes.dados?.sugestoes ?? []).filter((s) => !ja.has(s.dominio) && !extras.some((e) => e.dominio === s.dominio)).map((s) => ({ dominio: s.dominio, nome: null, origem: "sugerido" as const, palavrasEmComum: s.palavrasEmComum, trafego: s.trafego })),
  ]
  const alternar = (d: string, v: boolean) =>
    setMarcados((m) => {
      const n = new Set(m)
      if (v) n.add(d)
      else n.delete(d)
      return n
    })
  const adicionar = (e: FormEvent) => {
    e.preventDefault()
    const d = dominioDe(url)
    if (!d) return setFalha("Endereço inválido. Use o domínio, como concorrente.com.br.")
    setFalha(null)
    setUrl("")
    if (ja.has(d)) return
    setExtras((x) => (x.some((y) => y.dominio === d) ? x : [{ dominio: d, nome: null, origem: "manual" }, ...x]))
    alternar(d, true)
  }
  const importar = async (f: File | undefined) => {
    if (!f) return
    const lidos = lerCsvDeDominios(await f.text()).filter((l) => !ja.has(l.dominio))
    if (!lidos.length) return setFalha("Nenhum domínio no arquivo. Uma coluna com os endereços basta.")
    setFalha(null)
    setExtras((x) => [...lidos.map((l) => ({ dominio: l.dominio, nome: l.nome, origem: "csv" as const })).filter((l) => !x.some((y) => y.dominio === l.dominio)), ...x])
    setMarcados((m) => new Set([...m, ...lidos.map((l) => l.dominio)]))
  }
  const continuar = async () => {
    const lista = linhas.filter((l) => marcados.has(l.dominio))
    if (lista.length) {
      setOcupado(true)
      for (const origem of ["sugerido", "manual", "csv"] as const) {
        const deste = lista.filter((l) => l.origem === origem)
        if (!deste.length) continue
        const r = await adicionarConcorrentes(
          empresa.id,
          deste.map((l) => l.dominio),
          origem,
          deste.map((l) => l.nome),
        )
        if (!r.ok) {
          setOcupado(false)
          return setFalha(textoDaFalha(r.erro))
        }
      }
    }
    await seguir()
    setOcupado(false)
  }

  return (
    <div className="flex flex-col gap-6">
      <Titulo titulo="Concorrentes" texto="Os sites que disputam o mesmo público no Google, pelas palavras em comum com o seu. Marque os que importam, digite outros ou importe um CSV." />
      {ja.size > 0 && <p className="text-sm text-muted-foreground">Já acompanhados: {mercado.concorrentes.map((c) => c.nome).join(", ")}.</p>}
      <Card size="sm">
        <CardContent className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className={cn("text-sm tabular-nums", passou ? "font-medium text-destructive" : "text-muted-foreground")}>
              {escolhidos}/{vagas} concorrentes selecionados
            </span>
            <Button variant="outline" size="sm" onClick={() => arquivo.current?.click()}>
              Importar CSV
            </Button>
            <input ref={arquivo} type="file" accept=".csv,text/csv,text/plain" className="sr-only" tabIndex={-1} aria-hidden onChange={(e) => void importar(e.target.files?.[0])} />
          </div>
          <form onSubmit={adicionar} className="flex gap-2">
            <Input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="Digite o endereço de um concorrente e aperte Enter" aria-label="Endereço de um concorrente" />
            <Button type="submit" variant="outline" size="sm" className="h-9">
              Adicionar
            </Button>
          </form>
          {falha && (
            <p role="alert" className="text-xs text-destructive">
              {falha}
            </p>
          )}
          {!mercado.configurado.seo ? (
            <EstadoDaConsulta erro="mercado_sem_configuracao" />
          ) : sugestoes.erro && !sugestoes.dados ? (
            <EstadoDaConsulta erro={sugestoes.erro} tentar={sugestoes.recarregar} />
          ) : !sugestoes.dados ? (
            <div className="flex flex-col gap-2">
              <p className="text-sm text-muted-foreground">Encontrando os concorrentes certos para o seu negócio…</p>
              <Skeleton className="h-48 w-full" />
            </div>
          ) : null}
          {linhas.length > 0 && (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-10">
                    <span className="sr-only">Selecionar</span>
                  </TableHead>
                  <TableHead>Concorrente</TableHead>
                  <TableHead className="text-right">Palavras em comum</TableHead>
                  <TableHead className="text-right">Tráfego orgânico</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {linhas.map((l) => (
                  <TableRow key={l.dominio}>
                    <TableCell>
                      <Checkbox checked={marcados.has(l.dominio)} onCheckedChange={(v) => alternar(l.dominio, v === true)} aria-label={`Selecionar ${l.dominio}`} />
                    </TableCell>
                    <TableCell>
                      <span className="flex flex-col">
                        <a href={`https://${l.dominio}`} target="_blank" rel="noreferrer" className="font-medium hover:underline">
                          {l.dominio}
                        </a>
                        {l.origem !== "sugerido" && <span className="text-xs text-muted-foreground">{l.origem === "csv" ? "do CSV" : "digitado"}</span>}
                      </span>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{l.palavrasEmComum === undefined ? "—" : numero(l.palavrasEmComum)}</TableCell>
                    <TableCell className="text-right tabular-nums">{l.trafego === undefined ? "—" : compacto(l.trafego)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
      <Rodape
        etapa={2}
        voltar={voltar}
        pular={() => void seguir()}
        continuar={() => void continuar()}
        ocupado={ocupado}
        desabilitado={passou}
        aviso={passou ? <span className="text-destructive">Cabem {MAX_CONCORRENTES} concorrentes por empresa. Desmarque {escolhidos - vagas}.</span> : undefined}
      />
    </div>
  )
}

// ─── 3 · Prompts de IA ──────────────────────────────────────────────────────────────────────────────────────

function EtapaDosPrompts({ voltar, seguir }: { voltar: () => void; seguir: () => Promise<void> }) {
  return (
    <div className="flex flex-col gap-6">
      <Titulo titulo="Prompts de IA para rastrear" texto="As perguntas que as pessoas fazem ao ChatGPT, ao Gemini e ao Google com IA sobre o seu mercado. O Monitor de GEO sugere os temas e as perguntas pelo resumo do negócio e mostra quando a sua marca aparece." />
      <Card size="sm">
        <CardContent className="flex flex-col items-start gap-3">
          <p className="max-w-prose text-sm text-muted-foreground">Escolha os temas e as perguntas no Monitor de GEO. O projeto fica salvo nesta etapa: ao voltar a Concorrentes, você continua daqui.</p>
          <Link to="/geo" className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>
            Escolher os prompts no Monitor de GEO
          </Link>
        </CardContent>
      </Card>
      <Rodape etapa={3} voltar={voltar} pular={() => void seguir()} continuar={() => void seguir()} />
    </div>
  )
}

// ─── 4 · Palavras-chave ─────────────────────────────────────────────────────────────────────────────────────

function EtapaDasPalavras({ empresa, voltar, seguir }: { empresa: EmpresaReal; voltar: () => void; seguir: () => Promise<void> }) {
  const sugeridas = usePalavrasSugeridas(empresa.id, true)
  const [manuais, setManuais] = useState<string[]>([])
  const [desmarcadas, setDesmarcadas] = useState<Set<string>>(new Set())
  const [nova, setNova] = useState("")
  const [falha, setFalha] = useState<string | null>(null)
  const [ocupado, setOcupado] = useState(false)
  const arquivo = useRef<HTMLInputElement>(null)
  const sugestoes = sugeridas.dados?.sugestoes ?? []
  // Por padrão vão as 25 de maior volume (como o Ubersuggest), mais as digitadas.
  const padrao = new Set(sugestoes.slice(0, 25).map((s) => s.palavra))
  const linhas = [...manuais.map((p) => ({ palavra: p, volume: null as number | null, posicao: null as number | null, origem: "digitada" })), ...sugestoes.filter((s) => !manuais.includes(s.palavra))]
  const marcada = (p: string) => !desmarcadas.has(p) && (manuais.includes(p) || padrao.has(p) || desmarcadas.has(`+${p}`))
  const alternar = (p: string, v: boolean) =>
    setDesmarcadas((d) => {
      const n = new Set(d)
      n.delete(p)
      n.delete(`+${p}`)
      if (!v) n.add(p)
      else if (!padrao.has(p) && !manuais.includes(p)) n.add(`+${p}`)
      return n
    })
  const escolhidas = linhas.filter((l) => marcada(l.palavra)).map((l) => l.palavra)
  const passou = escolhidas.length > MAX_PALAVRAS
  const adicionar = (e: FormEvent) => {
    e.preventDefault()
    const p = nova.trim().toLowerCase().replace(/\s+/g, " ")
    setNova("")
    if (p && p.length <= 120 && !manuais.includes(p)) setManuais((m) => [p, ...m])
  }
  const importar = async (f: File | undefined) => {
    if (!f) return
    const lidas = (await f.text())
      .split(/\r?\n/)
      .map((l) => l.split(/[;,\t]/)[0].trim().replace(/^"|"$/g, "").toLowerCase())
      .filter((l) => l && l.length <= 120 && !/^(palavra|keyword)/i.test(l))
    setManuais((m) => [...new Set([...lidas, ...m])])
  }
  const continuar = async () => {
    setFalha(null)
    setOcupado(true)
    if (escolhidas.length) {
      const r = await salvarPalavras(empresa.id, escolhidas)
      if (!r.ok) {
        setOcupado(false)
        return setFalha(textoDaFalha(r.erro))
      }
    }
    await seguir()
    setOcupado(false)
  }
  return (
    <div className="flex flex-col gap-6">
      <Titulo titulo="Palavras-chave para acompanhar" texto="Revise as palavras em que o seu site aparece e as que trazem visita aos concorrentes. Acompanhamos a posição do seu site para cada uma, toda semana." />
      <Card size="sm">
        <CardContent className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className={cn("text-sm tabular-nums", passou ? "font-medium text-destructive" : "text-muted-foreground")}>
              {escolhidas.length}/{MAX_PALAVRAS} palavras-chave selecionadas
            </span>
            <Button variant="outline" size="sm" onClick={() => arquivo.current?.click()}>
              Importar CSV
            </Button>
            <input ref={arquivo} type="file" accept=".csv,text/csv,text/plain" className="sr-only" tabIndex={-1} aria-hidden onChange={(e) => void importar(e.target.files?.[0])} />
          </div>
          <form onSubmit={adicionar} className="flex gap-2">
            <Input value={nova} onChange={(e) => setNova(e.target.value)} placeholder="Digite uma palavra-chave e aperte Enter" aria-label="Palavra-chave" />
            <Button type="submit" variant="outline" size="sm" className="h-9">
              Adicionar
            </Button>
          </form>
          {sugeridas.erro && !sugeridas.dados ? (
            <EstadoDaConsulta erro={sugeridas.erro} tentar={sugeridas.recarregar} />
          ) : !sugeridas.dados ? (
            <Skeleton className="h-48 w-full" />
          ) : null}
          {linhas.length > 0 && (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-10">
                    <span className="sr-only">Selecionar</span>
                  </TableHead>
                  <TableHead>Palavra-chave</TableHead>
                  <TableHead className="text-right">Volume</TableHead>
                  <TableHead className="text-right">Sua posição</TableHead>
                  <TableHead>De onde veio</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {linhas.map((l) => (
                  <TableRow key={l.palavra}>
                    <TableCell>
                      <Checkbox checked={marcada(l.palavra)} onCheckedChange={(v) => alternar(l.palavra, v === true)} aria-label={`Selecionar ${l.palavra}`} />
                    </TableCell>
                    <TableCell className="font-medium">{l.palavra}</TableCell>
                    <TableCell className="text-right tabular-nums">{numero(l.volume)}</TableCell>
                    <TableCell className="text-right tabular-nums">{l.posicao ?? "—"}</TableCell>
                    <TableCell className="text-muted-foreground">{l.origem}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
          {sugeridas.dados && linhas.length === 0 && <p className="text-sm text-muted-foreground">Ainda não achamos palavras para o site. Digite as que importam.</p>}
        </CardContent>
      </Card>
      <Rodape
        etapa={4}
        voltar={voltar}
        continuar={() => void continuar()}
        rotulo="Concluir"
        ocupado={ocupado}
        desabilitado={passou}
        aviso={
          falha ? (
            <span role="alert" className="text-destructive">
              {falha}
            </span>
          ) : passou ? (
            <span className="text-destructive">Cabem {MAX_PALAVRAS} palavras por empresa.</span>
          ) : undefined
        }
      />
    </div>
  )
}
