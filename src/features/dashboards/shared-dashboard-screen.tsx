import { useEffect, useState } from "react"
import { useParams } from "react-router"

import { Message, MessageContent, MessageResponse } from "@/components/ai-elements/message"
import { Shimmer } from "@/components/ai-elements/shimmer"
import { CaixaDeConversa } from "@/components/conversa/caixa-de-conversa"
import { BrandWordmark } from "@/components/shell/brand-mark"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { GradeDePecas } from "@/features/dashboards/components/pecas"
import { diaDoInstante, ROTULO_DA_COMPARACAO, textoDoDadoAte } from "@/features/dashboards/textos"
import { perguntarNoLink, useDashboardCompartilhado } from "@/lib/conta/dashboards"
import { faixa } from "@/lib/conta/periodo"

// 16.3 Dashboard compartilhado (PD-070 · PD-091 · PD-096 · contrato 16.3): fora da shell e sem login. O link abre o
// dashboard vivo (as peças de agora, o dado da última sincronização) no período móvel escolhido ao compartilhar. Link
// revogado, de empresa arquivada ou inválido: a mesma mensagem, sem dizer qual (quem tem o link não precisa saber). O
// link abre com a leitura curta do período (PD-146), montada do mesmo dado das peças; com "Compartilhar com acesso à IA",
// quem recebe pergunta sobre o dashboard e a IA do dono do link responde, até o limite de perguntas do link.

/** Página de link: fora dos buscadores enquanto aberta (a API também manda `noindex`). */
function useSemIndice(titulo: string | null) {
  useEffect(() => {
    const meta = document.createElement("meta")
    meta.name = "robots"
    meta.content = "noindex, nofollow"
    document.head.appendChild(meta)
    return () => meta.remove()
  }, [])
  useEffect(() => {
    if (!titulo) return
    const antes = document.title
    document.title = `${titulo} · The Growth OS`
    return () => {
      document.title = antes
    }
  }, [titulo])
}

