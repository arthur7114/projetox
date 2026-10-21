import { Check } from "lucide-react"
import { lazy, Suspense, useEffect, useState, type FormEvent } from "react"

import { useConta } from "@/app/use-conta"
import { SinalDeTrabalho } from "@/components/movimento/sinal-de-trabalho"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Textarea } from "@/components/ui/textarea"
import { diaDoInstante } from "@/features/integrations/conexoes-dados"
import { DL } from "@/features/settings/layout"
import { ERRO_DO_DOSSIE, gerarDossie, salvarDossie, TIPOS_DE_NEGOCIO, useDossie, type Dossie, type DossieSalvo, type TipoDeNegocio } from "@/lib/conta/dossie"
import { salvarContexto, useContextoDaEmpresa, type ContextoDaEmpresa, type EdicaoDaEmpresa } from "@/lib/conta/empresa"
import type { EmpresaReal } from "@/lib/conta/empresa-aberta"
import { VOCABULARIOS, type Vocabulario } from "@/lib/conta/tipos"
import { cn } from "@/lib/utils"
import { TIPO } from "@/styles/tipo"

// 12 Configurações › Contexto da empresa (PD-129): o dossiê da empresa, que o Perguntar à IA, todos os agentes, o Mercado e
// o Monitor de GEO leem. A IA preenche a partir do site ou conversando (uma pergunta por vez); a pessoa revisa no
// formulário e salva. Nome e resultado da mídia seguem aqui (PD-097). Sem "Canais" (reunião de 19/10). O Administrador
// edita; o Membro lê.

const ConversaDoDossie = lazy(() => import("@/features/settings/conversa-do-dossie"))

type Escolha = Vocabulario | "automatico"
type CampoDeTexto = "marca" | "site" | "segmento" | "local" | "sobre" | "produtos" | "vantagem" | "clientesAlvo" | "objetivos"
type Rascunho = { nome: string; vocabulario: Escolha; tipoDeNegocio: TipoDeNegocio | ""; topicos: string } & Record<CampoDeTexto, string>
type Origem = "site" | "conversa" | "manual"

/** Os campos de texto do dossiê, na ordem da tela, com o limite da API (server/ia/dossie.ts). */
const CAMPOS: { id: CampoDeTexto; rotulo: string; max: number; longo: boolean; exemplo: string }[] = [
  { id: "marca", rotulo: "Marca", max: 80, longo: false, exemplo: "Como a empresa se apresenta" },
  { id: "site", rotulo: "Site", max: 200, longo: false, exemplo: "Ex.: suaempresa.com.br" },
  { id: "segmento", rotulo: "Segmento", max: 120, longo: false, exemplo: "Ex.: Moda praia" },
  { id: "local", rotulo: "Onde vende", max: 120, longo: false, exemplo: "Ex.: Brasil, ou Fortaleza, CE" },
  { id: "sobre", rotulo: "Sobre o negócio", max: 2000, longo: true, exemplo: "O que a empresa faz e para quem." },
  { id: "produtos", rotulo: "Principais produtos ou recursos", max: 2000, longo: true, exemplo: "Os produtos, serviços ou planos que mais vendem." },
  { id: "vantagem", rotulo: "Vantagem competitiva", max: 1000, longo: true, exemplo: "Por que o cliente escolhe a empresa e não o concorrente." },
  { id: "clientesAlvo", rotulo: "Clientes-alvo", max: 1000, longo: true, exemplo: "Quem compra: perfil, porte, momento." },
  { id: "objetivos", rotulo: "Objetivos", max: 1000, longo: true, exemplo: "Ex.: dobrar os leads qualificados até março." },
]

const ERRO: Record<string, string> = {
  ...ERRO_DO_DOSSIE,
  nome_obrigatorio: "Digite o nome da empresa.",
}

const QUEM_LE = "O Perguntar à IA, os Agentes, o Mercado e o Monitor de GEO leem este dossiê."
const ORIGEM: Record<Origem, string> = { site: "pelo site", conversa: "pela conversa", manual: "à mão" }

