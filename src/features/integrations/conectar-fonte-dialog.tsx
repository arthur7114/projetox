import { Check } from "lucide-react"
import { useEffect, useState } from "react"

import { BarrasDaMarca } from "@/components/movimento/sinal-de-trabalho"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Skeleton } from "@/components/ui/skeleton"
import type { ContaDaFonte } from "@/features/integrations/conexoes-dados"
import { com, type FonteDoCatalogo, type IdDaFonte } from "@/features/integrations/fontes"
import { ParDeConexao } from "@/features/integrations/par-de-conexao"
import { chamarApi } from "@/lib/conta/api"
import type { EmpresaReal } from "@/lib/conta/empresa-aberta"
import { cn } from "@/lib/utils"

// Conectar as fontes novas (PD-123 a PD-125), no mesmo formato do conectar da Meta Ads (PD-043):
//
//   google   Autorizar → Escolher propriedade (GA4) ou site (Search Console) → Sincronizar
//   oauth    Autorizar → Sincronizar                 a loja (Nuvemshop) e o portal (HubSpot) vêm da autorização
//   token    Colar o token → Sincronizar             RD Station CRM
//
// Autorizar abre o login da fonte nesta aba e volta para Integrações (`?conectar=` ou `?conectada=`).

export type AvisoDaFonte = "negado" | "falhou" | "permissao" | "conta_em_uso" | null

/** O que a Reven lê de cada fonte (só leitura). Google Ads e Shopify não conectam ainda (PD-095). */
const LE: Partial<Record<Exclude<IdDaFonte, "meta_ads">, string[]>> = {
  ga4: ["as propriedades do GA4 que o seu login alcança", "sessões, engajamento, conversões e receita por canal, campanha e dia"],
  search_console: ["os sites do Search Console que o seu login alcança", "cliques, impressões e posição por consulta, página e dia"],
  nuvemshop: ["o nome e a moeda da loja", "pedidos, produtos vendidos e clientes novos"],
  hubspot: ["o portal e os funis de negócio", "negócios, etapas, vendas e contatos novos"],
  rd_station_crm: ["os funis e as etapas", "negociações criadas, ganhas e perdidas"],
}

const ERRO: Record<string, string> = {
  conta_em_uso: "Esta conta já está conectada em outra empresa do espaço.",
  sem_autorizacao: "A autorização não vale mais. Autorize de novo.",
  autorizacao_expirada: "A autorização não vale mais. Autorize de novo.",
  conta_indisponivel: "Esta conta não está disponível. Escolha outra.",
  token_invalido: "O RD Station CRM não reconheceu esse token. Confira e cole de novo.",
  fonte_sem_configuracao: "Esta fonte ainda não está configurada neste ambiente.",
  sem_permissao: "Só o Administrador da empresa conecta fontes.",
}

