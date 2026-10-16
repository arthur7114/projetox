import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectSeparator, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import type { RascunhoDaAgenda, RascunhoDaEntrega } from "@/features/reports/rascunho"
import { DIAS_DA_SEMANA, MAXIMO_DE_EMAILS, type Frequencia } from "@/lib/conta/relatorios"
import { cn } from "@/lib/utils"

// Agenda e entrega, os mesmos campos no Novo relatório (passo 3) e no Novo resumo da IA (PD-092 · contrato 08).
// Agenda: sem agenda (só no relatório), diária, semanal com o dia ou mensal com o dia, e a hora (Brasília). Entrega: no
// aplicativo sempre (a execução fica no histórico), por e-mail para quem estiver na lista e WhatsApp em breve (sem
// provedor ainda).

/** De meia em meia hora: a agenda roda a cada 15 minutos no banco. */
const HORAS = Array.from({ length: 48 }, (_, i) => `${String(Math.floor(i / 2)).padStart(2, "0")}:${i % 2 ? "30" : "00"}`)
const DIAS_DO_MES = Array.from({ length: 28 }, (_, i) => i + 1)
const FREQUENCIAS: { id: Frequencia; rotulo: string }[] = [
  { id: "diaria", rotulo: "Diária" },
  { id: "semanal", rotulo: "Semanal" },
  { id: "mensal", rotulo: "Mensal" },
]
const SEM_AGENDA = "Sem agenda (gerar quando quiser)"

export function CamposDaAgenda({ id, valor, onChange, semAgenda = false }: { id: string; valor: RascunhoDaAgenda; onChange: (v: RascunhoDaAgenda) => void; semAgenda?: boolean }) {
  const rotuloDaFreq = (v: string) => (v === "nenhuma" ? SEM_AGENDA : (FREQUENCIAS.find((f) => f.id === v)?.rotulo ?? v))
  return (
    <>
      <Label htmlFor={`${id}-freq`} className="text-muted-foreground">
        Agenda
      </Label>
      <Select
        value={valor.freq}
        onValueChange={(v) => {
          const freq = (v ?? "nenhuma") as RascunhoDaAgenda["freq"]
          // Trocar de semanal para mensal mantém o número do dia quando ele cabe nos dois.
          onChange({ ...valor, freq, dia: freq === "semanal" ? Math.min(valor.dia, 7) : valor.dia })
        }}
      >
        <SelectTrigger id={`${id}-freq`} className="w-full">
          <SelectValue>{rotuloDaFreq}</SelectValue>
        </SelectTrigger>
        {/* A opção sem agenda é mais longa que o campo no celular: a lista cresce até caber, abaixo do campo. */}
        <SelectContent className="min-w-max" alignItemWithTrigger={false}>
          {FREQUENCIAS.map((f) => (
            <SelectItem key={f.id} value={f.id}>
              {f.rotulo}
            </SelectItem>
          ))}
          {semAgenda && (
            <>
              <SelectSeparator />
              <SelectItem value="nenhuma">{SEM_AGENDA}</SelectItem>
            </>
          )}
        </SelectContent>
      </Select>
      {valor.freq !== "nenhuma" && (
        <>
          <span id={`${id}-quando`} className="text-muted-foreground">
            Quando
          </span>
          <div role="group" aria-labelledby={`${id}-quando`} className="flex min-w-0 flex-wrap gap-2">
            {valor.freq === "semanal" && (
              <Select value={String(valor.dia)} onValueChange={(v) => onChange({ ...valor, dia: Number(v ?? 1) })}>
                <SelectTrigger aria-label="Dia da semana" className="min-w-32 flex-1">
                  <SelectValue>{(v: string) => `${Number(v) >= 6 ? "Todo" : "Toda"} ${DIAS_DA_SEMANA[Number(v) - 1]}`}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {DIAS_DA_SEMANA.map((d, i) => (
                    <SelectItem key={d} value={String(i + 1)}>
                      {i >= 5 ? "Todo" : "Toda"} {d}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            {valor.freq === "mensal" && (
              <Select value={String(valor.dia)} onValueChange={(v) => onChange({ ...valor, dia: Number(v ?? 1) })}>
                <SelectTrigger aria-label="Dia do mês" className="min-w-32 flex-1">
                  <SelectValue>{(v: string) => `Todo dia ${v}`}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {DIAS_DO_MES.map((d) => (
                    <SelectItem key={d} value={String(d)}>
                      Todo dia {d}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            <Select value={valor.hora} onValueChange={(v) => onChange({ ...valor, hora: String(v ?? "08:00") })}>
              <SelectTrigger aria-label="Hora (Brasília)" className="w-28">
                <SelectValue>{(v: string) => `às ${v}`}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                {HORAS.map((h) => (
                  <SelectItem key={h} value={h}>
                    {h}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </>
      )}
    </>
  )
}

export function CamposDaEntrega({
  id,
  valor,
  onChange,
  emailLigado,
  erro,
  semAgenda = false,
}: {
  id: string
  valor: RascunhoDaEntrega
  onChange: (v: RascunhoDaEntrega) => void
  /** O deploy envia e-mail (Resend). Desligado, a lista fica guardada e a entrega é só no aplicativo. */
  emailLigado: boolean
  erro: string | null
  /** Relatório sem agenda: o e-mail só sai pelo "Enviar agora" (gerar fica no aplicativo). */
  semAgenda?: boolean
}) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="pb-1.5 text-xs text-muted-foreground">Entrega</legend>
      <Label className="items-start gap-2.5 font-normal">
        <Checkbox checked disabled className="mt-0.5" aria-describedby={`${id}-app-nota`} />
        <span className="flex flex-col">
          <span>No aplicativo</span>
          <span id={`${id}-app-nota`} className="text-xs text-muted-foreground">
            Sempre: cada execução fica no Histórico desta tela.
          </span>
        </span>
      </Label>
      <div className="flex flex-col gap-1.5">
        <Label className="items-start gap-2.5 font-normal">
          <Checkbox checked={valor.email} onCheckedChange={(c) => onChange({ ...valor, email: c === true })} className="mt-0.5" />
          <span>Por e-mail</span>
        </Label>
        {valor.email && (
          <div className="flex flex-col gap-1 pl-6.5">
            <Label htmlFor={`${id}-emails`} className="sr-only">
              Destinatários
            </Label>
            <Textarea
              id={`${id}-emails`}
              rows={2}
              value={valor.emails}
              onChange={(e) => onChange({ ...valor, emails: e.target.value })}
              placeholder="ana@empresa.com, bruno@empresa.com"
              aria-invalid={!!erro || undefined}
              aria-describedby={`${id}-emails-nota`}
              className="min-h-0"
            />
            <span id={`${id}-emails-nota`} className={cn("text-xs", erro ? "text-destructive" : "text-muted-foreground")}>
              {erro ??
                (emailLigado
                  ? `Até ${MAXIMO_DE_EMAILS}, separados por vírgula. ${semAgenda ? "Recebem quando você usar “Enviar agora”, no ⋯ da linha." : "Recebem a cada execução da agenda, cada um a sua cópia."}`
                  : "O envio por e-mail ainda não está ligado neste ambiente: a lista fica guardada e, até lá, o relatório fica no aplicativo.")}
            </span>
          </div>
        )}
      </div>
      <Label className="items-start gap-2.5 font-normal text-muted-foreground">
        <Checkbox disabled className="mt-0.5" />
        <span className="flex flex-wrap items-center gap-2">
          WhatsApp
          <Badge variant="outline" className="font-normal">
            Em breve
          </Badge>
        </span>
      </Label>
    </fieldset>
  )
}
