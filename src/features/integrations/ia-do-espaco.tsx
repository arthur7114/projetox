import { useState, type FormEvent, type ReactNode } from "react"
import { Link } from "react-router"

import { StatusBadge } from "@/components/domain/status-badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { diaDoInstante } from "@/features/integrations/conexoes-dados"
import { GrupoDeFontes } from "@/features/integrations/grupo-de-fontes"
import { GRADE_DE_CARTOES } from "@/features/integrations/lista"
import { LogoDaFonte, LogoDaTheGrowth } from "@/features/integrations/logo-da-fonte"
import {
  colarChaveDaIa,
  colarChaveDireta,
  conectarOpenRouter,
  desconectarChaveDireta,
  desconectarIa,
  escolherModeloDaIa,
  nomeDoModelo,
  type IaDoEspaco,
  type ProvedorDireto,
} from "@/lib/conta/ia"
import type { EspacoDaPessoa } from "@/lib/conta/tipos"
import { cn } from "@/lib/utils"
import { TIPO } from "@/styles/tipo"

// Integrações › Inteligência artificial (PD-088 · PD-130 · PD-131): a IA do espaço roda pela chave da própria pessoa. Três
// jeitos, como fontes (PD-043): a chave da Anthropic (modelos Claude), a da OpenAI (modelos GPT) e o OpenRouter (todos os
// modelos da lista, pelo login ou pela chave colada). Sem nenhuma, a IA usa a reserva da The Growth até um limite por mês.
// Valem para todas as empresas do espaço. Conectar, colar, desconectar e trocar o modelo são de quem gerencia o espaço.
// A última linha leva ao conector MCP, para usar a The Growth dentro do Claude ou do ChatGPT (PD-132).

/** Valor do Select para "Padrão da plataforma" (no servidor, `modelo: null`). */
const PADRAO = "padrao"

type Provedor = "openrouter" | ProvedorDireto

/** `a`: o artigo do nome ("a Anthropic", "o OpenRouter"); `da`: com a preposição ("da Anthropic", "do OpenRouter"). */
const SOBRE: Record<Provedor, { nome: string; a: string; da: string; onde: string; url: string; modelos: string }> = {
  anthropic: { nome: "Anthropic", a: "a", da: "da", onde: "console.anthropic.com", url: "https://console.anthropic.com/settings/keys", modelos: "Modelos Claude" },
  openai: { nome: "OpenAI", a: "a", da: "da", onde: "platform.openai.com", url: "https://platform.openai.com/api-keys", modelos: "Modelos GPT" },
  openrouter: { nome: "OpenRouter", a: "o", da: "do", onde: "openrouter.ai/keys", url: "https://openrouter.ai/keys", modelos: "Todos os modelos da lista" },
}
const maiuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1)

const erroDaChave = (p: Provedor, erro: string) =>
  ({
    chave_invalida: `${maiuscula(SOBRE[p].a)} ${SOBRE[p].nome} não aceitou esta chave. Confira e cole de novo.`,
    ia_indisponivel: `${maiuscula(SOBRE[p].a)} ${SOBRE[p].nome} não respondeu agora. Tente de novo em instantes.`,
    dados_invalidos: `A chave parece incompleta. Copie de novo em ${SOBRE[p].onde}.`,
    sem_permissao: "Só quem gerencia o espaço conecta a IA.",
    ia_sem_configuracao: "O servidor ainda não está configurado para guardar a chave do espaço.",
  })[erro] ?? "Não foi possível salvar a chave agora. Tente de novo."