const escolhaDe = (c: ContextoDaEmpresa): Escolha => (c.vocabularioAutomatico ? "automatico" : c.vocabulario)
const tituloDe = (v: Vocabulario) => VOCABULARIOS.find((x) => x.id === v)?.titulo ?? v
const nomeDoTipo = (t: string | null) => TIPOS_DE_NEGOCIO.find((x) => x.id === t)?.nome ?? null

/** O resultado da mídia por escrito (PD-097): no automático, o que a conta otimiza agora. */
function notaDoResultado(escolha: Escolha, atual: Vocabulario): string {
  if (escolha === "automatico") return `Segue o que as campanhas otimizam na Meta Ads, pelo investimento dos últimos 30 dias. Agora: ${tituloDe(atual)}.`
  return VOCABULARIOS.find((v) => v.id === escolha)?.nota ?? ""
}

const topicosEmTexto = (t: string[]) => t.join(", ")
const topicosDoTexto = (t: string) => [...new Set(t.split(/[,;\n]/).map((x) => x.trim().toLowerCase()).filter(Boolean))].slice(0, 15)

function rascunhoDe(c: ContextoDaEmpresa, d: Partial<Dossie> | null): Rascunho {
  return {
    nome: c.nome,
    vocabulario: escolhaDe(c),
    tipoDeNegocio: d?.tipoDeNegocio ?? "",
    topicos: topicosEmTexto(d?.topicos ?? []),
    ...(Object.fromEntries(CAMPOS.map((f) => [f.id, (d?.[f.id] as string | null | undefined) ?? ""])) as Record<CampoDeTexto, string>),
  }
}

/** O dossiê que veio da IA por cima do rascunho: campo que a IA deixou vazio não apaga o que a pessoa escreveu. */
function comDaIa(r: Rascunho, d: Partial<Dossie>): Rascunho {
  const n = { ...r }
  for (const f of CAMPOS) {
    const v = d[f.id]
    if (typeof v === "string" && v.trim()) n[f.id] = v
  }
  if (d.tipoDeNegocio) n.tipoDeNegocio = d.tipoDeNegocio
  if (d.topicos?.length) n.topicos = topicosEmTexto(d.topicos)
  return n
}

/** O dossiê do rascunho, no formato da API. */
function dossieDe(r: Rascunho): Partial<Dossie> {
  return {
    ...(Object.fromEntries(CAMPOS.map((f) => [f.id, r[f.id].trim() || null])) as Partial<Dossie>),
    tipoDeNegocio: r.tipoDeNegocio || null,
    topicos: topicosDoTexto(r.topicos),
  }
}

/** Só o que mudou no dossiê: campo ausente mantém o valor no banco e texto vazio apaga. */
function mudancasDoDossie(d: DossieSalvo | null, r: Rascunho): Partial<Dossie> {
  const novo = dossieDe(r)
  const e: Partial<Dossie> = {}
  for (const f of CAMPOS) if ((novo[f.id] ?? null) !== (d?.[f.id] ?? null)) (e as Record<string, unknown>)[f.id] = novo[f.id] ?? null
  if ((novo.tipoDeNegocio ?? null) !== (d?.tipoDeNegocio ?? null)) e.tipoDeNegocio = novo.tipoDeNegocio ?? null
  if (topicosEmTexto(novo.topicos ?? []) !== topicosEmTexto(d?.topicos ?? [])) e.topicos = novo.topicos
  return e
}

/** Os campos do rascunho que mudaram (para o realce do que a IA preencheu). */
function camposMudados(antes: Rascunho, depois: Rascunho): string[] {
  return (Object.keys(depois) as (keyof Rascunho)[]).filter((k) => antes[k] !== depois[k])
}

/** Quantos campos do dossiê têm resposta, e de quantos (os de texto, o tipo de negócio e os tópicos). */
function preenchimento(r: Rascunho): { feitos: number; total: number } {
  const feitos = CAMPOS.filter((f) => r[f.id].trim()).length + (r.tipoDeNegocio ? 1 : 0) + (r.topicos.trim() ? 1 : 0)
  return { feitos, total: CAMPOS.length + 2 }
}

