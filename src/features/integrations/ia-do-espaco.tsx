import { useState, type FormEvent } from "react"

import { StatusBadge } from "@/components/domain/status-badge"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { diaDoInstante } from "@/features/integrations/conexoes-dados"
import { GrupoDeFontes } from "@/features/integrations/grupo-de-fontes"
import { LINHA } from "@/features/integrations/lista"
import { colarChaveDaIa, conectarOpenRouter, desconectarIa, escolherModeloDaIa, nomeDoModelo, type IaDoEspaco } from "@/lib/conta/ia"
import type { EspacoDaPessoa } from "@/lib/conta/tipos"

// Integrações › Inteligência artificial (PD-088): o OpenRouter do espaço, como uma fonte (PD-043). A chave é do espaço
// e vale para todas as empresas dele: entra pelo login no OpenRouter ou colada. Sem ela, a IA usa a chave da plataforma,
// quando o deploy tem; sem nenhuma, a IA fica desligada. O modelo sai de uma lista curta, e o custo em créditos é o
// mesmo em qualquer um (PD-057). Conectar, colar, desconectar e trocar o modelo são de quem gerencia o espaço.

/** Valor do Select para "Padrão da plataforma" (no servidor, `modelo: null`). */
const PADRAO = "padrao"

const ERRO_DA_CHAVE: Record<string, string> = {
  chave_invalida: "O OpenRouter não aceitou esta chave. Confira e cole de novo.",
  ia_indisponivel: "O OpenRouter não respondeu agora. Tente de novo em instantes.",
  dados_invalidos: "A chave parece incompleta. Copie de novo no OpenRouter.",
  sem_permissao: "Só quem gerencia o espaço conecta a IA.",
  ia_sem_configuracao: "O servidor ainda não está configurado para guardar a chave do espaço.",
}

type Estado = { linha: string; detalhe: string; status: "Ativa" | "Erro" | "Desconectada" }

/** O que a linha diz no lugar do frescor de uma fonte: de onde vem a chave que responde agora. */
function estadoDe(d: IaDoEspaco): Estado {
  if (d.chave && d.origem === "espaco") {
    const dia = diaDoInstante(d.chave.em)
    const quem = d.chave.por ? ` · por ${d.chave.por}` : ""
    return { linha: "Conectado com a conta do espaço", detalhe: d.chave.origem === "colada" ? `Chave colada em ${dia}${quem}` : `Desde ${dia}${quem}`, status: "Ativa" }
  }
  // Chave guardada que o servidor não consegue ler (a chave de cifrar mudou, por exemplo).
  if (d.chave)
    return {
      linha: "A chave do espaço não pôde ser lida",
      detalhe: d.origem === "plataforma" ? "Enquanto isso, a IA usa a chave da plataforma. Conecte de novo." : "A IA não responde até uma nova conexão.",
      status: "Erro",
    }
  if (d.origem === "plataforma") return { linha: "Usando a chave da plataforma", detalhe: "A IA responde pela conta da The Growth.", status: "Ativa" }
  return { linha: "Não conectado", detalhe: "A IA não responde até o OpenRouter ser conectado.", status: "Desconectada" }
}

