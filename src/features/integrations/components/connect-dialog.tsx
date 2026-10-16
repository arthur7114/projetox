// A apagar junto com o ramo de exemplo de Configurações e do Onboarding (PD-087), os únicos que ainda importam este
// arquivo. Integrações não usa mais.
import { Check } from "lucide-react"
import { useState } from "react"

import { useConnections } from "@/app/use-connections"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { cn } from "@/lib/utils"
import { accountsOf, type AccountOption } from "@/mocks/accounts"
import { activeCompany, activeCompanyId, findCompany } from "@/mocks/companies"
import type { Connection } from "@/mocks/misc"
import { period } from "@/mocks/seed"

const PASSOS = ["Autorizar", "Escolher conta", "Sincronizar"] as const

// O que cada provedor autoriza: só leitura (nada executa sozinho · PRODUCT.md › Positioning). `nome` é a
// empresa que autoriza ("a Meta"); `onde` é a plataforma em que nada muda ("no Meta Ads" · PD-023).
type Provedor = { nome: string; artigo: "a" | "o"; onde: string; conta: string; le: string[] }
const PROVEDOR: Record<string, Provedor> = {
  meta: { nome: "Meta", artigo: "a", onde: "no Meta Ads", conta: "conta de anúncios", le: ["contas de anúncios, campanhas, conjuntos e anúncios", "investimento, resultados e custos por dia"] },
  google: { nome: "Google", artigo: "o", onde: "no Google Ads", conta: "conta de anúncios", le: ["contas de anúncios, campanhas e grupos de anúncios", "investimento, conversões e custos por dia"] },
  ga4: { nome: "Google", artigo: "o", onde: "no GA4", conta: "propriedade", le: ["propriedades e fluxos de dados do GA4", "sessões, eventos e conversões por página e origem"] },
  shopify: { nome: "Shopify", artigo: "a", onde: "na Shopify", conta: "loja", le: ["pedidos, produtos e clientes da loja", "receita, estoque e status de cada produto"] },
  nuvemshop: { nome: "Nuvemshop", artigo: "a", onde: "na Nuvemshop", conta: "loja", le: ["pedidos, produtos e clientes da loja", "receita, estoque e status de cada produto"] },
  rdcrm: { nome: "RD Station", artigo: "a", onde: "no RD Station CRM", conta: "conta", le: ["contatos, negociações e etapas do funil", "origem de cada lead (UTM e formulário) e o valor fechado"] },
  hubspot: { nome: "HubSpot", artigo: "a", onde: "no HubSpot", conta: "portal", le: ["contatos, negócios e etapas do funil", "origem de cada lead (UTM e formulário) e o valor fechado"] },
  pipedrive: { nome: "Pipedrive", artigo: "o", onde: "no Pipedrive", conta: "empresa", le: ["pessoas, negócios e etapas do funil", "origem de cada lead e o valor fechado"] },
}
/** "a Meta" · "à Meta" (e "o Google" · "ao Google"). */
const com = (p: Provedor) => `${p.artigo} ${p.nome}`
const ao = (p: Provedor) => `${p.artigo === "a" ? "à" : "ao"} ${p.nome}`

/** Por que a conta não se escolhe aqui (null = pode escolher). */
function bloqueio(a: AccountOption): string | null {
  if (a.administrador) return "Conta de administrador: escolha uma conta de anúncios dentro dela."
  if (a.empresa !== activeCompanyId) return `Conta da ${findCompany(a.empresa)?.name ?? "outra empresa"}: conecte na empresa dela.`
  return null
}

export type ConnectMode = "conectar" | "trocar"

/**
 * Conectar uma fonte em três passos (PD-043 · Q31 A): Autorizar → Escolher conta → Sincronizar. O mesmo
 * diálogo em Integrações, na configuração inicial e nas chamadas "Conectar X" das telas (`?conectar=`).
 * "Trocar conta" começa no segundo passo: a autorização já existe. Remontar por `key` a cada abertura.
 */