export function SharedDashboardScreen() {
  const { token = "" } = useParams()
  const { dados, erro, carregando } = useDashboardCompartilhado(token || null)
  useSemIndice(dados?.titulo ?? null)
  const dadoAte = textoDoDadoAte(dados?.dadoAte ?? null)
  const semDado = dados && dados.fonte.estado !== "pronto"

  return (
    <div className="min-h-dvh bg-muted">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-8 sm:px-6">
        <header className="flex flex-col gap-4">
          <BrandWordmark className="h-5 w-auto self-start" />
          {dados ? (
            <div className="flex flex-col gap-1">
              <h1 className="font-display text-2xl font-semibold">{dados.titulo}</h1>
              <p className="text-sm text-muted-foreground">
                {dados.empresa} · {dados.periodo.rotulo} ({faixa(dados.periodo.de, dados.periodo.ate)})
              </p>
              {dadoAte && <p className="text-xs text-muted-foreground">Meta Ads, {dadoAte}</p>}
            </div>
          ) : carregando || (!erro && token) ? (
            <div className="flex flex-col gap-2" aria-busy>
              <Skeleton className="h-8 w-64" />
              <Skeleton className="h-4 w-48" />
            </div>
          ) : (
            <div className="flex flex-col gap-1">
              <h1 className="font-display text-2xl font-semibold">{erro === "muitos_pedidos" ? "Muitas aberturas seguidas." : erro === "sem_conexao" || erro === "erro_interno" ? "Não foi possível abrir agora." : "Este link não está mais disponível."}</h1>
              <p className="text-sm text-muted-foreground">
                {erro === "muitos_pedidos" ? "Tente de novo em um minuto." : erro === "sem_conexao" || erro === "erro_interno" ? "Tente de novo em instantes." : "Peça um link novo a quem compartilhou o dashboard."}
              </p>
            </div>
          )}
        </header>

        {dados && semDado && <p className="rounded-xl border border-dashed border-brand-slate/60 bg-card/60 px-4 py-3 text-sm text-muted-foreground">Os números da Meta Ads ainda não chegaram. Volte mais tarde.</p>}
        {/* O dashboard ficou sem peça que a empresa leia, ou mudou depois do link: diz isso em vez de abrir em branco. */}
        {dados && !semDado && !dados.pecas.length && (
          <p className="rounded-xl border border-dashed border-brand-slate/60 bg-card/60 px-4 py-3 text-sm text-muted-foreground">Este dashboard não tem peças para mostrar agora. Peça um link novo a quem compartilhou.</p>
        )}
        {dados && !semDado && dados.leitura && (
          <Card className="gap-3" data-slot="leitura-do-link">
            <CardHeader>
              <CardTitle className="font-semibold">Leitura do período</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <p className="text-sm text-pretty">{dados.leitura.texto}</p>
              {dados.leitura.destaques.length > 0 && (
                <ul aria-label="Destaques" className="flex flex-wrap gap-2">
                  {dados.leitura.destaques.map((x) => (
                    <li key={x} className="rounded-md bg-muted px-2.5 py-1 text-xs">
                      {x}
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        )}
        {dados && !semDado && dados.ia?.ligada && <PerguntarNoLink token={token} restantes={dados.ia.restantes} />}
        {dados && !semDado && dados.pecas.length > 0 && <GradeDePecas pecas={dados.pecas} dados={dados.dados} moeda={dados.moeda} comparacao={ROTULO_DA_COMPARACAO.anterior} carregando={false} ate={dados.dadoAte?.dia ?? null} somenteLeitura />}
        {!dados && carregando && <Skeleton className="h-64 w-full" />}

        {dados && (
          <p className="text-xs text-muted-foreground">
            Compartilhado {dados.compartilhadoPor ? `por ${dados.compartilhadoPor} ` : ""}em {diaDoInstante(dados.em)}. Só leitura.
          </p>
        )}
      </div>
    </div>
  )
}

type Troca = { role: "user" | "assistant"; texto: string }

const ERRO_DA_PERGUNTA: Record<string, string> = {
  limite_do_link: "As perguntas deste link acabaram. Peça um link novo a quem compartilhou.",
  muitos_pedidos: "Muitas perguntas seguidas. Espere um minuto.",
  ia_sem_configuracao: "A IA de quem compartilhou não está ligada agora.",
  ia_limite_da_reserva: "A IA de quem compartilhou chegou ao limite do mês.",
  link_encerrado: "Este link não está mais disponível.",
  sem_permissao: "Este link não tem a conversa com a IA.",
}

/** O chat de quem recebe (PD-146): pergunta e resposta, com quantas perguntas restam no link. */
function PerguntarNoLink({ token, restantes: inicial }: { token: string; restantes: number }) {
  const [trocas, setTrocas] = useState<Troca[]>([])
  const [texto, setTexto] = useState("")
  const [restantes, setRestantes] = useState(inicial)
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const acabou = restantes <= 0

  const perguntar = async (pergunta: string) => {
    const q = pergunta.trim()
    if (!q || enviando || acabou) return
    setErro(null)
    setEnviando(true)
    const historico = trocas.slice(-6)
    setTrocas((t) => [...t, { role: "user", texto: q }])
    setTexto("")
    const r = await perguntarNoLink(token, q, historico)
    setEnviando(false)
    if (r.ok) {
      setTrocas((t) => [...t, { role: "assistant", texto: r.dados.resposta }])
      setRestantes(r.dados.restantes)
      return
    }
    if (r.erro === "limite_do_link") setRestantes(0)
    setErro(ERRO_DA_PERGUNTA[r.erro] ?? "Não deu para responder agora. Tente de novo.")
  }

  return (
    <Card className="gap-3" data-slot="perguntar-no-link">
      <CardHeader>
        <CardTitle className="font-semibold">Pergunte sobre este dashboard</CardTitle>
      </CardHeader>
      {/* A conversa na coluna de leitura (PD-161), alinhada ao título do cartão: na largura do dashboard, a linha ficava longa demais. */}
      <CardContent className="flex w-full max-w-[45rem] flex-col gap-3">
        {trocas.length > 0 && (
          <div className="flex flex-col gap-3" aria-live="polite">
            {trocas.map((t, i) => (
              <Message key={i} from={t.role}>
                <MessageContent>{t.role === "assistant" ? <MessageResponse>{t.texto}</MessageResponse> : t.texto}</MessageContent>
              </Message>
            ))}
            {enviando && <Shimmer className="text-sm">Lendo o dashboard…</Shimmer>}
          </div>
        )}
        {erro && (
          <p role="alert" className="text-sm text-destructive">
            {erro}
          </p>
        )}
        <CaixaDeConversa
          id="pergunta-do-link"
          valor={texto}
          onValor={setTexto}
          onEnviar={(m) => perguntar(m.text)}
          status={enviando ? "submitted" : "ready"}
          bloqueado={acabou}
          placeholder={acabou ? "As perguntas deste link acabaram." : "Ex.: o que mais pesou no resultado?"}
          rotulo="Pergunte sobre este dashboard"
          sugestoes={trocas.length || acabou ? [] : ["o que mais mudou no período?", "qual campanha puxou o resultado?"]}
          onSugestao={(s) => void perguntar(s)}
          sugestoesAbaixo
          rodape={acabou ? "Sem perguntas restantes neste link." : `${restantes} ${restantes === 1 ? "pergunta restante" : "perguntas restantes"} neste link. A IA responde só com o que o dashboard mostra.`}
        />
      </CardContent>
    </Card>
  )
}
