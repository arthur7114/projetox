import { X } from "lucide-react"
import { useEffect, useState, type ReactNode } from "react"
import { useSearchParams } from "react-router"

import { ExplorerSubNav } from "@/components/domain/explorer-controls"
import { StatusNote } from "@/components/domain/status-note"
import { SUBNAV_ACTIVE, SUBNAV_ITEM } from "@/components/domain/subnav"
import { useAskScreenContext } from "@/components/shell/ask-context"
import { Alert, AlertAction, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Skeleton } from "@/components/ui/skeleton"
import { CartaoDeFonte } from "@/features/integrations/cartao-de-fonte"
import { rotuloDoEstado } from "@/features/integrations/estado-da-fonte"
import { ConectarFonteDialog, type AvisoDaFonte } from "@/features/integrations/conectar-fonte-dialog"
import { ConectarMetaDialog, type AvisoDoRetorno, type PassoInicial } from "@/features/integrations/conectar-meta-dialog"
import { useConexoes, useResumosDasFontes, type Conexao } from "@/features/integrations/conexoes-dados"
import { CATALOGO, com, ehFonteNova, flexao, fonteDoCatalogo, GRUPOS, NOME_DA_FONTE, type Categoria as Grupo, type FonteDoCatalogo, type IdDaFonte } from "@/features/integrations/fontes"
import { GrupoDaIa } from "@/features/integrations/ia-do-espaco"
import { GRADE, MEDIDA } from "@/features/integrations/lista"
import { chamarApi } from "@/lib/conta/api"
import type { EmpresaReal } from "@/lib/conta/empresa-aberta"
import { nomeDoModelo, trocarCodigoDaIa, useIaDoEspaco } from "@/lib/conta/ia"

// 14 Integrações (PD-028 · PD-095 · PD-122): as fontes da empresa em cartões, por grupo, e a IA do espaço. Cada cartão
// diz o estado, a conta, o frescor (ou a falha da PD-055), o que a fonte traz e o que ela liga nas outras áreas. Conectam
// de verdade a Meta Ads (PD-043), o GA4 e o Search Console (PD-123), a Nuvemshop (PD-124), o RD Station CRM e o HubSpot
// (PD-125), quando o app de cada uma está configurado no deploy; o resto é "Em breve". Conectar, trocar, tentar agora
// e desconectar são do Administrador (PRD § 10); a IA, de quem gerencia o espaço. O Membro vê o estado.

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

/** Volta do login no OpenRouter (`?ia=`, server/rotas/ia-config.ts): vira um aviso na tela. */
type RetornoDaIa = "conectada" | "negado" | "falhou"
const RETORNO_DA_IA: Record<RetornoDaIa, { titulo: string; texto: string; erro?: boolean }> = {
  conectada: { titulo: "OpenRouter conectado", texto: "A IA do espaço passa a responder pela conta conectada." },
  negado: { titulo: "Conexão com o OpenRouter cancelada", texto: "Nada mudou. Dá para conectar quando quiser." },
  falhou: { titulo: "Não foi possível conectar o OpenRouter", texto: "Tente de novo. Se continuar, cole uma chave criada no OpenRouter.", erro: true },
}
const retornoDaUrl = (v: string | null): RetornoDaIa | null => (v === "conectada" || v === "negado" || v === "falhou" ? v : null)
const avisoDaUrl = (v: string | null): AvisoDaFonte => (v === "negado" || v === "falhou" || v === "permissao" || v === "conta_em_uso" ? v : v ? "falhou" : null)

/** Conectada para o resumo: na primeira sincronização já conta (Q33 A); autorizada sem conta, ainda não. */
const conectada = (c: Conexao) => c.estado !== "desconectada" && c.estado !== "autorizada"

type Dialogo =
  | { tipo: "meta"; passo: PassoInicial; trocar: boolean; aviso: AvisoDoRetorno; n: number }
  | { tipo: "fonte"; fonte: Exclude<IdDaFonte, "meta_ads">; passo: 0 | 1; trocar: boolean; aviso: AvisoDaFonte; n: number }

