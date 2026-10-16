import { X } from "lucide-react"
import { useEffect, useState } from "react"
import { useSearchParams } from "react-router"

import { ExplorerSubNav } from "@/components/domain/explorer-controls"
import { StatusBadge } from "@/components/domain/status-badge"
import { StatusNote } from "@/components/domain/status-note"
import { SUBNAV_ACTIVE, SUBNAV_ITEM } from "@/components/domain/subnav"
import { useAskScreenContext } from "@/components/shell/ask-context"
import { Alert, AlertAction, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Skeleton } from "@/components/ui/skeleton"
import { ConectarMetaDialog, type AvisoDoRetorno, type PassoInicial } from "@/features/integrations/conectar-meta-dialog"
import { diaCurto, haQuanto, quando, ROTULO_DO_ESTADO, useConexoes, type Conexao } from "@/features/integrations/conexoes-dados"
import { GrupoDeFontes, LinhaEmBreve } from "@/features/integrations/grupo-de-fontes"
import { GrupoDaIa } from "@/features/integrations/ia-do-espaco"
import { ACOES, GRADE, LINHA, MEDIDA } from "@/features/integrations/lista"
import { chamarApi } from "@/lib/conta/api"
import type { EmpresaReal } from "@/lib/conta/empresa-aberta"
import { nomeDoModelo, trocarCodigoDaIa, useIaDoEspaco } from "@/lib/conta/ia"

// 14 Integrações (PD-028 · PD-095): as fontes da empresa e a IA do espaço, em grupos. A Meta Ads conecta de verdade
// (PD-043 · PD-060), com os estados e as falhas da PD-055; Google Ads, GA4, as lojas e os CRMs aparecem como "Em breve"
// até ter conector (num deploy sem o app da Meta, a Meta também). A IA é o OpenRouter do espaço (PD-088). Conectar,
// trocar conta, tentar agora e desconectar a Meta são do Administrador (PRD § 10); a IA, de quem gerencia o espaço.
// O Membro vê o estado.

/** `?categoria=` das chamadas de outras telas ("Conectar loja", "Conectar CRM", "Conectar o OpenRouter"). */
const CATEGORIAS = [
  { id: "todas", nome: "Todas" },
  { id: "midia", nome: "Mídia" },
  { id: "site", nome: "Análise do site" },
  { id: "ecommerce", nome: "E-commerce" },
  { id: "crm", nome: "CRM" },
  { id: "ia", nome: "Inteligência artificial" },
] as const
type Categoria = (typeof CATEGORIAS)[number]["id"]
const categoriaDaUrl = (v: string | null): Categoria => CATEGORIAS.find((c) => c.id === v)?.id ?? "todas"

const NOME_DA_FONTE: Record<Conexao["fonte"], string> = { meta_ads: "Meta Ads" }

/** Volta do login no OpenRouter (`?ia=`, server/rotas/ia-config.ts): vira um aviso na tela. */
type RetornoDaIa = "conectada" | "negado" | "falhou"
const RETORNO_DA_IA: Record<RetornoDaIa, { titulo: string; texto: string; erro?: boolean }> = {
  conectada: { titulo: "OpenRouter conectado", texto: "A IA do espaço passa a responder pela conta conectada." },
  negado: { titulo: "Conexão com o OpenRouter cancelada", texto: "Nada mudou. Dá para conectar quando quiser." },
  falhou: { titulo: "Não foi possível conectar o OpenRouter", texto: "Tente de novo. Se continuar, cole uma chave criada no OpenRouter.", erro: true },
}
const retornoDaUrl = (v: string | null): RetornoDaIa | null => (v === "conectada" || v === "negado" || v === "falhou" ? v : null)

