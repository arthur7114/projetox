import { useCallback, useEffect, useRef, useState } from "react"
import { Link, Navigate, useSearchParams } from "react-router"

import { useConta } from "@/app/use-conta"
import { StatusNote } from "@/components/domain/status-note"
import { useAskScreenContext } from "@/components/shell/ask-context"
import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useConexoes } from "@/features/integrations/conexoes-dados"
import { ContextoDaEmpresa } from "@/features/settings/contexto-da-empresa"
import { CreditosDaEmpresaReal } from "@/features/settings/creditos-empresa-real"
import { ArquivarEmpresaDialog, EmpresasArquivadas } from "@/features/settings/empresas-arquivadas"
import { EquipeReal } from "@/features/settings/equipe-real"
import { useEquipeReal } from "@/features/settings/equipe-real-dados"
import { DL } from "@/features/settings/layout"
import { PreferenciasDeNotificacao } from "@/features/settings/preferencias-de-notificacao"
import { SuaConta } from "@/features/settings/sua-conta"
import { chamarApi } from "@/lib/conta/api"
import { CONFIGURAR_A_IA, nomeDoModelo, useIaDoEspaco } from "@/lib/conta/empresa"
import { empresaAberta, switchCompany, type EmpresaReal } from "@/lib/conta/empresa-aberta"
import { PERFIL_LABEL, VOCABULARIOS, type Vocabulario } from "@/lib/conta/tipos"
import { cn } from "@/lib/utils"

// 12 Configurações (screen-contracts.md › 12 · PD-023 · PD-041 · PD-087): baixa profundidade, seções como abas, tudo do
// banco. Espaço de trabalho (empresas, vagas, modelo de IA), Contexto da empresa (o que os agentes leem sobre o negócio),
// Usuários e perfis, Notificações (por pessoa · PD-093), Plano e Créditos de IA. Conexões ficam em Integrações.

const TABS = [
  ["workspace", "Espaço de trabalho"],
  ["context", "Contexto da empresa"],
  ["users", "Usuários e perfis"],
  ["notifications", "Notificações"],
  ["account", "Sua conta"],
  ["billing", "Plano"],
  ["creditos", "Créditos de IA"],
] as const

const LINK = "font-medium text-link underline-offset-4 hover:underline"

/** "Nenhuma fonte conectada" · "1 fonte conectada" · "2 fontes conectadas". */
const fontesConectadas = (n: number) => (n === 0 ? "Nenhuma fonte conectada" : n === 1 ? "1 fonte conectada" : `${n} fontes conectadas`)

export function SettingsScreen() {
  // Sem empresa ainda, o lugar é a Configuração inicial.
  return empresaAberta ? <Configuracoes empresa={empresaAberta} /> : <Navigate to="/onboarding" replace />
}