export function ConnectDialog({ source, mode, onClose }: { source: Connection | null; mode: ConnectMode; onClose: () => void }) {
  const { connectAccount } = useConnections()
  const [step, setStep] = useState(mode === "trocar" ? 1 : 0)
  const opcoes = source ? accountsOf(source.id) : []
  const livres = opcoes.filter((a) => !bloqueio(a))
  const atual = source && source.status !== "Desconectada" ? source.account : null
  const [conta, setConta] = useState<string>(() => (livres.some((a) => a.label === atual) ? atual! : (livres[0]?.label ?? "")))
  const [resultado, setResultado] = useState<Connection["status"] | null>(null)
  if (!source) return null

  const p: Provedor = PROVEDOR[source.id] ?? { nome: source.name, artigo: "a", onde: `em ${source.name}`, conta: "conta", le: [] }
  const reconectar = source.status === "Erro" || source.status === "Autorização expirada"
  const titulo = step === 2 ? (resultado === "Ativa" ? `${source.name} conectada` : `${source.name} sincronizando`) : mode === "trocar" ? `Trocar conta de ${source.name}` : `${reconectar ? "Reconectar" : "Conectar"} ${source.name}`
  const mesmaConta = mode === "trocar" && conta === atual

  const confirmar = () => {
    setResultado(connectAccount(source.id, conta))
    setStep(2)
  }

  return (
    <Dialog open onOpenChange={(v) => { if (!v) onClose() }}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{titulo}</DialogTitle>
          <DialogDescription render={<div />}>
            <ol className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs" aria-label="Passos">
              {PASSOS.map((s, i) => (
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
          // Uma garantia só, a que decide o passo: nada muda na plataforma.
          <div className="flex flex-col gap-3 text-sm">
            <p>The Growth pede {ao(p)} acesso para ler:</p>
            <ul className="flex list-disc flex-col gap-1 pl-5 text-muted-foreground">
              {p.le.map((l) => (
                <li key={l}>{l}</li>
              ))}
            </ul>
            <p className="text-muted-foreground">Nada é publicado, pausado ou alterado {p.onde}.</p>
          </div>
        )}

        {step === 1 && (
          <div className="flex flex-col gap-3 text-sm">
            {/* Sem conta livre o passo diz o que fazer, em texto: tracejado fica para lacuna de dado. */}
            {livres.length > 0 ? (
              <p className="text-muted-foreground">
                Escolha a {p.conta} da {activeCompany.name}.
              </p>
            ) : (
              <p>
                Nenhuma {p.conta} da {activeCompany.name} neste login. Crie a {p.conta} {p.onde} e volte para conectar.
              </p>
            )}
            <RadioGroup value={conta} onValueChange={(v) => setConta(String(v))} aria-label={`Escolher ${p.conta}`} className="gap-0 divide-y divide-border/70 rounded-xl border">
              {opcoes.map((a, i) => {
                const motivo = bloqueio(a)
                const id = `conta-${source.id}-${i}`
                return (
                  <div key={a.label} className="flex items-start gap-3 px-4 py-3">
                    <RadioGroupItem value={a.label} id={id} disabled={!!motivo} aria-describedby={`${id}-nota`} className="mt-0.5" />
                    <span className="flex min-w-0 flex-col gap-0.5">
                      {/* Conta que não se escolhe fica em texto quieto, sem opacidade: o motivo precisa ser lido (WCAG 1.4.3). */}
                      <Label htmlFor={id} className={cn("leading-snug break-words", motivo && "font-normal text-muted-foreground")}>
                        {a.label}
                        {a.label === atual && <span className="text-xs font-normal text-muted-foreground">· atual</span>}
                      </Label>
                      <span id={`${id}-nota`} className="text-xs text-muted-foreground">
                        {motivo ?? a.detail}
                      </span>
                    </span>
                  </div>
                )
              })}
            </RadioGroup>
          </div>
        )}

        {step === 2 && (
          <div role="status" className="flex flex-col gap-3 text-sm">
            {resultado === "Ativa" ? (
              <p className="flex items-start gap-2">
                <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-emerald-700" />
                <span>
                  <span className="font-medium">{conta}</span> conectada. Dados até {period.dataUntil}.
                </span>
              </p>
            ) : (
              <p>
                Importando o histórico de <span className="font-medium">{conta}</span>. Os números aparecem quando terminar.
              </p>
            )}
          </div>
        )}

        <DialogFooter>
          {step === 0 && (
            <>
              <Button variant="ghost" onClick={onClose}>
                Cancelar
              </Button>
              <Button onClick={() => setStep(1)}>Continuar com {com(p)}</Button>
            </>
          )}
          {step === 1 && (
            <>
              <Button variant="ghost" onClick={() => (mode === "trocar" ? onClose() : setStep(0))}>
                {mode === "trocar" ? "Cancelar" : "Voltar"}
              </Button>
              <Button onClick={confirmar} disabled={!conta || mesmaConta}>
                {mesmaConta ? "Conta atual" : mode === "trocar" ? "Trocar para esta conta" : "Conectar conta"}
              </Button>
            </>
          )}
          {step === 2 && <Button onClick={onClose}>Concluir</Button>}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
