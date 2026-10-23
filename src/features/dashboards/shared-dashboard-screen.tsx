import { X } from "lucide-react"
import { m } from "motion/react"
import { useEffect, useState } from "react"
import { useParams } from "react-router"

import { Message, MessageContent, MessageResponse } from "@/components/ai-elements/message"
import { CaixaDeConversa } from "@/components/conversa/caixa-de-conversa"
import { BarrasDaMarca, SinalDeTrabalho } from "@/components/movimento/sinal-de-trabalho"
import { CURVA, DURACAO } from "@/components/movimento/tokens"
import { BolinhaDaIa, PAINEL_FLUTUANTE } from "@/components/shell/bolinha-da-ia"
import { BrandWordmark } from "@/components/shell/brand-mark"
import { CabecalhoDaPagina } from "@/components/shell/cabecalho-da-pagina"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { EsqueletoDeDashboard, GradeDePecas } from "@/features/dashboards/components/pecas"
import { FraseDoTopo } from "@/features/dashboards/components/topo"
import { diaDoInstante, resumoDoTopo, ROTULO_DA_COMPARACAO, textoDoDadoAte, type ResumoDoTopo } from "@/features/dashboards/textos"
import { perguntarNoLink, useDashboardCompartilhado } from "@/lib/conta/dashboards"
import { faixa } from "@/lib/conta/periodo"
import { usePersistentState } from "@/lib/persist"
import { cn } from "@/lib/utils"
import { TIPO } from "@/styles/tipo"

// 16.3 Dashboard compartilhado (PD-070 · PD-091 · PD-096 · contrato 16.3): fora da shell e sem login. O link abre o
// dashboard vivo (as peças de agora, o dado da última sincronização) no período móvel escolhido ao compartilhar. Link
// revogado, de empresa arquivada ou inválido: a mesma mensagem, sem dizer qual (quem tem o link não precisa saber). O
// link abre com a leitura curta do período (PD-146), montada do mesmo dado das peças; com "Compartilhar com acesso à IA",
// quem recebe pergunta sobre o dashboard e a IA do dono do link responde, até o limite de perguntas do link.
//
// Passada visual (PD-162 · PD-163 · PD-170): a mesma pele do dashboard da plataforma. Barra de cima com o logotipo, o
// h1 com a frase de dado (os números rolam), a leitura do período, as peças (o dado se move: o gráfico desenha, o número
// rola), a conversa pela bolinha do canto (PD-208) e o rodapé "Feito com The Growth".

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

const LACUNA = "rounded-xl border border-dashed border-brand-slate/60 bg-card/60 px-4 py-3 text-sm text-ink-2"