function Configuracoes({ empresa }: { empresa: EmpresaReal }) {
  const conta = useConta()
  const [params, setParams] = useSearchParams()
  const tab = TABS.some(([v]) => v === params.get("secao")) ? (params.get("secao") as string) : "workspace"
  const { equipe, recarregar } = useEquipeReal(empresa.id)
  useAskScreenContext("Configurações", [`Seção: ${TABS.find((t) => t[0] === tab)?.[1] ?? tab}`])

  const [note, setNote] = useState<{ texto: string; n: number } | null>(null)
  const avisar = useCallback((texto: string) => setNote((cur) => ({ texto, n: (cur?.n ?? 0) + 1 })), [])
  useEffect(() => {
    if (!note) return
    const t = setTimeout(() => setNote(null), 4000)
    return () => clearTimeout(t)
  }, [note])

  // As empresas do espaço aberto que a pessoa vê (as dela; quem criou o espaço está em todas · PD-078).
  const espaco = (conta.modo === "dentro" ? conta.eu?.espacos : undefined)?.find((e) => e.id === empresa.espaco.id) ?? empresa.espaco
  const vagas = equipe?.vagas
  const [criando, setCriando] = useState(0)
  const [arquivando, setArquivando] = useState<{ id: string; nome: string } | null>(null)
  const adicionarRef = useRef<HTMLButtonElement>(null)
  // Um fato só no subtítulo: as fontes da empresa (a Meta Ads de verdade · fase 2; as outras estão "Em breve" · PD-095).
  const { dados: fontes } = useConexoes(empresa.id)
  const conectadas = fontes?.conexoes.filter((c) => c.estado !== "desconectada" && c.estado !== "autorizada").length ?? 0

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <header className="relative flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
        <div className="flex flex-col gap-1">
          <h1 className="font-display text-2xl font-semibold">Configurações</h1>
          <p className="text-sm text-muted-foreground">
            <Link to="/integrations" className={LINK}>
              {fontes ? fontesConectadas(conectadas) : "Fontes em Integrações"}
            </Link>
          </p>
        </div>
        <Link to="/onboarding?passos=1" className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}>
          Comece por aqui
        </Link>
        <StatusNote message={note?.texto} />
      </header>

      <Tabs value={tab} onValueChange={(v) => setParams({ secao: String(v) }, { replace: true })}>
        <TabsList className="flex-wrap">
          {TABS.map(([v, l]) => (
            <TabsTrigger key={v} value={v}>
              {l}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value="workspace" className="pt-4 text-sm">
          <Card>
            <CardContent>
              <dl className={DL}>
                <dt className="text-muted-foreground">Espaço de trabalho</dt>
                <dd className="font-medium">{espaco.nome}</dd>
                <dt className="text-muted-foreground">Empresas</dt>
                <dd>
                  <ul className="grid grid-cols-1 divide-y divide-border/70 sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:gap-x-6">
                    {espaco.empresas.map((e) => (
                      <li key={e.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 gap-y-1 py-2 first:pt-0 last:pb-0 sm:col-span-3 sm:grid-cols-subgrid">
                        <span className="flex min-w-0 flex-col">
                          <span className="font-medium">{e.nome}</span>
                          {e.segmento && <span className="text-xs text-muted-foreground">{e.segmento}</span>}
                        </span>
                        <span className="text-xs text-muted-foreground max-sm:col-start-1 max-sm:row-start-2">
                          <span className="sr-only">Seu perfil: </span>
                          {PERFIL_LABEL[e.perfil]}
                        </span>
                        <span className="flex flex-wrap items-center gap-1.5 justify-self-end max-sm:row-span-2">
                          {e.id === empresa.id ? (
                            <Badge variant="secondary" className="font-normal">
                              Ativa
                            </Badge>
                          ) : (
                            <Button variant="outline" size="xs" onClick={() => switchCompany(e.id, "/settings?secao=workspace")}>
                              Trocar para {e.nome}
                            </Button>
                          )}
                          {espaco.gerencia && espaco.empresas.length > 1 && (
                            <Button variant="ghost" size="xs" onClick={() => setArquivando({ id: e.id, nome: e.nome })} aria-label={`Arquivar ${e.nome}`}>
                              Arquivar
                            </Button>
                          )}
                        </span>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
                    {vagas && (
                      <p className="text-xs text-muted-foreground">
                        {vagas.empresas} de {vagas.limiteEmpresas} empresas do plano.
                      </p>
                    )}
                    {espaco.gerencia && vagas && vagas.empresas < vagas.limiteEmpresas && (
                      <Button ref={adicionarRef} variant="outline" size="xs" onClick={() => setCriando((n) => n + 1)}>
                        Adicionar empresa
                      </Button>
                    )}
                  </div>
                  <EmpresasArquivadas espaco={espaco} avisar={avisar} depois={async () => void (conta.modo === "dentro" && (await conta.recarregar()))} />
                </dd>
                <dt className="text-muted-foreground">Modelo de IA</dt>
                <dd>
                  <ModeloDeIa espaco={espaco.id} />
                </dd>
                <dt className="text-muted-foreground">Fuso e moeda</dt>
                <dd>Horário de Brasília · Real (R$)</dd>
              </dl>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="context" className="pt-4">
          <ContextoDaEmpresa empresa={empresa} avisar={avisar} />
        </TabsContent>

        <TabsContent value="users" className="pt-4">
          <EquipeReal empresa={empresa} equipe={equipe} recarregar={recarregar} avisar={avisar} />
        </TabsContent>

        <TabsContent value="notifications" className="pt-4">
          <PreferenciasDeNotificacao avisar={avisar} />
        </TabsContent>

        <TabsContent value="account" className="pt-4">
          <SuaConta avisar={avisar} />
        </TabsContent>

        <TabsContent value="billing" className="pt-4 text-sm">
          <Card>
            <CardContent className="flex flex-col gap-3">
              <dl className={DL}>
                <dt className="text-muted-foreground">Plano</dt>
                <dd className="font-medium">{espaco.plano.nome}</dd>
                <dt className="text-muted-foreground">Limites</dt>
                <dd>
                  <ul className="flex flex-col gap-0.5">
                    <li>Empresas: {vagas ? `${vagas.empresas} de ${vagas.limiteEmpresas}` : espaco.plano.empresas}</li>
                    <li>Pessoas: {vagas ? `${vagas.pessoas} de ${vagas.limitePessoas}` : espaco.plano.pessoas}</li>
                    <li>
                      Créditos de IA: {espaco.plano.creditosMes} por mês.{" "}
                      <Link to="/settings?secao=creditos" className={LINK}>
                        Ver saldo
                      </Link>
                    </li>
                  </ul>
                </dd>
              </dl>
              <p className="text-xs text-muted-foreground">O plano é do espaço de trabalho e vale para todas as empresas dele.</p>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="creditos" className="pt-4">
          <CreditosDaEmpresaReal empresa={empresa} avisar={avisar} />
        </TabsContent>
      </Tabs>

      {arquivando && (
        <ArquivarEmpresaDialog
          empresa={arquivando}
          onArquivada={async () => {
            const nome = arquivando.nome
            setArquivando(null)
            // Se era a empresa aberta, a conta recarregada leva a outra (ContaProvider.aplicar).
            if (conta.modo === "dentro") await conta.recarregar()
            await recarregar()
            avisar(`${nome} arquivada. Os dados ficam 30 dias.`)
          }}
          onClose={() => setArquivando(null)}
        />
      )}

      {criando > 0 && (
        <NovaEmpresaDialog
          key={criando}
          espacoId={espaco.id}
          onCriada={async (nome) => {
            setCriando(0)
            if (conta.modo === "dentro") await conta.recarregar()
            await recarregar()
            avisar(`${nome} criada. Troque para ela no seletor de empresa.`)
          }}
          onClose={() => {
            setCriando(0)
            requestAnimationFrame(() => adicionarRef.current?.focus())
          }}
        />
      )}
    </div>
  )
}

/** Uma linha: o modelo que a IA do espaço usa e onde ajustar (Integrações › Inteligência artificial · PD-088). */
function ModeloDeIa({ espaco }: { espaco: string }) {
  const { dados, erro } = useIaDoEspaco(espaco)
  if (!dados) return erro ? <span className="text-muted-foreground">Não foi possível ler agora.</span> : <Skeleton className="h-4 w-48" />
  if (!dados.ligada) {
    return (
      <span>
        <span className="font-medium">IA desligada.</span>{" "}
        {dados.gerencia ? (
          <Link to={CONFIGURAR_A_IA} className={LINK}>
            Conectar o OpenRouter em Integrações
          </Link>
        ) : (
          <span className="text-muted-foreground">Peça a quem gerencia o espaço para conectar o OpenRouter.</span>
        )}
      </span>
    )
  }
  return (
    <span>
      {nomeDoModelo(dados, dados.modelo)}.{" "}
      <Link to={CONFIGURAR_A_IA} className={LINK}>
        {dados.gerencia ? "Ajustar em Integrações" : "Ver em Integrações"}
      </Link>
    </span>
  )
}

/** Empresa nova no espaço (PD-078: quem criou o espaço), com quem cria como Administrador. */
function NovaEmpresaDialog({ espacoId, onCriada, onClose }: { espacoId: string; onCriada: (nome: string) => void; onClose: () => void }) {
  const [nome, setNome] = useState("")
  const [segmento, setSegmento] = useState("")
  const [vocabulario, setVocabulario] = useState<Vocabulario>("venda")
  const [erro, setErro] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  const criar = async () => {
    if (!nome.trim()) {
      setErro("Digite o nome da empresa.")
      return
    }
    setEnviando(true)
    setErro(null)
    const r = await chamarApi(`/api/espacos/${espacoId}/empresas`, { method: "POST", corpo: { nome: nome.trim(), segmento: segmento.trim() || undefined, vocabulario } })
    if (r.ok) return onCriada(nome.trim())
    setEnviando(false)
    setErro(r.erro === "limite_empresas" ? "O plano chegou ao limite de empresas." : r.erro === "sem_permissao" ? "Só quem criou o espaço de trabalho adiciona empresa." : "Não foi possível criar a empresa agora. Tente de novo.")
  }

  return (
    <Dialog
      open
      onOpenChange={(v) => {
        if (!v) onClose()
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Adicionar empresa</DialogTitle>
          <DialogDescription>Você entra nela como Administrador.</DialogDescription>
        </DialogHeader>
        <form
          id="form-nova-empresa"
          noValidate
          className="flex flex-col gap-4 text-sm"
          onSubmit={(e) => {
            e.preventDefault()
            void criar()
          }}
        >
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="nova-empresa-nome">Nome da empresa</Label>
            <Input id="nova-empresa-nome" value={nome} onChange={(e) => setNome(e.target.value)} maxLength={80} autoFocus aria-invalid={!!erro && !nome.trim()} aria-describedby={erro ? "nova-empresa-erro" : undefined} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="nova-empresa-segmento">Segmento</Label>
            <Input id="nova-empresa-segmento" value={segmento} onChange={(e) => setSegmento(e.target.value)} maxLength={120} placeholder="Ex.: Vestuário" />
          </div>
          <div className="flex flex-col gap-1.5">
            <span id="nova-empresa-vocab" className="text-sm font-medium">
              Como a empresa chama o resultado da mídia
            </span>
            <RadioGroup value={vocabulario} onValueChange={(v) => setVocabulario(v as Vocabulario)} aria-labelledby="nova-empresa-vocab" className="gap-0 divide-y divide-border/70 rounded-xl border">
              {VOCABULARIOS.map((v) => (
                <div key={v.id} className="flex items-start gap-3 px-4 py-3">
                  <RadioGroupItem value={v.id} id={`nova-empresa-${v.id}`} aria-describedby={`nova-empresa-${v.id}-nota`} className="mt-0.5" />
                  <span className="flex flex-col gap-0.5">
                    <Label htmlFor={`nova-empresa-${v.id}`}>{v.titulo}</Label>
                    <span id={`nova-empresa-${v.id}-nota`} className="text-xs text-muted-foreground">
                      {v.nota}
                    </span>
                  </span>
                </div>
              ))}
            </RadioGroup>
          </div>
          {erro && (
            <p id="nova-empresa-erro" role="alert" className="text-sm text-destructive">
              {erro}
            </p>
          )}
        </form>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" form="form-nova-empresa" disabled={enviando}>
            {enviando ? "Criando…" : "Criar empresa"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
