import { useEffect, useState } from "react"
import { useSearchParams } from "react-router"

import { StatusBadge } from "@/components/domain/status-badge"
import { StatusNote } from "@/components/domain/status-note"
import { useAskScreenContext } from "@/components/shell/ask-context"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Skeleton } from "@/components/ui/skeleton"
import { ConectarMetaDialog, type AvisoDoRetorno, type PassoInicial } from "@/features/integrations/conectar-meta-dialog"
import { diaCurto, haQuanto, quando, ROTULO_DO_ESTADO, useConexoes, type Conexao } from "@/features/integrations/conexoes-dados"
import { chamarApi } from "@/lib/conta/api"
import type { EmpresaReal } from "@/mocks/companies"

// Integrações numa empresa real (PD-078 · fase 2 do ADR-002): a Meta Ads conecta de verdade (PD-043 · PD-060), com os
// estados e as falhas das conexões de exemplo (PD-055); as outras fontes seguem "Em breve". Sem o app da Meta
// configurado neste deploy, a Meta também fica "Em breve". Conectar, trocar conta, tentar agora e desconectar são do
// Administrador (PRD § 10); o Membro vê o estado.

const LIST = "grid grid-cols-1 divide-y divide-border/70 text-sm sm:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_auto_auto] sm:gap-x-6"
const ROW = "grid grid-cols-1 gap-2 py-3 first:pt-0 last:pb-0 sm:col-span-4 sm:grid-cols-subgrid sm:items-center sm:gap-x-6"

const EM_BREVE = [
  { nome: "Google Ads", categoria: "Mídia", o_que: "campanhas, grupos de anúncios e investimento" },
  { nome: "GA4", categoria: "Analytics", o_que: "sessões, funil do site e conversões" },
  { nome: "Loja", categoria: "E-commerce · adicional", o_que: "pedidos, receita e produtos" },
  { nome: "CRM", categoria: "adicional", o_que: "leads, reuniões e vendas por campanha" },
]

/** O que a linha diz no lugar do frescor (como `failureLine` dos exemplos). */
function frescor(c: Conexao | undefined): { linha: string; conta: string | null } {
  if (!c || c.estado === "desconectada" || c.estado === "autorizada") return { linha: c?.estado === "autorizada" ? "falta escolher a conta de anúncios" : "nenhuma conta selecionada", conta: null }
  const conta = c.contaNome
  if (c.estado === "primeira_sincronizacao") return { linha: c.sincronizadaAte ? `importando o histórico, já até ${diaCurto(c.sincronizadaAte)}` : "importando o histórico", conta }
  if (c.estado === "autorizacao_expirada") return { linha: `A Meta Ads pediu nova autorização. Os dados param em ${diaCurto(c.sincronizadaAte)}.`, conta }
  if (c.estado === "erro") {
    const falhou = c.falha ? `A última sincronização falhou ${quando(c.falha.em)}.` : "A última sincronização falhou."
    return { linha: c.falha?.novaTentativa ? `${falhou} Nova tentativa ${quando(c.falha.novaTentativa)}.` : falhou, conta }
  }
  return { linha: `sincronizado ${haQuanto(c.ultimaSincronizacaoEm)}`, conta }
}