export function SharedDashboardScreen() {
  const { token = "" } = useParams()
  const { dados, erro, carregando } = useDashboardCompartilhado(token || null)
  useSemIndice(dados?.titulo ?? null)
  const dadoAte = textoDoDadoAte(dados?.dadoAte ?? null)
  const semDado = dados && dados.fonte.estado !== "pronto"
  const resumo = dados && !semDado ? resumoDoTopo(dados.pecas, dados.dados, dados.moeda) : null
  const abrindo = !dados && (carregando || (!erro && !!token))

  return (
    <div className="flex min-h-dvh flex-col bg-canvas">
      <header className="border-b bg-card">
        <div className="mx-auto flex h-14 w-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-8">
          <BrandWordmark className="h-5 w-auto" />
          {dados && <span className="text-xs text-muted-foreground">Só leitura</span>}
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 px-4 py-8 sm:px-8">
        {dados ? (
          <CabecalhoDaPagina
            titulo={dados.titulo}
            resumo={
              <>
                {resumo && <FraseDoTopo resumo={resumo} comparacao={ROTULO_DA_COMPARACAO.anterior} />}
                <span className={cn("block text-[13px]/[18px]", resumo && "mt-1")}>
                  {dados.empresa} · {dados.periodo.rotulo} ({faixa(dados.periodo.de, dados.periodo.ate)})
                </span>
                {dadoAte && <span className="block text-xs text-muted-foreground">Meta Ads, {dadoAte}</span>}
              </>
            }
          />
        ) : abrindo ? (
          <div className="flex flex-col gap-6" aria-busy aria-label="Abrindo o dashboard">
            <div className="flex flex-col gap-2.5">
              <Skeleton className="h-8 w-64" />
              <Skeleton className="h-4 w-full max-w-md" />
              <Skeleton className="h-3 w-72" />
            </div>
            <EsqueletoDeDashboard />
          </div>
        ) : (
          <LinkEncerrado erro={erro} />
        )}

        {dados && semDado && <p className={LACUNA}>Os números da Meta Ads ainda não chegaram. Volte mais tarde.</p>}
        {/* O dashboard ficou sem peça que a empresa leia, ou mudou depois do link: diz isso em vez de abrir em branco. */}
        {dados && !semDado && !dados.pecas.length && <p className={LACUNA}>Este dashboard não tem peças para mostrar agora. Peça um link novo a quem compartilhou.</p>}
        {dados && !semDado && dados.leitura && <LeituraDoPeriodo texto={dados.leitura.texto} destaques={dados.leitura.destaques} />}
        {dados && !semDado && dados.pecas.length > 0 && <GradeDePecas pecas={dados.pecas} dados={dados.dados} moeda={dados.moeda} comparacao={ROTULO_DA_COMPARACAO.anterior} carregando={false} ate={dados.dadoAte?.dia ?? null} somenteLeitura />}
        {dados && !semDado && dados.ia?.ligada && <PerguntarNoLink token={token} restantes={dados.ia.restantes} destaque={resumo?.destaque ?? null} />}
      </main>

      <footer className="border-t">
        <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-5 sm:px-8">
          <span className="flex items-center gap-2 text-xs text-muted-foreground">
            Feito com
            <BrandWordmark className="h-4 w-auto" />
          </span>
          {dados && (
            <p className="text-xs text-muted-foreground">
              Compartilhado {dados.compartilhadoPor ? `por ${dados.compartilhadoPor} ` : ""}em {diaDoInstante(dados.em)}. Só leitura.
            </p>
          )}
        </div>
      </footer>
    </div>
  )
}

/** Link revogado, inválido ou de empresa arquivada (a mesma mensagem), muitas aberturas ou falha: o vazio com as barras. */
function LinkEncerrado({ erro }: { erro: string | null }) {
  const muitos = erro === "muitos_pedidos"
  const falha = erro === "sem_conexao" || erro === "erro_interno"
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 py-16 text-center">
      <BarrasDaMarca modo="parado" className="size-10" />
      <h1 className="text-base/6 font-semibold text-balance">{muitos ? "Muitas aberturas seguidas." : falha ? "Não foi possível abrir agora." : "Este link não está mais disponível."}</h1>
      <p className="max-w-[48ch] text-sm text-muted-foreground">{muitos ? "Tente de novo em um minuto." : falha ? "Tente de novo em instantes." : "Peça um link novo a quem compartilhou o dashboard."}</p>
    </div>
  )
}

/** A leitura curta do período (PD-146): montada no servidor do mesmo dado das peças, sem IA. */
function LeituraDoPeriodo({ texto, destaques }: { texto: string; destaques: string[] }) {
  return (
    <m.section
      aria-labelledby="leitura-do-periodo"
      data-slot="leitura-do-link"
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: DURACAO.enfase, ease: CURVA.chegada }}
      className="flex flex-col gap-3 rounded-xl bg-card p-5 shadow-e1"
    >
      <h2 id="leitura-do-periodo" className={TIPO.tituloDoCartao}>
        Leitura do período
      </h2>
      <p className="max-w-[72ch] text-[15px]/6 text-pretty">{texto}</p>
      {destaques.length > 0 && (
        <ul aria-label="Destaques" className="flex flex-wrap gap-2">
          {destaques.map((x) => (
            <li key={x} className="rounded-md bg-muted px-2.5 py-1 text-[13px]/[18px] text-ink-2">
              {x}
            </li>
          ))}
        </ul>
      )}
    </m.section>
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