export function GrupoDaIa({ espaco, dados, erro, recarregar, avisar }: { espaco: EspacoDaPessoa; dados: IaDoEspaco | null; erro: string | null; recarregar: () => Promise<void>; avisar: (texto: string) => void }) {
  const [colando, setColando] = useState(false)
  const [desconectando, setDesconectando] = useState(false)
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

  const desconectar = async () => {
    setDesconectando(false)
    setOcupado(true)
    const r = await desconectarIa(espaco.id)
    await recarregar()
    setOcupado(false)
    avisar(r.ok ? "OpenRouter desconectado do espaço." : "Não foi possível desconectar agora. Tente de novo.")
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

  const descricao = `Responde no Perguntar à IA, no Marketing OS e nos Dashboards, em todas as empresas do espaço ${espaco.nome}.`

  if (!dados)
    return (
      <GrupoDeFontes id="ia" titulo="Inteligência artificial" descricao={descricao}>
        <li className={LINHA}>
          <span className="font-medium">OpenRouter</span>
          {erro ? (
            <span className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground sm:col-span-3">
              Não foi possível ler a IA do espaço agora.
              <Button variant="ghost" size="xs" onClick={() => void recarregar()}>
                Tentar de novo
              </Button>
            </span>
          ) : (
            <Skeleton className="h-4 w-48" />
          )}
        </li>
      </GrupoDeFontes>
    )

  const e = estadoDe(dados)
  const propria = Boolean(dados.chave && dados.origem === "espaco")
  const valor = modeloPendente ?? dados.escolhido ?? PADRAO
  const idDoValor = valor === PADRAO ? dados.padrao : valor
  const semImagem = dados.modelos.find((m) => m.id === idDoValor)?.imagem === false

  return (
    <GrupoDeFontes id="ia" titulo="Inteligência artificial" descricao={descricao}>
      <li className={LINHA} data-fonte="openrouter">
        <span className="font-medium">OpenRouter</span>
        <span className="flex min-w-0 flex-col text-xs">
          <span className={e.status === "Desconectada" ? "text-muted-foreground" : undefined}>{e.linha}</span>
          <span className="break-words text-muted-foreground">{e.detalhe}</span>
          {dados.gerencia && !dados.podeConectar && <span className="text-muted-foreground">Para conectar a conta do espaço, falta configurar o servidor (chave secreta do Supabase e chave de cifrar).</span>}
        </span>
        <span>
          <StatusBadge status={e.status} />
        </span>
        <span className="flex flex-wrap gap-1.5 justify-self-start sm:justify-self-end">
          {!dados.gerencia && !propria && <span className="text-xs text-muted-foreground">Quem gerencia o espaço conecta</span>}
          {dados.gerencia && dados.podeConectar && !propria && (
            <>
              <Button size="xs" variant={dados.ligada ? "outline" : "default"} onClick={() => void conectar()} disabled={abrindo}>
                {abrindo ? "Abrindo o OpenRouter…" : "Conectar com o OpenRouter"}
              </Button>
              <Button size="xs" variant="ghost" onClick={() => setColando(true)}>
                Colar chave
              </Button>
            </>
          )}
          {dados.gerencia && dados.podeConectar && propria && (
            <Button size="xs" variant="ghost" onClick={() => setColando(true)}>
              Trocar chave
            </Button>
          )}
          {dados.gerencia && dados.chave && (
            <Button size="xs" variant="outline" onClick={() => setDesconectando(true)} disabled={ocupado} aria-label="Desconectar o OpenRouter">
              Desconectar
            </Button>
          )}
        </span>

        {/* O modelo vale para o espaço todo; quem não gerencia só vê qual é. */}
        <div className="flex flex-col gap-1.5 sm:col-span-4 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-3">
          {dados.gerencia ? (
            <>
              <Label htmlFor="modelo-da-ia" className="text-xs font-normal text-muted-foreground">
                Modelo
              </Label>
              <Select value={valor} onValueChange={(v) => void escolher(String(v ?? PADRAO))} disabled={modeloPendente !== null}>
                <SelectTrigger id="modelo-da-ia" size="sm" className="w-full sm:w-72">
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
                          {m.fornecedor} · {m.imagem ? "lê imagem" : "não lê imagem"}
                        </span>
                        <span className="text-xs text-muted-foreground">{m.nota}</span>
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </>
          ) : (
            <span className="text-xs text-muted-foreground">
              Modelo: <span className="text-foreground">{nomeDoModelo(dados, dados.modelo)}</span>
              {!dados.escolhido && " (padrão da plataforma)"}
            </span>
          )}
          <span className="text-xs text-muted-foreground">{semImagem ? "Este modelo não lê imagem: o Perguntar à IA não aceita print." : "O custo em créditos é o mesmo em qualquer modelo."}</span>
        </div>
      </li>

      {colando && (
        <ColarChaveDialog
          espaco={espaco.id}
          trocar={propria}
          onClose={() => setColando(false)}
          onSalva={() => {
            setColando(false)
            void recarregar()
            avisar("Chave do OpenRouter salva. A IA do espaço passa a usar essa conta.")
          }}
        />
      )}

      <Dialog open={desconectando} onOpenChange={setDesconectando}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Desconectar o OpenRouter?</DialogTitle>
            <DialogDescription>
              {dados.plataforma
                ? "A IA volta a responder pela chave da plataforma, em todas as empresas do espaço."
                : "A IA para de responder em todas as empresas do espaço até uma nova conexão."}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setDesconectando(false)}>
              Cancelar
            </Button>
            <Button variant="destructive" onClick={() => void desconectar()}>
              Desconectar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </GrupoDeFontes>
  )
}

/** Colar uma chave criada no OpenRouter: o servidor confere antes de guardar, cifrada; ela não volta para o navegador. */
function ColarChaveDialog({ espaco, trocar, onClose, onSalva }: { espaco: string; trocar: boolean; onClose: () => void; onSalva: () => void }) {
  const [chave, setChave] = useState("")
  const [erro, setErro] = useState<string | null>(null)
  const [salvando, setSalvando] = useState(false)

  const salvar = async (ev: FormEvent) => {
    ev.preventDefault()
    const valor = chave.trim()
    if (!valor || salvando) return
    setSalvando(true)
    setErro(null)
    const r = await colarChaveDaIa(espaco, valor)
    setSalvando(false)
    if (!r.ok) {
      setErro(ERRO_DA_CHAVE[r.erro] ?? "Não foi possível salvar a chave agora. Tente de novo.")
      return
    }
    onSalva()
  }

  return (
    <Dialog open onOpenChange={(v) => { if (!v && !salvando) onClose() }}>
      <DialogContent className="sm:max-w-md">
        <form onSubmit={(ev) => void salvar(ev)} className="contents">
          <DialogHeader>
            <DialogTitle>{trocar ? "Trocar a chave do OpenRouter" : "Colar chave do OpenRouter"}</DialogTitle>
            <DialogDescription>
              Crie uma chave em{" "}
              <a href="https://openrouter.ai/keys" target="_blank" rel="noreferrer" className="text-link">
                openrouter.ai/keys
              </a>{" "}
              e cole aqui. Ela fica guardada cifrada e vale para todas as empresas do espaço.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-2">
            <Label htmlFor="chave-do-openrouter">Chave</Label>
            <Input
              id="chave-do-openrouter"
              type="password"
              autoComplete="off"
              spellCheck={false}
              autoFocus
              value={chave}
              onChange={(ev) => setChave(ev.target.value)}
              aria-invalid={erro ? true : undefined}
              aria-describedby={erro ? "chave-do-openrouter-erro" : undefined}
            />
            {erro && (
              <p id="chave-do-openrouter-erro" role="alert" className="text-sm text-destructive">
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