export function ConectarFonteDialog({
  empresa,
  fonte,
  passo,
  trocar,
  contaAtual,
  aviso,
  onClose,
  onConectada,
}: {
  empresa: EmpresaReal
  fonte: FonteDoCatalogo & { id: Exclude<IdDaFonte, "meta_ads"> }
  passo: 0 | 1
  trocar?: boolean
  contaAtual?: string | null
  aviso?: AvisoDaFonte
  onClose: () => void
  onConectada: () => void
}) {
  const google = fonte.como === "google"
  const token = fonte.como === "token"
  const passos = google ? ["Autorizar", `Escolher ${fonte.conta}`, "Sincronizar"] : token ? ["Colar o token", "Sincronizar"] : ["Autorizar", "Sincronizar"]
  const ultimo = passos.length - 1
  const [step, setStep] = useState<number>(passo)
  const [contas, setContas] = useState<ContaDaFonte[] | null>(null)
  const [conta, setConta] = useState("")
  const [valor, setValor] = useState("")
  const [ocupado, setOcupado] = useState(false)
  const [conectada, setConectada] = useState<string | null>(null)
  const [erro, setErro] = useState<string | null>(() => {
    if (aviso === "negado") return `A autorização foi cancelada ${fonte.como === "google" ? "no Google" : com(fonte, "n")}.`
    if (aviso === "permissao") return "A permissão de leitura não foi marcada. Autorize de novo e deixe a caixa marcada."
    if (aviso === "conta_em_uso") return ERRO.conta_em_uso
    if (aviso === "falhou") return "Não foi possível concluir a autorização. Tente de novo."
    return null
  })

  const daFonte = com(fonte, "d")
  // Passo da conta (Google): as propriedades ou os sites que o login alcança.
  useEffect(() => {
    if (!google || step !== 1) return
    let vivo = true
    chamarApi<{ contas: ContaDaFonte[] }>(`/api/empresas/${empresa.id}/fontes/${fonte.id}/contas`).then((r) => {
      if (!vivo) return
      if (!r.ok) {
        setContas([])
        setErro(ERRO[r.erro] ?? `Não foi possível ler as contas ${daFonte} agora. Tente de novo.`)
        return
      }
      setContas(r.dados.contas)
      const livre = r.dados.contas.find((c) => c.disponivel && c.id === contaAtual) ?? r.dados.contas.find((c) => c.disponivel)
      setConta((atual) => atual || livre?.id || "")
    })
    return () => {
      vivo = false
    }
  }, [google, step, empresa.id, fonte.id, daFonte, contaAtual])

  const autorizar = async () => {
    setOcupado(true)
    setErro(null)
    const r = await chamarApi<{ url: string }>(`/api/empresas/${empresa.id}/fontes/${fonte.id}/autorizar`, { method: "POST" })
    if (r.ok) {
      window.location.assign(r.dados.url)
      return
    }
    setOcupado(false)
    setErro(ERRO[r.erro] ?? "Não foi possível abrir o login agora. Tente de novo.")
  }

  const escolher = async () => {
    const c = contas?.find((x) => x.id === conta)
    if (!c) return
    setOcupado(true)
    setErro(null)
    const r = await chamarApi(`/api/empresas/${empresa.id}/fontes/${fonte.id}/conta`, { method: "POST", corpo: { id: c.id } })
    setOcupado(false)
    if (!r.ok) {
      setErro(ERRO[r.erro] ?? "Não foi possível conectar agora. Tente de novo.")
      return
    }
    setConectada(c.nome)
    setStep(ultimo)
    onConectada()
  }

  const colar = async () => {
    setOcupado(true)
    setErro(null)
    const r = await chamarApi<{ conta: string }>(`/api/empresas/${empresa.id}/fontes/rd_station_crm/token`, { method: "POST", corpo: { token: valor.trim() } })
    setOcupado(false)
    if (!r.ok) {
      setErro(ERRO[r.erro] ?? "Não foi possível conectar agora. Tente de novo.")
      return
    }
    setConectada(r.dados.conta)
    setStep(ultimo)
    onConectada()
  }

  const mesmaConta = Boolean(trocar && conta && conta === contaAtual)
  const titulo = step === ultimo ? `${fonte.nome} sincronizando` : trocar ? `Trocar ${fonte.conta} de ${fonte.nome}` : `Conectar ${fonte.nome}`
  const comQuem = google ? "o Google" : com(fonte)

  return (
    <Dialog open onOpenChange={(v) => { if (!v) onClose() }}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <ParDeConexao nome={fonte.nome} conectado={step === ultimo} />
          <DialogTitle className="mt-2">{titulo}</DialogTitle>
          <DialogDescription render={<div />}>
            <ol className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs" aria-label="Passos">
              {passos.map((s, i) => (
                <li key={s} aria-current={i === step ? "step" : undefined} className={cn("inline-flex items-center gap-1", i === step ? "font-medium text-foreground" : "text-muted-foreground")}>
                  {i < step ? <Check aria-hidden className="size-3.5" /> : <span className="tabular-nums">{i + 1}</span>}
                  {i < step && <span className="sr-only">Concluído:</span>}
                  {s}
                </li>
              ))}
            </ol>
          </DialogDescription>
        </DialogHeader>

        {step === 0 && (
          <div className="flex flex-col gap-3 text-sm">
            <p>Reven lê {com(fonte, "d")}:</p>
            <ul className="flex list-disc flex-col gap-1 pl-5 text-muted-foreground">
              {(LE[fonte.id] ?? []).map((l) => (
                <li key={l}>{l}</li>
              ))}
            </ul>
            <p className="text-muted-foreground">Nada é criado, alterado ou apagado {com(fonte, "n")}.</p>
            {token && (
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="token-rd">Token da instância</Label>
                <Input id="token-rd" value={valor} onChange={(e) => setValor(e.target.value)} autoComplete="off" spellCheck={false} placeholder="Cole o token aqui" aria-describedby="token-rd-nota" />
                <span id="token-rd-nota" className="text-xs text-muted-foreground">
                  No RD Station CRM, clique no seu nome no canto de cima, abra Perfil e copie o Token da instância. Ele fica guardado cifrado.
                </span>
              </div>
            )}
          </div>
        )}

        {google && step === 1 && (
          <div className="flex flex-col gap-3 text-sm">
            {contas === null ? (
              <div className="flex flex-col gap-2" aria-busy>
                <Skeleton className="h-4 w-56" />
                <Skeleton className="h-14 w-full" />
                <Skeleton className="h-14 w-full" />
              </div>
            ) : contas.length === 0 ? (
              !erro && <p>{fonte.id === "ga4" ? "Nenhuma propriedade" : "Nenhum site"} neste login do Google. Confira se a conta do Google tem acesso {fonte.id === "ga4" ? "ao GA4" : "ao Search Console"} e autorize de novo.</p>
            ) : (
              <>
                <p className="text-muted-foreground">
                  Escolha {fonte.id === "ga4" ? "a propriedade" : "o site"} da {empresa.nome}.
                </p>
                <RadioGroup value={conta} onValueChange={(v) => setConta(String(v))} aria-label={`Escolher ${fonte.conta}`} className="max-h-[min(24rem,50dvh)] gap-0 divide-y divide-border/70 overflow-y-auto overscroll-contain rounded-xl border">
                  {contas.map((c, i) => {
                    const id = `conta-${fonte.id}-${i}`
                    return (
                      <div key={c.id} className="flex items-start gap-3 px-4 py-3">
                        <RadioGroupItem value={c.id} id={id} disabled={!c.disponivel} aria-describedby={`${id}-nota`} className="mt-0.5" />
                        <span className="flex min-w-0 flex-col gap-0.5">
                          <Label htmlFor={id} className={cn("leading-snug break-words", !c.disponivel && "font-normal text-muted-foreground")}>
                            {c.nome}
                            {c.id === contaAtual && <span className="text-xs font-normal text-muted-foreground">· atual</span>}
                          </Label>
                          <span id={`${id}-nota`} className="text-xs text-muted-foreground">
                            {c.motivo ?? c.detalhe ?? c.id}
                          </span>
                        </span>
                      </div>
                    )
                  })}
                </RadioGroup>
              </>
            )}
          </div>
        )}

        {step === ultimo && (
          <p role="status" className="flex items-start gap-2.5 text-sm">
            <BarrasDaMarca className="mt-0.5" />
            <span>
            Importando o histórico{conectada ? (
              <>
                {" "}de <span className="font-medium">{conectada}</span>
              </>
            ) : null}
            . Os números aparecem quando terminar.
            </span>
          </p>
        )}

        {erro && (
          <p role="alert" className="text-sm text-destructive">
            {erro}
          </p>
        )}

        <DialogFooter>
          {step === 0 && (
            <>
              <Button variant="ghost" onClick={onClose}>
                Cancelar
              </Button>
              {token ? (
                <Button onClick={() => void colar()} disabled={ocupado || valor.trim().length < 8}>
                  {ocupado ? "Conferindo o token…" : "Conectar"}
                </Button>
              ) : (
                <Button onClick={() => void autorizar()} disabled={ocupado}>
                  {ocupado ? `Abrindo ${comQuem}…` : `Continuar com ${comQuem}`}
                </Button>
              )}
            </>
          )}
          {google && step === 1 && (
            <>
              <Button variant="ghost" onClick={() => (trocar ? onClose() : setStep(0))}>
                {trocar ? "Cancelar" : "Voltar"}
              </Button>
              <Button onClick={() => void escolher()} disabled={!conta || mesmaConta || ocupado}>
                {mesmaConta ? `${fonte.conta === "site" ? "Site atual" : "Propriedade atual"}` : trocar ? "Trocar" : "Conectar"}
              </Button>
            </>
          )}
          {step === ultimo && <Button onClick={onClose}>Concluir</Button>}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