/**
 * O chat de quem recebe (PD-146), pela bolinha do canto (PD-208), como na plataforma: o painel flutua por cima do
 * dashboard (no celular, a tela inteira), com quantas perguntas restam no link. Fechar não perde a conversa.
 * Quem recebe o link não sabe que a bolinha conversa: o balão da IA convida (contrato 16.3, 23/10) até a pessoa abrir a
 * conversa ou fechar o balão, e não volta neste navegador. Ele chega com a métrica que mais mudou (a mesma do h1) e
 * oferece explicar: tocar abre a conversa com a pergunta escrita na caixa, e só o Enter a envia (a pergunta conta no
 * limite do link). Sem mudança que conte, o convite geral.
 */
function PerguntarNoLink({ token, restantes: inicial, destaque }: { token: string; restantes: number; destaque: ResumoDoTopo["destaque"] }) {
  const [trocas, setTrocas] = useState<Troca[]>([])
  const [texto, setTexto] = useState("")
  const [restantes, setRestantes] = useState(inicial)
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [aberto, setAberto] = useState(false)
  const [convidar, setConvidar] = usePersistentState("convite-da-ia-no-link", true, "pessoa")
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

  const mudanca = destaque && destaque.tom !== "neutral" ? { ...destaque, palavra: destaque.texto.startsWith("+") ? "alta" : "queda", numero: destaque.texto.slice(1) } : null
  const abrir = (pergunta?: string) => {
    setConvidar(false)
    setAberto(true)
    if (pergunta) setTexto(pergunta)
  }

  if (!aberto)
    return (
      <BolinhaDaIa
        rotulo="Perguntar à IA sobre este dashboard"
        trabalhando={enviando}
        convite={
          !convidar || acabou ? undefined : mudanca ? (
            <>
              <span className="font-medium">
                {mudanca.rotulo} com {mudanca.palavra} de <span className={mudanca.tom === "bad" ? "text-bad" : "text-good"}>{mudanca.numero}</span> no período
              </span>
              <span className="text-ink-2">Quer que eu explique o que aconteceu?</span>
            </>
          ) : (
            <>
              <span className="font-medium">Quer entender estes números?</span>
              <span className="text-ink-2">Me pergunte o que quiser sobre este dashboard.</span>
            </>
          )
        }
        onAceitarConvite={() => abrir(mudanca ? `O que explica a ${mudanca.palavra} de ${mudanca.numero} em ${mudanca.rotulo}?` : undefined)}
        onDispensarConvite={() => setConvidar(false)}
        onClick={() => abrir()}
      />
    )

  return (
    <aside aria-labelledby="pergunte-sobre-o-dashboard" data-slot="perguntar-no-link" className={PAINEL_FLUTUANTE}>
      <div className="flex h-12 shrink-0 items-center justify-between border-b px-4">
        <h2 id="pergunte-sobre-o-dashboard" className="text-sm font-semibold">
          Pergunte sobre este dashboard
        </h2>
        <Button variant="ghost" size="icon-sm" onClick={() => setAberto(false)} aria-label="Fechar">
          <X />
        </Button>
      </div>
      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 py-4" aria-live="polite">
        {trocas.length === 0 && <p className="text-sm text-muted-foreground">A IA responde só com o que este dashboard mostra, no período do link.</p>}
        {trocas.map((t, i) => (
          <m.div key={i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2, ease: CURVA.chegada }}>
            <Message from={t.role}>
              <MessageContent className={t.role === "assistant" ? TIPO.conversa : undefined}>{t.role === "assistant" ? <MessageResponse>{t.texto}</MessageResponse> : t.texto}</MessageContent>
            </Message>
          </m.div>
        ))}
        {enviando && <SinalDeTrabalho fase="Lendo o dashboard…" />}
      </div>
      <div className="flex shrink-0 flex-col gap-2 border-t px-4 py-3">
      {erro && (
        <p role="alert" className="text-xs text-bad">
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
        sugestoes={trocas.length || acabou ? [] : ["O que mais mudou no período?", "Qual campanha puxou o resultado?"]}
        onSugestao={(s) => void perguntar(s)}
        sugestoesAbaixo
        rodape={acabou ? "Sem perguntas restantes neste link." : `${restantes} ${restantes === 1 ? "pergunta restante" : "perguntas restantes"} neste link.`}
        autoFoco
      />
      </div>
    </aside>
  )
}