/** O que a linha diz no lugar do frescor. */
function frescor(c: Conexao | undefined): { linha: string; conta: string | null } {
  if (!c || c.estado === "desconectada" || c.estado === "autorizada") return { linha: c?.estado === "autorizada" ? "falta escolher a conta de anúncios" : "nenhuma conta selecionada", conta: null }
  const conta = c.contaNome
  if (c.estado === "primeira_sincronizacao") return { linha: c.sincronizadaAte ? `importando o histórico, já até ${diaCurto(c.sincronizadaAte)}` : "importando o histórico", conta }
  // Expirada antes da primeira janela gravar, não há data: "Os dados param em ." saía vazio.
  if (c.estado === "autorizacao_expirada")
    return { linha: c.sincronizadaAte ? `A Meta Ads pediu nova autorização. Os dados param em ${diaCurto(c.sincronizadaAte)}.` : "A Meta Ads pediu nova autorização. Reconecte para continuar a importação do histórico.", conta }
  if (c.estado === "erro") {
    const falhou = c.falha ? `A última sincronização falhou ${quando(c.falha.em)}.` : "A última sincronização falhou."
    return { linha: c.falha?.novaTentativa ? `${falhou} Nova tentativa ${quando(c.falha.novaTentativa)}.` : falhou, conta }
  }
  return { linha: `sincronizado ${haQuanto(c.ultimaSincronizacaoEm)}`, conta }
}