export function IntegracoesDaEmpresaReal({ empresa }: { empresa: EmpresaReal }) {
  const { dados, erro, recarregar } = useConexoes(empresa.id)
  // Lê o resumo de novo só quando muda o que ele mostra (estado ou dia sincronizado), não a cada leitura da importação.
  const resumos = useResumosDasFontes(empresa.id, dados?.conexoes.map((c) => `${c.fonte}:${c.estado}:${c.sincronizadaAte}`).join("|") ?? "")
  const ia = useIaDoEspaco(empresa.espaco.id)
  const [params, setParams] = useSearchParams()
  // A volta do login no OpenRouter (`?ia=`) abre o grupo da IA, que é de quem o aviso fala; em "Todas" ele ficava no fim.
  const categoria = params.has("ia") && !params.has("categoria") ? "ia" : categoriaDaUrl(params.get("categoria"))
  const mostra = (c: Categoria) => categoria === "todas" || categoria === c
  const admin = empresa.perfil === "administrador"
  const conexaoDe = (id: IdDaFonte | undefined) => (id ? dados?.conexoes.find((c) => c.fonte === id) : undefined)
  const disponivel = (id: IdDaFonte | undefined) => !!id && (dados?.disponiveis.includes(id) ?? false)
  const meta = conexaoDe("meta_ads")

  // Só o que existe conta: as fontes conectadas, pelo nome (nada de "de N fontes" fixo · PD-095).
  const conectadas = (dados?.conexoes ?? []).filter(conectada).map((c) => NOME_DA_FONTE[c.fonte] ?? c.fonte)
  const lista = conectadas.length > 2 ? `${conectadas.slice(0, -1).join(", ")} e ${conectadas.at(-1)}` : conectadas.join(" e ")
  const resumo = conectadas.length ? `${lista} ${conectadas.length > 1 ? "conectadas" : "conectada"} na ${empresa.nome}.` : `Nenhuma fonte conectada na ${empresa.nome}.`
  useAskScreenContext("Integrações", [
    conectadas.length ? `${conectadas.join(", ")} ${conectadas.length > 1 ? "conectadas" : "conectada"}` : "Nenhuma fonte conectada",
    ...(dados?.conexoes ?? []).filter(conectada).map((c) => `${NOME_DA_FONTE[c.fonte] ?? c.fonte}: ${rotuloDoEstado(c)}${c.contaNome ? `, ${c.contaNome}` : ""}`),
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

  // Volta do login de uma fonte (`?conectar=<fonte>`, com `erro=` se não deu): o diálogo reabre no passo certo. A
  // Meta e o Google voltam para escolher a conta; a Nuvemshop e o HubSpot só voltam aqui quando falham.
  const [dialogo, setDialogo] = useState<Dialogo | null>(() => {
    const volta = params.get("conectar")
    const erroDaVolta = params.get("erro")
    if (volta === "meta_ads") return { tipo: "meta", passo: erroDaVolta ? 0 : 1, trocar: false, aviso: (erroDaVolta as AvisoDoRetorno) ?? null, n: 0 }
    if (ehFonteNova(volta)) {
      const f = fonteDoCatalogo(volta)
      return { tipo: "fonte", fonte: volta, passo: !erroDaVolta && f?.como === "google" ? 1 : 0, trocar: false, aviso: avisoDaUrl(erroDaVolta), n: 0 }
    }
    return null
  })
  const fecharDialogo = () => {
    setDialogo(null)
    if (params.has("conectar")) setParams((p) => { const n = new URLSearchParams(p); n.delete("conectar"); n.delete("erro"); return n }, { replace: true })
  }
  const abrirMeta = (passo: PassoInicial, trocar = false) => setDialogo((d) => ({ tipo: "meta", passo, trocar, aviso: null, n: (d?.n ?? 0) + 1 }))
  const abrirFonte = (fonte: Exclude<IdDaFonte, "meta_ads">, passo: 0 | 1, trocar = false) => setDialogo((d) => ({ tipo: "fonte", fonte, passo, trocar, aviso: null, n: (d?.n ?? 0) + 1 }))

  const [desconectando, setDesconectando] = useState<IdDaFonte | null>(null)
  // Reconectar com a conta que já estava (ou conectar a loja e o portal, cuja conta vem da autorização) volta direto
  // para cá (`?conectada=<fonte>`), sem a escolha de conta.
  const [nota, setNota] = useState<string | null>(() => {
    const f = params.get("conectada")
    if (f === "meta_ads") return "Meta Ads reconectada. A sincronização recomeça em instantes."
    if (ehFonteNova(f)) {
      const ff = fonteDoCatalogo(f)!
      return `${ff.nome} ${flexao(ff, "conectad")}. A importação do histórico começa em instantes.`
    }
    return null
  })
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

  const tentarAgora = async (id: IdDaFonte) => {
    setOcupado(true)
    const r = await chamarApi(`/api/empresas/${empresa.id}/fontes/${id}/sincronizar`, { method: "POST" })
    setOcupado(false)
    await recarregar()
    avisar(r.ok ? `Sincronização ${com(fonteDoCatalogo(id)!, "d")} pedida.` : "Não foi possível pedir a sincronização agora.")
  }
  const desconectar = async (id: IdDaFonte) => {
    setDesconectando(null)
    setOcupado(true)
    const r = await chamarApi(`/api/empresas/${empresa.id}/fontes/${id}`, { method: "DELETE" })
    setOcupado(false)
    await recarregar()
    avisar(r.ok ? `${NOME_DA_FONTE[id]} ${flexao(fonteDoCatalogo(id)!, "desconectad")}.` : "Não foi possível desconectar agora. Tente de novo.")
  }

  /** Os botões do cartão de uma fonte, pelo estado (os mesmos da Meta para todas · PD-055). */
  const acoesDe = (f: FonteDoCatalogo & { id: IdDaFonte }, c: Conexao | undefined) => {
    if (!dados || !admin) return null
    const nome = f.nome
    const conectar = () => (f.id === "meta_ads" ? abrirMeta(0) : abrirFonte(f.id, 0))
    const trocavel = f.como === "meta" || f.como === "google" || f.como === "token"
    const trocar = () => (f.id === "meta_ads" ? abrirMeta(1, true) : abrirFonte(f.id, f.como === "google" ? 1 : 0, true))
    const rotuloTrocar = f.como === "token" ? "Trocar token" : `Trocar ${f.conta === "conta de anúncios" ? "conta" : f.conta}`
    return (
      <>
        {(!c || c.estado === "desconectada") && (
          <Button size="xs" onClick={conectar} aria-label={`Conectar ${nome}`}>
            Conectar
          </Button>
        )}
        {c?.estado === "autorizada" && (
          <Button size="xs" onClick={() => (f.id === "meta_ads" ? abrirMeta(1) : abrirFonte(f.id, f.como === "google" ? 1 : 0))}>
            {f.como === "google" ? `Escolher ${f.conta}` : f.id === "meta_ads" ? "Escolher conta" : "Continuar"}
          </Button>
        )}
        {c?.estado === "autorizacao_expirada" && (
          <Button size="xs" onClick={conectar} aria-label={`Reconectar ${nome}`}>
            Reconectar
          </Button>
        )}
        {c?.estado === "erro" && (
          <Button size="xs" onClick={() => void tentarAgora(f.id)} disabled={ocupado} aria-label={`Tentar agora a sincronização de ${nome}`}>
            Tentar agora
          </Button>
        )}
        {c?.estado === "ativa" && trocavel && (
          <Button variant="ghost" size="xs" onClick={trocar} aria-label={`${rotuloTrocar} de ${nome}`}>
            {rotuloTrocar}
          </Button>
        )}
        {c && !["desconectada", "autorizada"].includes(c.estado) && (
          <Button variant="outline" size="xs" onClick={() => setDesconectando(f.id)} disabled={ocupado} aria-label={`Desconectar ${nome}`}>
            Desconectar
          </Button>
        )}
      </>
    )
  }

  const grupos = GRUPOS.filter((g) => mostra(g.id))
  const fonteDoDialogo = dialogo?.tipo === "fonte" ? fonteDoCatalogo(dialogo.fonte) : undefined
  const fonteDesconectando = desconectando ? fonteDoCatalogo(desconectando) : undefined
  const nomeDesconectando = fonteDesconectando?.nome ?? ""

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

      <div className="@container flex flex-col gap-8" data-slot="connections">
        {grupos.map((g) => (
          <GrupoEmCartoes key={g.id} grupo={g}>
            {CATALOGO.filter((f) => f.categoria === g.id).map((f) => {
              // Sem conector, ou com o conector sem o app neste deploy: "Em breve" (PD-095).
              const real = f.id && (!dados || disponivel(f.id) || !!conexaoDe(f.id))
              if (!real) return <CartaoDeFonte key={f.nome} fonte={f} emBreve />
              const ff = f as FonteDoCatalogo & { id: IdDaFonte }
              const c = conexaoDe(ff.id)
              return <CartaoDeFonte key={f.nome} fonte={ff} conexao={c} resumo={resumos[ff.id]} carregando={!dados} acoes={acoesDe(ff, c)} />
            })}
          </GrupoEmCartoes>
        ))}
        {erro && !dados && <p className="text-sm text-muted-foreground">Não foi possível ler as conexões agora. Recarregue a página para tentar de novo.</p>}
      </div>

      {mostra("ia") && (
        <Card>
          <CardContent className={MEDIDA}>
            <div className={GRADE}>
              <GrupoDaIa espaco={empresa.espaco} dados={ia.dados} erro={ia.erro} recarregar={ia.recarregar} avisar={avisar} />
            </div>
          </CardContent>
        </Card>
      )}

      {dialogo?.tipo === "meta" && (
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
      {dialogo?.tipo === "fonte" && fonteDoDialogo && (
        <ConectarFonteDialog
          key={dialogo.n}
          empresa={empresa}
          fonte={fonteDoDialogo as FonteDoCatalogo & { id: Exclude<IdDaFonte, "meta_ads"> }}
          passo={dialogo.passo}
          trocar={dialogo.trocar}
          contaAtual={conexaoDe(dialogo.fonte)?.contaId}
          aviso={dialogo.aviso}
          onClose={fecharDialogo}
          onConectada={() => void recarregar()}
        />
      )}

      <Dialog open={!!desconectando} onOpenChange={(v) => { if (!v) setDesconectando(null) }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Desconectar {nomeDesconectando}?</DialogTitle>
            <DialogDescription>Os dados {fonteDesconectando ? com(fonteDesconectando, "d") : ""} param de atualizar em todas as telas. O que já foi importado fica, e dá para reconectar depois.</DialogDescription>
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
    </div>
  )
}

/** Um grupo de Integrações em cartões: o título, "adicional" quando é (PD-074), o que a categoria traz e a grade. */
function GrupoEmCartoes({ grupo, children }: { grupo: { id: Grupo; titulo: string; descricao: string; adicional?: boolean }; children: ReactNode }) {
  return (
    <section aria-labelledby={`grupo-${grupo.id}`} className="flex flex-col gap-3" data-grupo={grupo.id}>
      <div className="flex flex-col gap-0.5">
        <h2 id={`grupo-${grupo.id}`} className="text-sm font-semibold">
          {grupo.titulo}
          {grupo.adicional && <span className="font-normal text-muted-foreground"> · adicional</span>}
        </h2>
        <p className="text-xs text-muted-foreground">{grupo.descricao}</p>
      </div>
      <div className="grid grid-cols-1 gap-3 @xl:grid-cols-2 @4xl:grid-cols-3">{children}</div>
    </section>
  )
}