export function IntegracoesDaEmpresaReal({ empresa }: { empresa: EmpresaReal }) {
  const { dados, recarregar } = useConexoes(empresa.id)
  const [params, setParams] = useSearchParams()
  const admin = empresa.perfil === "administrador"
  const meta = dados?.conexoes.find((c) => c.fonte === "meta_ads")
  const metaDisponivel = dados?.disponiveis.includes("meta_ads") ?? false
  const conectadas = dados?.conexoes.filter((c) => c.estado !== "desconectada" && c.estado !== "autorizada").length ?? 0
  useAskScreenContext("Integrações", [conectadas ? `${conectadas} fonte conectada` : "Nenhuma fonte conectada"])

  // Volta do login da Meta (`?conectar=meta_ads`, com `erro=` se não deu): o diálogo reabre no passo certo.
  const retorno = params.get("conectar") === "meta_ads"
  const [dialogo, setDialogo] = useState<{ passo: PassoInicial; trocar: boolean; aviso: AvisoDoRetorno; n: number } | null>(() =>
    retorno ? { passo: params.get("erro") ? 0 : 1, trocar: false, aviso: (params.get("erro") as AvisoDoRetorno) ?? null, n: 0 } : null
  )
  const fecharDialogo = () => {
    setDialogo(null)
    if (params.has("conectar")) setParams((p) => { const n = new URLSearchParams(p); n.delete("conectar"); n.delete("erro"); return n }, { replace: true })
  }
  const abrir = (passo: PassoInicial, trocar = false) => setDialogo((d) => ({ passo, trocar, aviso: null, n: (d?.n ?? 0) + 1 }))

  const [desconectando, setDesconectando] = useState(false)
  // Reconectar com a conta que já estava volta direto para cá (`?conectada=meta_ads`), sem a escolha de conta.
  const [nota, setNota] = useState<string | null>(() => (params.get("conectada") === "meta_ads" ? "Meta Ads reconectada. A sincronização recomeça em instantes." : null))
  const [ocupado, setOcupado] = useState(false)
  const avisar = (t: string) => setNota(t)
  useEffect(() => {
    if (!nota) return
    const t = window.setTimeout(() => setNota(null), 4000)
    return () => window.clearTimeout(t)
  }, [nota])
  const reconectada = params.get("conectada") === "meta_ads"
  useEffect(() => {
    if (reconectada) setParams((p) => { const n = new URLSearchParams(p); n.delete("conectada"); return n }, { replace: true })
  }, [reconectada, setParams])

  const tentarAgora = async () => {
    setOcupado(true)
    const r = await chamarApi(`/api/empresas/${empresa.id}/fontes/meta_ads/sincronizar`, { method: "POST" })
    setOcupado(false)
    await recarregar()
    avisar(r.ok ? "Sincronização da Meta Ads pedida." : "Não foi possível pedir a sincronização agora.")
  }
  const desconectar = async () => {
    setDesconectando(false)
    setOcupado(true)
    const r = await chamarApi(`/api/empresas/${empresa.id}/fontes/meta_ads`, { method: "DELETE" })
    setOcupado(false)
    await recarregar()
    avisar(r.ok ? "Meta Ads desconectada." : "Não foi possível desconectar agora. Tente de novo.")
  }

  const f = frescor(meta)
  const estado = meta ? ROTULO_DO_ESTADO[meta.estado] : "Desconectada"
  const resumo = conectadas ? `${conectadas} de 5 fontes conectadas na ${empresa.nome}.` : `Nenhuma fonte conectada na ${empresa.nome}.`

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <header className="relative flex flex-col gap-1">
        <h1 className="font-heading text-3xl font-semibold tracking-tight">Integrações</h1>
        <p className="text-sm text-muted-foreground">{resumo}</p>
        <StatusNote message={nota} />
      </header>
      <Card>
        <CardContent>
          <ul className={LIST} data-slot="connections">
            <li className={ROW}>
              <span className="flex min-w-0 flex-col">
                <span className="font-medium">Meta Ads</span>
                <span className="text-xs text-muted-foreground">Mídia</span>
              </span>
              {!dados ? (
                <Skeleton className="h-4 w-48" />
              ) : !metaDisponivel ? (
                <span className="text-xs text-muted-foreground">campanhas, conjuntos, anúncios e investimento</span>
              ) : (
                <span className="flex min-w-0 flex-col text-xs">
                  <span className={meta?.estado === "desconectada" || !meta ? "text-muted-foreground" : undefined}>{f.linha}</span>
                  {f.conta && <span className="break-words text-muted-foreground">{f.conta}</span>}
                </span>
              )}
              <span>{dados && metaDisponivel && <StatusBadge status={estado} />}</span>
              <span className="flex flex-wrap gap-1.5 justify-self-start sm:justify-self-end">
                {dados && !metaDisponivel && <span className="text-xs text-muted-foreground">Em breve</span>}
                {dados && metaDisponivel && admin && (
                  <>
                    {(!meta || meta.estado === "desconectada") && (
                      <Button size="xs" onClick={() => abrir(0)} aria-label="Conectar Meta Ads">
                        Conectar
                      </Button>
                    )}
                    {meta?.estado === "autorizada" && (
                      <Button size="xs" onClick={() => abrir(1)}>
                        Escolher conta
                      </Button>
                    )}
                    {meta?.estado === "autorizacao_expirada" && (
                      <Button size="xs" onClick={() => abrir(0)} aria-label="Reconectar Meta Ads">
                        Reconectar
                      </Button>
                    )}
                    {meta?.estado === "erro" && (
                      <Button size="xs" onClick={() => void tentarAgora()} disabled={ocupado} aria-label="Tentar agora a sincronização de Meta Ads">
                        Tentar agora
                      </Button>
                    )}
                    {meta?.estado === "ativa" && (
                      <Button variant="ghost" size="xs" onClick={() => abrir(1, true)} aria-label="Trocar conta de Meta Ads">
                        Trocar conta
                      </Button>
                    )}
                    {meta && !["desconectada", "autorizada"].includes(meta.estado) && (
                      <Button variant="outline" size="xs" onClick={() => setDesconectando(true)} disabled={ocupado} aria-label="Desconectar Meta Ads">
                        Desconectar
                      </Button>
                    )}
                  </>
                )}
              </span>
            </li>
            {EM_BREVE.map((e) => (
              <li key={e.nome} className={ROW}>
                <span className="flex min-w-0 flex-col">
                  <span className="font-medium">{e.nome}</span>
                  <span className="text-xs text-muted-foreground">{e.categoria}</span>
                </span>
                <span className="text-xs text-muted-foreground">{e.o_que}</span>
                <span aria-hidden className="max-sm:hidden" />
                <span className="text-xs text-muted-foreground sm:justify-self-end">Em breve</span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      {dialogo && (
        <ConectarMetaDialog
          key={dialogo.n}
          empresa={empresa}
          passo={dialogo.passo}
          trocar={dialogo.trocar}
          contaAtual={meta?.contaId}
          aviso={dialogo.aviso}
          onClose={fecharDialogo}
          onConectada={() => void recarregar()}
        />
      )}

      <Dialog open={desconectando} onOpenChange={setDesconectando}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Desconectar Meta Ads?</DialogTitle>
            <DialogDescription>Os dados da Meta Ads param de atualizar em todas as telas. O que já foi importado fica, e dá para reconectar depois.</DialogDescription>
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
    </div>
  )
}