export function IntegracoesDaEmpresaReal({ empresa }: { empresa: EmpresaReal }) {
  const { dados, erro, recarregar } = useConexoes(empresa.id)
  const ia = useIaDoEspaco(empresa.espaco.id)
  const [params, setParams] = useSearchParams()
  // A volta do login no OpenRouter (`?ia=`) abre o grupo da IA, que é de quem o aviso fala; em "Todas" ele ficava no fim.
  const categoria = params.has("ia") && !params.has("categoria") ? "ia" : categoriaDaUrl(params.get("categoria"))
  const mostra = (c: Categoria) => categoria === "todas" || categoria === c
  const admin = empresa.perfil === "administrador"
  const meta = dados?.conexoes.find((c) => c.fonte === "meta_ads")
  const metaDisponivel = dados?.disponiveis.includes("meta_ads") ?? false
  // Só o que existe conta: as fontes conectadas, pelo nome (nada de "de 5 fontes" fixo · PD-095). Na primeira
  // sincronização a fonte já está conectada (Q33 A).
  const conectadas = (dados?.conexoes ?? []).filter((c) => c.estado !== "desconectada" && c.estado !== "autorizada").map((c) => NOME_DA_FONTE[c.fonte])
  const resumo = conectadas.length ? `${conectadas.join(", ")} ${conectadas.length > 1 ? "conectadas" : "conectada"} na ${empresa.nome}.` : `Nenhuma fonte conectada na ${empresa.nome}.`
  useAskScreenContext("Integrações", [
    conectadas.length ? `${conectadas.join(", ")} ${conectadas.length > 1 ? "conectadas" : "conectada"}` : "Nenhuma fonte conectada",
    ...(meta?.contaNome && conectadas.length ? [`Meta Ads: ${ROTULO_DO_ESTADO[meta.estado]}, ${meta.contaNome}`] : []),
    ...(ia.dados ? [ia.dados.ligada ? `IA: ${nomeDoModelo(ia.dados, ia.dados.modelo)}` : "IA desligada"] : []),
  ])

  const escolherCategoria = (c: Categoria) =>
    setParams(
      (p) => {
        const n = new URLSearchParams(p)
        if (c === "todas") n.delete("categoria")
        else n.set("categoria", c)
        return n
      },
      { replace: true }
    )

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

  // Volta do login no OpenRouter (`?ia=`): o aviso fica até a pessoa fechar. Com `ia=trocar`, a tela troca o código pela
  // chave com a sessão (POST /ia/trocar) e mostra o resultado.
  const [retornoDaIa, setRetornoDaIa] = useState<RetornoDaIa | null>(() => retornoDaUrl(params.get("ia")))
  const aviso = retornoDaIa ? RETORNO_DA_IA[retornoDaIa] : null
  const [troca] = useState(() => (params.get("ia") === "trocar" ? { code: params.get("code") ?? "", state: params.get("state") ?? "" } : null))
  const recarregarIa = ia.recarregar
  useEffect(() => {
    if (!troca) return
    let vivo = true
    trocarCodigoDaIa(empresa.espaco.id, troca.code, troca.state).then((r) => {
      if (!vivo) return
      setRetornoDaIa(r.ok ? "conectada" : "falhou")
      if (r.ok) void recarregarIa()
    })
    return () => {
      vivo = false
    }
  }, [troca, empresa.espaco.id, recarregarIa])

  // Os parâmetros de volta saem da URL: recarregar a página não repete o aviso. A do OpenRouter vira `categoria=ia`.
  const voltou = params.has("conectada") || params.has("ia") || params.has("code")
  useEffect(() => {
    if (!voltou) return
    setParams(
      (p) => {
        const n = new URLSearchParams(p)
        if (n.has("ia") && !n.has("categoria")) n.set("categoria", "ia")
        n.delete("conectada")
        n.delete("ia")
        n.delete("code")
        n.delete("state")
        return n
      },
      { replace: true }
    )
  }, [voltou, setParams])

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

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <header className="relative flex flex-col gap-1">
        <h1 className="font-display text-2xl font-semibold">Integrações</h1>
        {dados ? <p className="text-sm text-muted-foreground">{resumo}</p> : erro ? <p className="text-sm text-muted-foreground">Não foi possível ler as fontes agora.</p> : <Skeleton className="h-5 w-56" />}
        <StatusNote message={nota} />
      </header>

      {aviso && (
        <Alert variant={aviso.erro ? "destructive" : "default"}>
          <AlertTitle>{aviso.titulo}</AlertTitle>
          <AlertDescription>{aviso.texto}</AlertDescription>
          <AlertAction>
            <Button variant="ghost" size="icon-xs" onClick={() => setRetornoDaIa(null)} aria-label="Fechar aviso">
              <X />
            </Button>
          </AlertAction>
        </Alert>
      )}

      <ExplorerSubNav label="Categoria">
        {CATEGORIAS.map((c) => (
          <button key={c.id} type="button" onClick={() => escolherCategoria(c.id)} aria-pressed={categoria === c.id} className={categoria === c.id ? SUBNAV_ACTIVE : SUBNAV_ITEM}>
            {c.nome}
          </button>
        ))}
      </ExplorerSubNav>

      <Card>
        <CardContent className={MEDIDA}>
          <div className={GRADE} data-slot="connections">
            {mostra("midia") && (
              <GrupoDeFontes id="midia" titulo="Mídia" descricao="Campanhas, investimento e resultados dos anúncios.">
                {dados && !metaDisponivel ? (
                  <LinhaEmBreve nome="Meta Ads" />
                ) : (
                  <li className={LINHA}>
                    <span className="font-medium">Meta Ads</span>
                    {!dados ? (
                      erro ? <span className="text-xs text-muted-foreground">Não foi possível ler a conexão agora.</span> : <Skeleton className="h-4 w-48" />
                    ) : (
                      <span className="flex min-w-0 flex-col text-xs">
                        <span className={meta?.estado === "desconectada" || !meta ? "text-muted-foreground" : undefined}>{f.linha}</span>
                        {f.conta && <span className="break-words text-muted-foreground">{f.conta}</span>}
                      </span>
                    )}
                    <span>{dados && <StatusBadge status={estado} />}</span>
                    <span className={ACOES}>
                      {dados && admin && (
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
                )}
                <LinhaEmBreve nome="Google Ads" />
              </GrupoDeFontes>
            )}
            {mostra("site") && (
              <GrupoDeFontes id="site" titulo="Análise do site" descricao="Sessões, funil do site e conversões.">
                <LinhaEmBreve nome="GA4" />
              </GrupoDeFontes>
            )}
            {mostra("ecommerce") && (
              <GrupoDeFontes id="ecommerce" titulo="E-commerce" adicional descricao="Pedidos, receita e produtos da loja.">
                <LinhaEmBreve nome="Shopify" />
                <LinhaEmBreve nome="Nuvemshop" />
              </GrupoDeFontes>
            )}
            {mostra("crm") && (
              <GrupoDeFontes id="crm" titulo="CRM" adicional descricao="Leads, reuniões e vendas por campanha.">
                <LinhaEmBreve nome="RD Station CRM" />
                <LinhaEmBreve nome="HubSpot" />
                <LinhaEmBreve nome="Pipedrive" />
              </GrupoDeFontes>
            )}
            {mostra("ia") && <GrupoDaIa espaco={empresa.espaco} dados={ia.dados} erro={ia.erro} recarregar={ia.recarregar} avisar={avisar} />}
          </div>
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
