import { Check } from "lucide-react"
import { useEffect, useState } from "react"

import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { diaDoInstante, textoDoErro } from "@/features/dashboards/textos"
import { criarLink, LIMITE_DE_PERGUNTAS, PERIODOS_DO_LINK, revogarLink, ROTULO_DO_PERIODO_DO_LINK, type LinkAtivo, type LinkCriado, type PeriodoDoLink } from "@/lib/conta/dashboards"
import { enderecoDoApp } from "@/lib/endereco-do-app"

// Compartilhar (contrato 16.1 › 16.3 · PD-091 · PD-096): um link público, só leitura, que mostra o dashboard vivo no
// período móvel escolhido. O banco guarda só o hash do token, então o endereço aparece uma vez, aqui; para ter outro, a
// pessoa cria outro link. Cada link tem o seu período e se revoga sozinho; revogar vale para todos na hora. Com
// "Compartilhar com acesso à IA" (PD-146), quem recebe conversa sobre o dashboard com a IA do espaço, até o limite de
// perguntas do link; a página do link já abre com a leitura curta do período.

const LIMITES = [10, 20, 50, 100]

export function CompartilharDialog({
  empresa,
  dashboard,
  titulo,
  links,
  periodoInicial,
  open,
  onOpenChange,
  onMudou,
}: {
  empresa: string
  dashboard: string
  titulo: string
  links: LinkAtivo[]
  periodoInicial: PeriodoDoLink
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Um link foi criado ou revogado: a tela lê os links de novo. */
  onMudou: () => void
}) {
  const [periodo, setPeriodo] = useState<PeriodoDoLink>(periodoInicial)
  const [criado, setCriado] = useState<LinkCriado | null>(null)
  const [enviando, setEnviando] = useState<string | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const [copiado, setCopiado] = useState(false)
  const [comIa, setComIa] = useState(false)
  const [limite, setLimite] = useState(LIMITE_DE_PERGUNTAS)

  const fechar = (o: boolean) => {
    if (!o) {
      // O endereço não volta: fechar o diálogo esquece o link criado.
      setCriado(null)
      setErro(null)
      setCopiado(false)
      setPeriodo(periodoInicial)
      setComIa(false)
      setLimite(LIMITE_DE_PERGUNTAS)
    }
    onOpenChange(o)
  }

  const criar = async () => {
    setEnviando("criar")
    setErro(null)
    setCopiado(false)
    const r = await criarLink(empresa, dashboard, periodo, comIa ? { limite } : undefined)
    setEnviando(null)
    if (!r.ok) return setErro(textoDoErro(r.erro))
    // A API manda o endereço oficial (PD-103); sem ele (local), o caminho com o endereço do app, nunca o domínio velho.
    setCriado({ ...r.dados, url: r.dados.url.startsWith("http") ? r.dados.url : `${enderecoDoApp()}${r.dados.caminho}` })
    onMudou()
  }

  const revogar = async (link?: string) => {
    setEnviando(link ?? "todos")
    setErro(null)
    const r = await revogarLink(empresa, dashboard, link)
    setEnviando(null)
    if (!r.ok && r.erro !== "nao_encontrado") return setErro(textoDoErro(r.erro))
    // Revogado o link que acabou de ser criado (ou todos), o endereço some do diálogo.
    if (criado && (!link || link === criado.id)) setCriado(null)
    onMudou()
  }

  // Copiar vira ✓ por 1,4 s e volta (direção visual › 3.2): dá para copiar de novo sem fechar o diálogo.
  useEffect(() => {
    if (!copiado) return
    const t = window.setTimeout(() => setCopiado(false), 1400)
    return () => window.clearTimeout(t)
  }, [copiado])
  const copiar = () => {
    if (!criado) return
    void navigator.clipboard
      ?.writeText(criado.url)
      .then(() => setCopiado(true))
      .catch(() => undefined)
  }

  return (
    <Dialog open={open} onOpenChange={fechar}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Compartilhar {titulo}</DialogTitle>
          <DialogDescription>Quem tiver o link vê o dashboard sem entrar na plataforma, só para ler. Os números acompanham cada sincronização da Meta Ads.</DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-end gap-2">
            <div className="flex min-w-48 flex-1 flex-col gap-1.5">
              <Label htmlFor="periodo-do-link">Período do link</Label>
              <Select value={periodo} onValueChange={(v) => setPeriodo((v as PeriodoDoLink) ?? periodo)}>
                <SelectTrigger id="periodo-do-link" className="w-full">
                  <SelectValue>{ROTULO_DO_PERIODO_DO_LINK[periodo]}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {PERIODOS_DO_LINK.map((p) => (
                    <SelectItem key={p} value={p}>
                      {ROTULO_DO_PERIODO_DO_LINK[p]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button onClick={criar} disabled={enviando !== null}>
              {enviando === "criar" ? "Criando…" : "Criar link"}
            </Button>
          </div>
          <p className="-mt-2 text-xs text-muted-foreground">O período é móvel: quem abre o link vê sempre os dias mais recentes, com uma leitura curta do resultado.</p>

          <div className="flex flex-col gap-2 rounded-xl border px-3 py-2.5">
            <div className="flex items-center justify-between gap-3">
              <Label htmlFor="link-com-ia" className="flex min-w-0 flex-col items-start gap-0.5 font-normal">
                <span className="font-medium">Compartilhar com acesso à IA</span>
                <span className="text-xs text-muted-foreground">Quem recebe pergunta sobre o dashboard. Responde a IA deste espaço, só com o que o dashboard mostra.</span>
              </Label>
              <Switch id="link-com-ia" checked={comIa} onCheckedChange={(v) => setComIa(Boolean(v))} />
            </div>
            {comIa && (
              <div className="flex items-center gap-2 text-sm">
                <Label htmlFor="limite-do-link" className="font-normal text-muted-foreground">
                  Limite do link
                </Label>
                <Select value={String(limite)} onValueChange={(v) => setLimite(Number(v) || LIMITE_DE_PERGUNTAS)}>
                  <SelectTrigger id="limite-do-link" size="sm" className="w-40">
                    <SelectValue>{`${limite} perguntas`}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {LIMITES.map((n) => (
                      <SelectItem key={n} value={String(n)}>
                        {n} perguntas
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>

          {criado && (
            <div className="flex flex-col gap-2 rounded-xl bg-muted/60 p-3">
              <div className="flex gap-2">
                <Input readOnly value={criado.url} aria-label="Link do dashboard" onFocus={(e) => e.currentTarget.select()} className="bg-background" />
                <Button variant="outline" onClick={copiar} className="min-w-24">
                  {copiado ? (
                    <>
                      <Check aria-hidden data-icon="inline-start" className="text-good motion-safe:animate-in motion-safe:zoom-in-50 motion-safe:duration-150" />
                      Copiado
                    </>
                  ) : (
                    "Copiar"
                  )}
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">Copie agora: por segurança, o endereço aparece só desta vez.</p>
              <a href={criado.url} target="_blank" rel="noreferrer" className="w-fit text-xs font-medium text-link underline-offset-4 hover:underline">
                Abrir como quem recebe
              </a>
            </div>
          )}

          {erro && (
            <p role="alert" className="text-sm text-destructive">
              {erro}
            </p>
          )}

          <section aria-labelledby="links-ativos" className="flex flex-col gap-2">
            <h3 id="links-ativos" className="text-sm font-medium">
              {links.length ? `Links ativos · ${links.length}` : "Links ativos"}
            </h3>
            {links.length === 0 ? (
              <p className="text-sm text-muted-foreground">Nenhum link ativo. Quem tinha um link antigo não vê mais o dashboard.</p>
            ) : (
              <ul className="flex max-h-56 flex-col divide-y divide-border/70 overflow-y-auto">
                {links.map((l) => (
                  <li key={l.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                    <span className="flex min-w-0 flex-col">
                      <span>
                        {ROTULO_DO_PERIODO_DO_LINK[l.periodo]}
                        {l.comIa ? `, com IA (${l.feitas ?? 0} de ${l.limite ?? 0} perguntas)` : ""}
                      </span>
                      <span className="truncate text-xs text-muted-foreground">
                        Criado {l.por ? `por ${l.por} ` : ""}em {diaDoInstante(l.em)}
                      </span>
                    </span>
                    <Button variant="ghost" size="sm" onClick={() => revogar(l.id)} disabled={enviando !== null} aria-label={`Revogar o link de ${ROTULO_DO_PERIODO_DO_LINK[l.periodo].toLowerCase()} criado em ${diaDoInstante(l.em)}`}>
                      {enviando === l.id ? "Revogando…" : "Revogar"}
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <DialogFooter>
          {links.length > 1 && (
            <Button variant="ghost" onClick={() => revogar()} disabled={enviando !== null}>
              {enviando === "todos" ? "Revogando…" : "Revogar todos"}
            </Button>
          )}
          <Button variant="outline" onClick={() => fechar(false)}>
            Fechar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