const dolares = (n: number) => `US$${String.fromCharCode(160)}${n.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

type Estado = { linha: string; detalhe: string; status: "Ativa" | "Erro" | "Desconectada" }

/** A linha do OpenRouter: a conta do espaço, a chave ilegível ou nada. */
function estadoDoOpenRouter(d: IaDoEspaco): Estado {
  if (d.chave) {
    const dia = diaDoInstante(d.chave.em)
    const quem = d.chave.por ? `, por ${d.chave.por}` : ""
    const como = d.chave.origem === "colada" ? `Chave colada em ${dia}${quem}` : `Desde ${dia}${quem}`
    // Guardada mas sem responder: ou a chave direta do modelo responde antes, ou o servidor não consegue ler a chave.
    if (d.origem === "espaco") return { linha: "Conectado com a conta do espaço", detalhe: como, status: "Ativa" }
    if (d.origem === "anthropic" || d.origem === "openai") return { linha: "Conectado", detalhe: `${como}. Agora responde a chave da ${SOBRE[d.origem].nome}.`, status: "Ativa" }
    return { linha: "A chave do espaço não pôde ser lida", detalhe: "Conecte de novo.", status: "Erro" }
  }
  return { linha: "Não conectado", detalhe: SOBRE.openrouter.modelos, status: "Desconectada" }
}

/** Quem paga agora, em uma frase (o rodapé do grupo). */
function quemPaga(d: IaDoEspaco): string {
  const modelo = nomeDoModelo(d, d.modelo)
  if (d.origem === "anthropic" || d.origem === "openai") return `Responde agora: ${modelo}, pela chave da ${SOBRE[d.origem].nome} do espaço.`
  if (d.origem === "espaco") return `Responde agora: ${modelo}, pelo OpenRouter do espaço.`
  if (d.origem === "plataforma")
    return `Responde agora: ${modelo}, pela reserva da The Growth (${dolares(d.reserva.usadoUsd)} de ${dolares(d.reserva.limiteUsd)} usados este mês). Conecte a sua chave para não depender dela.`
  if (d.motivo === "ia_limite_da_reserva") return `A reserva da The Growth acabou este mês (${dolares(d.reserva.limiteUsd)}). Conecte a sua chave para a IA voltar a responder.`
  return "A IA não responde até uma chave ser conectada."
}

/** O que acontece ao tirar uma chave: outra chave do espaço assume, ou a reserva da plataforma, ou a IA para. */
function depoisDeDesconectar(d: IaDoEspaco, p: Provedor): string {
  const outras = [...d.diretas.map((k) => k.provedor), ...(d.chave ? (["openrouter"] as const) : [])].filter((x) => x !== p)
  if (outras.length) return `A IA passa a usar a chave ${SOBRE[outras[0]].da} ${SOBRE[outras[0]].nome}, em todas as empresas do espaço.`
  if (d.plataforma) return `A IA passa a usar a reserva da The Growth, até ${dolares(d.reserva.limiteUsd)} por mês, em todas as empresas do espaço.`
  return "A IA para de responder em todas as empresas do espaço até uma nova conexão."
}

/** Quem responde agora, para o logotipo do cartão do modelo. */
function quemResponde(d: IaDoEspaco): string | null {
  if (d.origem === "espaco") return "OpenRouter"
  if (d.origem === "anthropic") return "Anthropic"
  if (d.origem === "openai") return "OpenAI"
  return null
}

/** Um cartão de fornecedor: logotipo, nome, estado, o detalhe e as ações no rodapé. */
function CartaoDoFornecedor({ id, nome, linha, detalhe, status, acoes }: { id: Provedor; nome: string; linha: string; detalhe: string; status: Estado["status"]; acoes: ReactNode }) {
  const desligado = status === "Desconectada"
  return (
    <li data-fonte={id} className="h-full">
      <Card size="sm" className="h-full gap-0 py-0 shadow-e1 ring-0">
        <div className="flex flex-1 flex-col gap-3 p-4">
          <div className="flex items-start gap-3">
            <LogoDaFonte nome={nome} />
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <div className="flex items-baseline justify-between gap-3">
                <h3 className={cn(TIPO.tituloDoCartao, "truncate")}>{nome}</h3>
                <StatusBadge status={status} className="shrink-0" />
              </div>
              <span className={cn(TIPO.secundario, desligado ? "text-muted-foreground" : "font-medium")}>{linha}</span>
            </div>
          </div>
          <span className={cn(TIPO.meta, "break-words text-muted-foreground")}>{detalhe}</span>
        </div>
        {acoes && <div className="mt-auto flex flex-wrap items-center gap-1.5 border-t border-border/70 px-4 py-3">{acoes}</div>}
      </Card>
    </li>
  )
}

export function GrupoDaIa({ espaco, dados, erro, recarregar, avisar }: { espaco: EspacoDaPessoa; dados: IaDoEspaco | null; erro: string | null; recarregar: () => Promise<void>; avisar: (texto: string) => void }) {
  const [colando, setColando] = useState<Provedor | null>(null)
  const [desconectando, setDesconectando] = useState<Provedor | null>(null)
  const [abrindo, setAbrindo] = useState(false)
  const [ocupado, setOcupado] = useState(false)
  // O modelo escolhido aparece na hora, enquanto o servidor grava.
  const [modeloPendente, setModeloPendente] = useState<string | null>(null)

  const conectar = async () => {
    setAbrindo(true)
    const r = await conectarOpenRouter(espaco.id)
    if (r.ok) {
      window.location.assign(r.dados.url)
      return
    }
    setAbrindo(false)
    avisar(r.erro === "ia_sem_configuracao" ? "O servidor ainda não está configurado para conectar o OpenRouter." : "Não foi possível abrir o login do OpenRouter agora. Tente de novo.")
  }

  const desconectar = async (p: Provedor) => {
    setDesconectando(null)
    setOcupado(true)
    const r = p === "openrouter" ? await desconectarIa(espaco.id) : await desconectarChaveDireta(espaco.id, p)
    await recarregar()
    setOcupado(false)
    avisar(r.ok ? `${SOBRE[p].nome} desconectado do espaço.` : "Não foi possível desconectar agora. Tente de novo.")
  }

  const escolher = async (valor: string) => {
    if (!dados) return
    const modelo = valor === PADRAO ? null : valor
    if (modelo === dados.escolhido) return
    setModeloPendente(valor)
    const r = await escolherModeloDaIa(espaco.id, modelo)
    await recarregar()
    setModeloPendente(null)
    avisar(r.ok ? `A IA do espaço passa a responder com ${nomeDoModelo(dados, modelo ?? dados.padrao)}.` : "Não foi possível trocar o modelo agora. Tente de novo.")
  }

  const descricao = `A IA roda pela sua chave, em todas as empresas do espaço ${espaco.nome}: Perguntar à IA, Agentes, Dashboards, Relatórios e o dossiê da empresa.`

  if (!dados)
    return (
      <GrupoDeFontes id="ia" titulo="Inteligência artificial" descricao={descricao}>
        <ul className={GRADE_DE_CARTOES}>
          <li data-fonte="modelo" className="col-span-full">
            <Card size="sm" className="shadow-e1 ring-0">
              <div className="flex flex-col gap-3 px-4" aria-busy={!erro}>
                {erro ? (
                  <span className={cn(TIPO.corpo, "flex flex-wrap items-center gap-2 text-muted-foreground")}>
                    Não foi possível ler a IA do espaço agora.
                    <Button variant="outline" size="xs" onClick={() => void recarregar()}>
                      Tentar de novo
                    </Button>
                  </span>
                ) : (
                  <>
                    <Skeleton className="h-3.5 w-28" />
                    <div className="flex items-center gap-3">
                      <Skeleton className="size-10 rounded-lg" />
                      <Skeleton className="h-5 w-48" />
                    </div>
                  </>
                )}
              </div>
            </Card>
          </li>
        </ul>
      </GrupoDeFontes>
    )

  const or = estadoDoOpenRouter(dados)
  const valor = modeloPendente ?? dados.escolhido ?? PADRAO
  const idDoValor = valor === PADRAO ? dados.padrao : valor
  const semImagem = dados.modelos.find((m) => m.id === idDoValor)?.imagem === false
  const podeMexer = dados.gerencia && dados.podeConectar
  const responde = quemResponde(dados)

  return (
    <GrupoDeFontes id="ia" titulo="Inteligência artificial" descricao={descricao}>
      <ul className={GRADE_DE_CARTOES}>
        {/* O modelo vale para o espaço todo; quem não gerencia só vê qual é. */}
        <li data-fonte="modelo" className="col-span-full">
          <Card size="sm" className="gap-0 py-0 shadow-e1 ring-0">
            <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex min-w-0 items-center gap-3">
                {responde ? <LogoDaFonte nome={responde} /> : dados.ligada ? <LogoDaTheGrowth /> : null}
                <div className="flex min-w-0 flex-col gap-0.5">
                  <span className={cn(TIPO.meta, "text-muted-foreground")}>{dados.ligada ? "Modelo que responde agora" : "IA desligada"}</span>
                  <span className={cn(TIPO.secao, !dados.ligada && "text-muted-foreground")}>{nomeDoModelo(dados, dados.modelo)}</span>
                </div>
              </div>
              {dados.gerencia ? (
                <Select value={valor} onValueChange={(v) => void escolher(String(v ?? PADRAO))} disabled={modeloPendente !== null}>
                  <SelectTrigger id="modelo-da-ia" className="w-full sm:w-80" aria-label="Modelo da IA">
                    <SelectValue>{valor === PADRAO ? `Padrão da plataforma (${nomeDoModelo(dados, dados.padrao)})` : nomeDoModelo(dados, valor)}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={PADRAO}>
                      <span className="flex flex-col whitespace-normal">
                        <span>Padrão da plataforma</span>
                        <span className="text-xs text-muted-foreground">{nomeDoModelo(dados, dados.padrao)}</span>
                      </span>
                    </SelectItem>
                    {dados.modelos.map((m) => (
                      <SelectItem key={m.id} value={m.id}>
                        <span className="flex flex-col whitespace-normal">
                          <span>{m.nome}</span>
                          <span className="text-xs text-muted-foreground">
                            {m.provedor ? `Chave da ${SOBRE[m.provedor].nome} ou OpenRouter` : "Só pelo OpenRouter"} · {m.imagem ? "lê imagem" : "não lê imagem"}
                          </span>
                          <span className="text-xs text-muted-foreground">{m.nota}</span>
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <span className={cn(TIPO.secundario, "text-muted-foreground sm:text-right")}>
                  {dados.escolhido ? "Escolhido por quem gerencia o espaço." : "Padrão da plataforma. Quem gerencia o espaço escolhe o modelo."}
                </span>
              )}
            </div>
            <div className="flex flex-col gap-1 border-t border-border/70 bg-muted/40 px-4 py-3">
              <span className={cn(TIPO.secundario, dados.ligada ? "text-ink-2" : "text-foreground")}>
                {quemPaga(dados)}
                {semImagem && " Este modelo não lê imagem: o Perguntar à IA não aceita print."}
              </span>
              {dados.gerencia && !dados.podeConectar && <span className={cn(TIPO.meta, "text-muted-foreground")}>Para guardar a chave do espaço, falta a chave de cifrar no servidor (CHAVE_DOS_TOKENS).</span>}
            </div>
          </Card>
        </li>

        {(["anthropic", "openai"] as const).map((p) => {
          const guardada = dados.diretas.find((k) => k.provedor === p)
          const respondendo = dados.origem === p
          return (
            <CartaoDoFornecedor
              key={p}
              id={p}
              nome={SOBRE[p].nome}
              linha={guardada ? (respondendo ? "Respondendo agora" : "Chave guardada") : "Não conectado"}
              detalhe={guardada ? `Chave terminada em ${guardada.final ?? "…"}, colada em ${diaDoInstante(guardada.em)}${guardada.por ? `, por ${guardada.por}` : ""}` : SOBRE[p].modelos}
              status={guardada ? "Ativa" : "Desconectada"}
              acoes={
                <>
                  {!dados.gerencia && !guardada && <span className={cn(TIPO.meta, "text-muted-foreground")}>Quem gerencia o espaço conecta</span>}
                  {podeMexer && (
                    <Button size="xs" variant={guardada || dados.ligada ? "outline" : "default"} onClick={() => setColando(p)}>
                      {guardada ? "Trocar chave" : "Colar chave"}
                    </Button>
                  )}
                  {dados.gerencia && guardada && (
                    <Button size="xs" variant="ghost" onClick={() => setDesconectando(p)} disabled={ocupado} aria-label={`Desconectar ${SOBRE[p].a} ${SOBRE[p].nome}`}>
                      Desconectar
                    </Button>
                  )}
                </>
              }
            />
          )
        })}

        <CartaoDoFornecedor
          id="openrouter"
          nome="OpenRouter"
          linha={or.linha}
          detalhe={or.detalhe}
          status={or.status}
          acoes={
            <>
              {!dados.gerencia && !dados.chave && <span className={cn(TIPO.meta, "text-muted-foreground")}>Quem gerencia o espaço conecta</span>}
              {podeMexer && !dados.chave && (
                <>
                  <Button size="xs" variant={dados.ligada ? "outline" : "default"} onClick={() => void conectar()} disabled={abrindo}>
                    {abrindo ? "Abrindo o OpenRouter…" : "Conectar com o OpenRouter"}
                  </Button>
                  <Button size="xs" variant="ghost" onClick={() => setColando("openrouter")}>
                    Colar chave
                  </Button>
                </>
              )}
              {podeMexer && dados.chave && (
                <Button size="xs" variant="outline" onClick={() => setColando("openrouter")}>
                  Trocar chave
                </Button>
              )}
              {dados.gerencia && dados.chave && (
                <Button size="xs" variant="ghost" onClick={() => setDesconectando("openrouter")} disabled={ocupado} aria-label="Desconectar o OpenRouter">
                  Desconectar
                </Button>
              )}
            </>
          }
        />

        <li data-fonte="conector" className="col-span-full">
          <Card size="sm" className="shadow-e1 ring-0">
            <div className="flex flex-col gap-3 px-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex min-w-0 items-center gap-3">
                <LogoDaTheGrowth />
                <div className="flex min-w-0 flex-col gap-0.5">
                  <h3 className={TIPO.tituloDoCartao}>Claude e ChatGPT</h3>
                  <span className={cn(TIPO.secundario, "text-muted-foreground")}>Use a sua assinatura do Claude ou do ChatGPT para perguntar sobre os dados da The Growth, pelo conector.</span>
                </div>
              </div>
              <Link to="/conectar-ia" className={cn(buttonVariants({ variant: "outline", size: "sm" }), "shrink-0 self-start sm:self-auto")}>
                Ver como conectar
              </Link>
            </div>
          </Card>
        </li>
      </ul>

      {colando && (
        <ColarChaveDialog
          espaco={espaco.id}
          provedor={colando}
          trocar={colando === "openrouter" ? !!dados.chave : dados.diretas.some((k) => k.provedor === colando)}
          onClose={() => setColando(null)}
          onSalva={() => {
            const p = colando
            setColando(null)
            void recarregar()
            avisar(`Chave ${SOBRE[p].da} ${SOBRE[p].nome} salva.`)
          }}
        />
      )}

      <Dialog open={desconectando !== null} onOpenChange={(v) => !v && setDesconectando(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{desconectando ? `Desconectar ${SOBRE[desconectando].a} ${SOBRE[desconectando].nome}?` : "Desconectar?"}</DialogTitle>
            <DialogDescription>{desconectando ? depoisDeDesconectar(dados, desconectando) : ""}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setDesconectando(null)}>
              Cancelar
            </Button>
            <Button variant="destructive" onClick={() => desconectando && void desconectar(desconectando)}>
              Desconectar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </GrupoDeFontes>
  )
}

/** Colar uma chave criada no fornecedor: o servidor confere antes de guardar, cifrada; ela não volta para o navegador. */
function ColarChaveDialog({ espaco, provedor, trocar, onClose, onSalva }: { espaco: string; provedor: Provedor; trocar: boolean; onClose: () => void; onSalva: () => void }) {
  const [chave, setChave] = useState("")
  const [erro, setErro] = useState<string | null>(null)
  const [salvando, setSalvando] = useState(false)
  const sobre = SOBRE[provedor]
  const id = `chave-${provedor}`

  const salvar = async (ev: FormEvent) => {
    ev.preventDefault()
    const valor = chave.trim()
    if (!valor || salvando) return
    setSalvando(true)
    setErro(null)
    const r = provedor === "openrouter" ? await colarChaveDaIa(espaco, valor) : await colarChaveDireta(espaco, provedor, valor)
    setSalvando(false)
    if (!r.ok) {
      setErro(erroDaChave(provedor, r.erro))
      return
    }
    onSalva()
  }

  return (
    <Dialog open onOpenChange={(v) => { if (!v && !salvando) onClose() }}>
      <DialogContent className="sm:max-w-md">
        <form onSubmit={(ev) => void salvar(ev)} className="contents">
          <DialogHeader>
            <DialogTitle>{trocar ? `Trocar a chave ${sobre.da} ${sobre.nome}` : `Colar chave ${sobre.da} ${sobre.nome}`}</DialogTitle>
            <DialogDescription>
              Crie uma chave em{" "}
              <a href={sobre.url} target="_blank" rel="noreferrer" className="text-link">
                {sobre.onde}
              </a>{" "}
              e cole aqui. Ela fica guardada cifrada, vale para todas as empresas do espaço e o uso é cobrado na sua conta {sobre.da} {sobre.nome}.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-2">
            <Label htmlFor={id}>Chave</Label>
            <Input
              id={id}
              type="password"
              autoComplete="off"
              spellCheck={false}
              autoFocus
              value={chave}
              onChange={(ev) => setChave(ev.target.value)}
              aria-invalid={erro ? true : undefined}
              aria-describedby={erro ? `${id}-erro` : undefined}
            />
            {erro && (
              <p id={`${id}-erro`} role="alert" className="text-sm text-destructive">
                {erro}
              </p>
            )}
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={onClose} disabled={salvando}>
              Cancelar
            </Button>
            <Button type="submit" disabled={!chave.trim() || salvando}>
              {salvando ? "Conferindo a chave…" : "Salvar chave"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