function edicaoDaEmpresa(c: ContextoDaEmpresa, r: Rascunho): EdicaoDaEmpresa {
  const e: EdicaoDaEmpresa = {}
  if (r.nome.trim() !== c.nome) e.nome = r.nome.trim()
  if (r.vocabulario !== escolhaDe(c)) e.vocabulario = r.vocabulario
  return e
}

function Carregando({ erro, recarregar }: { erro: boolean; recarregar: () => void }) {
  return (
    <Card>
      <CardContent className="flex flex-col gap-3" aria-busy={!erro}>
        {erro ? (
          <div className="flex flex-col items-start gap-2 text-sm">
            <p className="text-muted-foreground">Não foi possível carregar o contexto da empresa.</p>
            <Button variant="outline" size="xs" onClick={recarregar}>
              Tentar de novo
            </Button>
          </div>
        ) : (
          <>
            <Skeleton className="h-4 w-64" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-24 w-full" />
          </>
        )}
      </CardContent>
    </Card>
  )
}

export function ContextoDaEmpresa({ empresa, avisar }: { empresa: EmpresaReal; avisar: (texto: string) => void }) {
  const contexto = useContextoDaEmpresa(empresa.id)
  const dossie = useDossie(empresa.id)
  // O dossiê pode faltar sozinho (a migration ainda não chegou ao banco): a tela segue com o resto e diz o que falta.
  const dossieFalhou = !!dossie.erro && !dossie.dados
  if (!contexto.dados || (!dossie.dados && !dossieFalhou))
    return (
      <Carregando
        erro={!!contexto.erro}
        recarregar={() => {
          void contexto.recarregar()
          void dossie.recarregar()
        }}
      />
    )
  const recarregar = async () => {
    await Promise.all([contexto.recarregar(), dossie.recarregar()])
  }
  return contexto.dados.administrador ? (
    <EditarDossie key={JSON.stringify([contexto.dados, dossie.dados])} empresa={empresa} contexto={contexto.dados} dossie={dossie.dados} avisar={avisar} aoSalvar={recarregar} />
  ) : (
    <LerDossie contexto={contexto.dados} dossie={dossie.dados} />
  )
}

function Atualizado({ dossie }: { dossie: DossieSalvo | null }) {
  if (!dossie?.atualizadoEm) return <span>Ainda não preenchido.</span>
  return (
    <span>
      Atualizado em {diaDoInstante(dossie.atualizadoEm)}
      {dossie.origem ? `, ${ORIGEM[dossie.origem]}` : ""}.
    </span>
  )
}

function LerDossie({ contexto, dossie }: { contexto: ContextoDaEmpresa; dossie: DossieSalvo | null }) {
  return (
    <Card className="shadow-e1 ring-0">
      <CardContent className="flex flex-col gap-4 text-sm">
        <p className="text-xs text-muted-foreground">
          <Atualizado dossie={dossie} /> {QUEM_LE} Só o Administrador da empresa edita.
        </p>
        <dl className={DL}>
          <dt className="text-muted-foreground">Nome</dt>
          <dd className="font-medium">{contexto.nome}</dd>
          <dt className="text-muted-foreground">Resultado da mídia</dt>
          <dd>{contexto.vocabularioAutomatico ? notaDoResultado("automatico", contexto.vocabulario) : `${tituloDe(contexto.vocabulario)}. ${notaDoResultado(contexto.vocabulario, contexto.vocabulario)}`}</dd>
          <dt className="text-muted-foreground">Tipo de negócio</dt>
          <dd className={cn(!dossie?.tipoDeNegocio && "text-muted-foreground")}>{nomeDoTipo(dossie?.tipoDeNegocio ?? null) ?? "Não preenchido"}</dd>
          {CAMPOS.map((f) => {
            const v = dossie?.[f.id] as string | null | undefined
            return (
              <div key={f.id} className="contents">
                <dt className="text-muted-foreground">{f.rotulo}</dt>
                <dd className={cn("whitespace-pre-line", !v && "text-muted-foreground")}>{v || "Não preenchido"}</dd>
              </div>
            )
          })}
          <dt className="text-muted-foreground">Tópicos</dt>
          <dd className={cn(!dossie?.topicos.length && "text-muted-foreground")}>{dossie?.topicos.length ? topicosEmTexto(dossie.topicos) : "Não preenchido"}</dd>
        </dl>
      </CardContent>
    </Card>
  )
}

