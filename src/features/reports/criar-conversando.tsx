import { useState } from "react"

import { ConversaNaTela } from "@/components/conversa/conversa-na-tela"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import type { RascunhoDaConversa } from "@/features/reports/components/relatorio-dialog"
import { FOCOS, criarRelatorio, lerEmails, MAXIMO_DE_EMAILS, proximaPorExtenso, rotuloDaAgenda, rotuloDaSecao, rotuloDoPeriodo, salvarLeitor, textoDoErro, type Relatorio } from "@/lib/conta/relatorios"

// Criar relatório conversando (PD-147 · contrato 08), dentro da tela de Relatórios: a IA pergunta para quem é, a
// frequência, as informações-chave e o que transmitir, e entrega o rascunho. A pessoa cria pelo botão (com o leitor) ou
// ajusta no diálogo de três passos antes. Carrega sob demanda (AI Elements fora do bundle da lista).

const lista = (xs: string[]) => (xs.length < 2 ? (xs[0] ?? "") : `${xs.slice(0, -1).join(", ")} e ${xs[xs.length - 1]}`)

export default function CriarConversando({
  empresa,
  onCriado,
  onAjustar,
  bloqueado,
  onErro,
}: {
  empresa: string
  onCriado: (r: Relatorio) => void
  onAjustar: (r: RascunhoDaConversa) => void
  bloqueado: boolean
  onErro: (codigo: string | null) => void
}) {
  return (
    <ConversaNaTela
      api={`/api/empresas/${empresa}/relatorios/conversar`}
      empresa={empresa}
      id="conversa-do-relatorio"
      rotulo="Descreva o relatório"
      placeholder="Ex.: um relatório semanal para a diretoria"
      sugestoes={["Relatório semanal para o cliente", "Fechamento do mês para os sócios", "Criativos da semana para o analista"]}
      bloqueado={bloqueado}
      onErro={onErro}
      rotuloDoAguardo="Pensando no relatório…"
      rodape="A IA pergunta o que falta e monta o rascunho; nada é criado sem você."
      parte={(tipo, dado, ultima) =>
        tipo === "rascunho" ? <CartaoDoRascunho rascunho={(dado as { rascunho: RascunhoDaConversa }).rascunho} empresa={empresa} ativo={ultima} onCriado={onCriado} onAjustar={onAjustar} /> : null
      }
    />
  )
}

function CartaoDoRascunho({ rascunho: r, empresa, ativo, onCriado, onAjustar }: { rascunho: RascunhoDaConversa; empresa: string; ativo: boolean; onCriado: (r: Relatorio) => void; onAjustar: (r: RascunhoDaConversa) => void }) {
  const [criando, setCriando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [emails, setEmails] = useState("")
  const primeira = proximaPorExtenso(r.agenda)
  const criar = async () => {
    // O relatório vai por e-mail (PD-149): quem recebe já pode entrar aqui; sem e-mail, fica no Histórico.
    const { validos, invalidos } = lerEmails(emails)
    if (invalidos.length) return setErro(`Confira ${invalidos.length === 1 ? "o e-mail" : "os e-mails"} ${invalidos.join(", ")}.`)
    if (validos.length > MAXIMO_DE_EMAILS) return setErro(`No máximo ${MAXIMO_DE_EMAILS} e-mails por relatório.`)
    setCriando(true)
    setErro(null)
    const x = await criarRelatorio(empresa, "relatorio", { nome: r.nome, escopo: r.escopo, secoes: r.secoes, entidade: null, periodo: { tipo: r.periodo }, instrucao: null, agenda: r.agenda, emails: validos })
    if (!x.ok || !x.dados?.relatorio) {
      setCriando(false)
      return setErro(textoDoErro(x.ok ? "erro_interno" : x.erro))
    }
    const l = await salvarLeitor(empresa, x.dados.relatorio.id, { publico: r.publico, objetivo: r.objetivo || null, foco: r.foco })
    if (!l.ok) console.error("relatórios: leitor", l.erro)
    setCriando(false)
    onCriado(x.dados.relatorio)
  }
  return (
    <section aria-label={`Rascunho: ${r.nome}`} className="mt-1 flex flex-col gap-3 rounded-xl bg-card px-4 py-3.5 text-sm shadow-e1 motion-safe:animate-in motion-safe:fade-in motion-safe:zoom-in-[0.98] motion-safe:duration-300">
      <span className="text-sm/5 font-semibold">{r.nome}</span>
      <dl className="grid grid-cols-[7rem_minmax(0,1fr)] gap-x-3 gap-y-1.5 text-[13px]/[18px] [&_dd]:text-ink-2">
        <dt className="text-muted-foreground">Para quem</dt>
        <dd>{r.publico}</dd>
        {r.objetivo && (
          <>
            <dt className="text-muted-foreground">O que transmite</dt>
            <dd>{r.objetivo}</dd>
          </>
        )}
        <dt className="text-muted-foreground">Olha para</dt>
        <dd>{FOCOS.find((f) => f.id === r.foco)?.rotulo}</dd>
        <dt className="text-muted-foreground">Período</dt>
        <dd>{rotuloDoPeriodo({ tipo: r.periodo })}</dd>
        <dt className="text-muted-foreground">Agenda</dt>
        <dd>{rotuloDaAgenda(r.agenda)}{primeira ? `, a primeira ${primeira}` : ""}</dd>
        <dt className="text-muted-foreground">Seções</dt>
        <dd>{lista(r.secoes.map(rotuloDaSecao))}</dd>
      </dl>
      {ativo && (
        <label className="flex flex-col gap-1 text-xs">
          <span className="text-muted-foreground">Quem recebe por e-mail (opcional)</span>
          <Input value={emails} onChange={(e) => setEmails(e.target.value)} placeholder="ana@empresa.com, bruno@empresa.com" aria-label="Quem recebe por e-mail" className="h-8 text-sm" />
        </label>
      )}
      {erro && (
        <p role="alert" className="text-xs text-destructive">
          {erro}
        </p>
      )}
      {ativo && (
        <div className="flex flex-wrap gap-2 pt-1">
          <Button size="sm" onClick={() => void criar()} disabled={criando}>
            {criando ? "Criando…" : "Criar relatório"}
          </Button>
          <Button size="sm" variant="outline" onClick={() => onAjustar(r)} disabled={criando}>
            Ajustar antes de criar
          </Button>
        </div>
      )}
    </section>
  )
}