function EditarDossie({
  empresa,
  contexto,
  dossie,
  avisar,
  aoSalvar,
}: {
  empresa: EmpresaReal
  contexto: ContextoDaEmpresa
  dossie: DossieSalvo | null
  avisar: (texto: string) => void
  aoSalvar: () => Promise<void>
}) {
  const conta = useConta()
  const [r, setR] = useState<Rascunho>(() => rascunhoDe(contexto, dossie))
  const [origem, setOrigem] = useState<Origem>("manual")
  const [site, setSite] = useState(dossie?.site ?? dossie?.dominio ?? "")
  const [lendo, setLendo] = useState(false)
  const [conversando, setConversando] = useState(false)
  const [nota, setNota] = useState<string | null>(null)
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  // O que a IA acabou de preencher fica em azul suave por um instante, para a pessoa ver onde revisar.
  const [realce, setRealce] = useState<string[]>([])
  useEffect(() => {
    if (!realce.length) return
    const t = window.setTimeout(() => setRealce([]), 2400)
    return () => window.clearTimeout(t)
  }, [realce])
  // Sobre o rascunho mais novo (a pessoa pode ter escrito enquanto a IA lia); o realce é o mesmo nas duas chamadas do modo estrito.
  const daIa = (d: Partial<Dossie>, antes?: (x: Rascunho) => Rascunho) =>
    setR((x) => {
      const n = comDaIa(antes ? antes(x) : x, d)
      setRealce(camposMudados(x, n))
      return n
    })
  const realcar = (campo: string) => cn("transition-colors duration-(--dur-5)", realce.includes(campo) && "bg-primary-subtle")
  const { feitos, total } = preenchimento(r)

  const empresaMudou = edicaoDaEmpresa(contexto, r)
  const dossieMudou = mudancasDoDossie(dossie, r)
  const mudou = Object.keys(empresaMudou).length > 0 || Object.keys(dossieMudou).length > 0
  const semNome = !r.nome.trim()
  const muda = (campo: keyof Rascunho) => (e: { target: { value: string } }) => {
    setR((x) => ({ ...x, [campo]: e.target.value }))
  }

  async function preencherPeloSite(e: FormEvent) {
    e.preventDefault()
    if (!site.trim() || lendo) return
    setLendo(true)
    setErro(null)
    setNota(null)
    const res = await gerarDossie(empresa.id, site.trim())
    setLendo(false)
    if (!res.ok) {
      setErro(ERRO[res.erro] ?? "Não consegui ler o site agora. Tente de novo.")
      return
    }
    daIa(res.dados.dossie, (x) => ({ ...x, site: res.dados.dossie.site ?? x.site }))
    setOrigem("site")
    const paginas = res.dados.paginas.length
    setNota(`A IA leu ${paginas === 1 ? "a página inicial" : `${paginas} páginas`} do site e preencheu o formulário. Revise e salve.`)
  }

  async function salvar(e: FormEvent) {
    e.preventDefault()
    if (semNome) {
      setErro(ERRO.nome_obrigatorio)
      document.getElementById("ctx-nome")?.focus()
      return
    }
    if (!mudou) return
    setSalvando(true)
    setErro(null)
    if (Object.keys(dossieMudou).length > 0) {
      const res = await salvarDossie(empresa.id, { ...dossieMudou, origem })
      if (!res.ok) {
        setSalvando(false)
        setErro(ERRO[res.erro] ?? "Não foi possível salvar agora. Tente de novo.")
        return
      }
    }
    if (Object.keys(empresaMudou).length > 0) {
      const res = await salvarContexto(empresa.id, empresaMudou)
      if (!res.ok) {
        setSalvando(false)
        setErro(ERRO[res.erro] ?? "Não foi possível salvar agora. Tente de novo.")
        return
      }
      // Nome e resultado da mídia são lidos uma vez, na carga (seletor, CPA ou CPL em todas as telas): a conta é relida
      // e a página recarrega na mesma seção.
      if (conta.modo === "dentro") await conta.recarregar()
      window.location.reload()
      return
    }
    avisar("Dossiê da empresa salvo.")
    await aoSalvar()
    setSalvando(false)
  }

  return (
    <div className="flex flex-col gap-4">
      <Card className="shadow-e1 ring-0">
        <CardContent className="flex flex-col gap-4 text-sm">
          <div className="flex flex-wrap items-start justify-between gap-x-8 gap-y-3">
            <div className="flex max-w-xl flex-col gap-1">
              <h2 className={TIPO.secao}>Preencher com a IA</h2>
              <p className="text-muted-foreground">
                A IA lê o site e preenche o dossiê, ou pergunta sobre a empresa uma coisa por vez. Você revisa e salva. <Atualizado dossie={dossie} />
              </p>
            </div>
            {dossie && (
              // Quanto do dossiê tem resposta: o que a IA e os agentes têm para ler.
              <div className="flex w-44 flex-col gap-1.5">
                <span className={cn(TIPO.meta, "text-muted-foreground")}>
                  <span className="font-medium text-foreground tabular-nums">
                    {feitos} de {total}
                  </span>{" "}
                  campos com resposta
                </span>
                <span className="h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden>
                  <span className="block h-full origin-left rounded-full bg-primary transition-transform duration-(--dur-5) ease-out" style={{ transform: `scaleX(${feitos / total})` }} />
                </span>
              </div>
            )}
          </div>
          {!dossie && <p className="text-muted-foreground">O dossiê ainda não está disponível neste servidor. Nome e resultado da mídia seguem editáveis abaixo.</p>}
          {dossie && (
            <form onSubmit={(e) => void preencherPeloSite(e)} className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <Label htmlFor="dossie-site" className="sr-only">
                Site da empresa
              </Label>
              <Input id="dossie-site" value={site} onChange={(e) => setSite(e.target.value)} placeholder="suaempresa.com.br" maxLength={300} className="sm:max-w-sm" inputMode="url" autoComplete="url" />
              <div className="flex flex-wrap gap-2">
                <Button type="submit" size="sm" disabled={!site.trim() || lendo}>
                  {lendo ? "Lendo o site…" : "Preencher pelo site"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setConversando((v) => !v)
                    setNota(null)
                  }}
                  aria-expanded={conversando}
                >
                  {conversando ? "Fechar a conversa" : "Conversar com a IA"}
                </Button>
              </div>
            </form>
          )}
          {lendo && <SinalDeTrabalho fase={`Lendo ${site.trim()} e anotando no dossiê…`} />}
          {nota && (
            <p role="status" className="flex items-start gap-2 text-sm">
              <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-good" />
              {nota}
            </p>
          )}
          {conversando && (
            <Suspense fallback={<Skeleton className="h-40 w-full" />}>
              <ConversaDoDossie
                empresa={empresa.id}
                rascunho={dossieDe(r)}
                aoAtualizar={(d) => {
                  daIa(d)
                  setOrigem("conversa")
                }}
                aoFechar={() => setConversando(false)}
              />
            </Suspense>
          )}
        </CardContent>
      </Card>

      <Card className="shadow-e1 ring-0">
        <CardContent>
          <form onSubmit={(e) => void salvar(e)} noValidate className="flex flex-col gap-5 text-sm">
            <div className={cn(DL, "gap-y-4 sm:items-start")}>
              <Label htmlFor="ctx-nome" className="text-muted-foreground sm:pt-2">
                Nome
              </Label>
              <Input id="ctx-nome" value={r.nome} onChange={muda("nome")} maxLength={80} required aria-invalid={(!!erro && semNome) || undefined} className="max-w-md" />

              <span id="ctx-vocab" className="text-muted-foreground sm:pt-2">
                Resultado da mídia
              </span>
              <div className="flex flex-col gap-1.5">
                <RadioGroup value={r.vocabulario} onValueChange={(v) => setR((x) => ({ ...x, vocabulario: v as Escolha }))} aria-labelledby="ctx-vocab" className="flex flex-wrap gap-x-6 gap-y-2 pt-2">
                  {[{ id: "automatico" as const, titulo: "Automático", nota: notaDoResultado("automatico", contexto.vocabulario) }, ...VOCABULARIOS].map((v) => (
                    <span key={v.id} className="flex items-center gap-2">
                      <RadioGroupItem value={v.id} id={`ctx-${v.id}`} aria-describedby={`ctx-${v.id}-nota`} />
                      <Label htmlFor={`ctx-${v.id}`} className="font-normal">
                        {v.titulo}
                      </Label>
                      <span id={`ctx-${v.id}-nota`} className="sr-only">
                        {v.nota}
                      </span>
                    </span>
                  ))}
                </RadioGroup>
                <span className="text-xs text-muted-foreground">{notaDoResultado(r.vocabulario, contexto.vocabulario)} Trocar refaz os achados com o novo nome.</span>
              </div>

              {dossie && (
                <>
                  <Label htmlFor="ctx-tipo" className="text-muted-foreground sm:pt-2">
                    Tipo de negócio
                  </Label>
                  <Select value={r.tipoDeNegocio || null} onValueChange={(v) => setR((x) => ({ ...x, tipoDeNegocio: (v ?? "") as TipoDeNegocio | "" }))}>
                    <SelectTrigger id="ctx-tipo" className={cn("w-full max-w-md", realcar("tipoDeNegocio"))}>
                      <SelectValue placeholder="Escolha">{nomeDoTipo(r.tipoDeNegocio || null) ?? "Escolha"}</SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {TIPOS_DE_NEGOCIO.map((t) => (
                        <SelectItem key={t.id} value={t.id}>
                          {t.nome}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  {CAMPOS.map((f) => (
                    <div key={f.id} className="contents">
                      <Label htmlFor={`ctx-${f.id}`} className="text-muted-foreground sm:pt-2">
                        {f.rotulo}
                      </Label>
                      {f.longo ? (
                        <Textarea id={`ctx-${f.id}`} value={r[f.id]} onChange={muda(f.id)} maxLength={f.max} placeholder={f.exemplo} className={cn("min-h-20 max-w-2xl", realcar(f.id))} />
                      ) : (
                        <Input id={`ctx-${f.id}`} value={r[f.id]} onChange={muda(f.id)} maxLength={f.max} placeholder={f.exemplo} className={cn("max-w-md", realcar(f.id))} />
                      )}
                    </div>
                  ))}

                  <Label htmlFor="ctx-topicos" className="text-muted-foreground sm:pt-2">
                    Tópicos
                  </Label>
                  <div className="flex max-w-2xl flex-col gap-1">
                    <Input id="ctx-topicos" value={r.topicos} onChange={muda("topicos")} maxLength={900} placeholder="Ex.: moda praia, biquíni, proteção UV" aria-describedby="ctx-topicos-nota" className={realcar("topicos")} />
                    <span id="ctx-topicos-nota" className="text-xs text-muted-foreground">
                      Assuntos que o público pesquisa, separados por vírgula (até 15). O Monitor de GEO e o Mercado partem deles.
                    </span>
                  </div>
                </>
              )}
            </div>

            {erro && (
              <p role="alert" className="text-sm text-destructive">
                {erro}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-3 border-t pt-4">
              <Button type="submit" size="sm" disabled={salvando || !mudou}>
                {salvando ? "Salvando…" : "Salvar alterações"}
              </Button>
              {mudou && !salvando && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setR(rascunhoDe(contexto, dossie))
                    setOrigem("manual")
                    setErro(null)
                    setNota(null)
                  }}
                >
                  Descartar
                </Button>
              )}
              <p className="max-w-md text-xs text-muted-foreground sm:ml-auto">{QUEM_LE}</p>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
