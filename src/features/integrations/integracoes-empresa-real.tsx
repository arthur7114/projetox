import { Check, RefreshCw, Search, X } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { useSearchParams } from "react-router"

import { EstadoVazio } from "@/components/domain/estado-vazio"
import { StatusNote } from "@/components/domain/status-note"
import { Cascata, ItemEmCascata } from "@/components/movimento/cascata"
import { useAskScreenContext } from "@/components/shell/ask-context"
import { CabecalhoDaPagina } from "@/components/shell/cabecalho-da-pagina"
import { Alert, AlertAction, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { CartaoCarregando, CartaoDeFonte } from "@/features/integrations/cartao-de-fonte"
import { rotuloDoEstado } from "@/features/integrations/estado-da-fonte"
import { ConectarFonteDialog, type AvisoDaFonte } from "@/features/integrations/conectar-fonte-dialog"
import { ConectarMetaDialog, type AvisoDoRetorno, type PassoInicial } from "@/features/integrations/conectar-meta-dialog"
import { useConexoes, useResumosDasFontes, type Conexao } from "@/features/integrations/conexoes-dados"
import { CATALOGO, com, ehFonteNova, flexao, fonteDoCatalogo, GRUPOS, NOME_DA_FONTE, type FonteDoCatalogo, type IdDaFonte } from "@/features/integrations/fontes"
import { GrupoDeFontes } from "@/features/integrations/grupo-de-fontes"
import { GrupoDaIa } from "@/features/integrations/ia-do-espaco"
import { GRADE_DE_CARTOES, MEDIDA } from "@/features/integrations/lista"
import { chamarApi } from "@/lib/conta/api"
import type { EmpresaReal } from "@/lib/conta/empresa-aberta"
import { nomeDoModelo, trocarCodigoDaIa, useIaDoEspaco } from "@/lib/conta/ia"
import { cn } from "@/lib/utils"
import { TIPO } from "@/styles/tipo"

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

/** Para a busca: sem acento e sem caixa. */
const normalizar = (t: string) => t.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase()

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
  // Sem conector, ou com o conector sem o app neste deploy: "Em breve" (PD-095). Na demonstração, some (PD-231).
  const real = (f: FonteDoCatalogo) => !!f.id && (disponivel(f.id) || !!conexaoDe(f.id))
  const aparece = (f: FonteDoCatalogo) => !empresa.demonstracao || real(f)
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

  const [busca, setBusca] = useState("")
  const sincronizarAgora = async (id: IdDaFonte) => {
    const r = await chamarApi(`/api/empresas/${empresa.id}/fontes/${id}/sincronizar`, { method: "POST" })
    if (!r.ok) {
      avisar("Não foi possível pedir a sincronização agora.")
      return false
    }
    // A sincronização roda no servidor: o frescor do cartão chega na próxima leitura.
    window.setTimeout(() => void recarregar(), 4000)
    return true
  }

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
          <Button size="xs" variant={f.id === "meta_ads" ? "default" : "outline"} onClick={conectar} aria-label={`Conectar ${nome}`}>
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
          <Button variant="outline" size="xs" onClick={trocar} aria-label={`${rotuloTrocar} de ${nome}`}>
            {rotuloTrocar}
          </Button>
        )}
        {c && !["desconectada", "autorizada"].includes(c.estado) && (
          <Button variant="ghost" size="xs" onClick={() => setDesconectando(f.id)} disabled={ocupado} aria-label={`Desconectar ${nome}`}>
            Desconectar
          </Button>
        )}
      </>
    )
  }

  // A busca filtra pelo nome, pelo que a fonte traz e pela categoria (sem acento, sem caixa).
  const termo = normalizar(busca.trim())
  const acha = (f: FonteDoCatalogo) => !termo || normalizar(`${f.nome} ${f.traz} ${GRUPOS.find((g) => g.id === f.categoria)?.titulo ?? ""}`).includes(termo)
  const iaAcha = !termo || ["inteligencia artificial", "openrouter", "anthropic", "openai", "claude", "chatgpt", "modelo"].some((p) => p.includes(termo) || termo.includes(p))

  const ehConectada = (f: FonteDoCatalogo) => !!f.id && !!conexaoDe(f.id) && conectada(conexaoDe(f.id)!)
  // Em "Todas", as conectadas sobem para o topo (direção visual › Integrações); numa categoria, vêm primeiro nela.
  const noTopo = categoria === "todas" ? CATALOGO.filter((f) => ehConectada(f) && acha(f)) : []
  const grupos = GRUPOS.filter((g) => mostra(g.id))
    .map((g) => ({
      ...g,
      fontes: CATALOGO.filter((f) => f.categoria === g.id && acha(f) && aparece(f) && !noTopo.includes(f)).sort((x, y) => Number(ehConectada(y)) - Number(ehConectada(x))),
    }))
    .filter((g) => g.fontes.length > 0)
  const mostraIa = mostra("ia") && iaAcha
  const nada = !!dados && noTopo.length === 0 && grupos.length === 0 && !mostraIa

  const cartao = (f: FonteDoCatalogo, largo = false) => {
    if (!real(f)) return <CartaoDeFonte fonte={f} emBreve />
    const ff = f as FonteDoCatalogo & { id: IdDaFonte }
    const c = conexaoDe(ff.id)
    return (
      <CartaoDeFonte
        fonte={ff}
        conexao={c}
        resumo={resumos[ff.id]}
        acoes={acoesDe(ff, c)}
        sincronizar={admin && c?.estado === "ativa" ? <SincronizarAgora nome={ff.nome} aoPedir={() => sincronizarAgora(ff.id)} /> : null}
        largo={largo}
      />
    )
  }
  const fonteDoDialogo = dialogo?.tipo === "fonte" ? fonteDoCatalogo(dialogo.fonte) : undefined
  const fonteDesconectando = desconectando ? fonteDoCatalogo(desconectando) : undefined
  const nomeDesconectando = fonteDesconectando?.nome ?? ""
  // A ordem na tela, para a cascata de entrada (até o oitavo cartão).
  const ordem = [...noTopo, ...grupos.flatMap((g) => g.fontes)]

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <div className="relative flex flex-col gap-4">
        <CabecalhoDaPagina
          titulo="Integrações"
          resumo={dados ? resumo : erro ? "Não foi possível ler as fontes agora." : <span data-slot="skeleton" className="inline-block h-4 w-56 rounded-md align-middle" />}
          acoes={
            <InputGroup className="h-8 w-56 bg-card sm:w-64">
              <InputGroupAddon>
                <Search aria-hidden />
              </InputGroupAddon>
              <InputGroupInput type="search" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar fonte" aria-label="Buscar fonte" />
              {busca && (
                <InputGroupAddon align="inline-end">
                  <InputGroupButton size="icon-xs" onClick={() => setBusca("")} aria-label="Limpar busca">
                    <X />
                  </InputGroupButton>
                </InputGroupAddon>
              )}
            </InputGroup>
          }
          abas={
            <Tabs value={categoria} onValueChange={(v) => escolherCategoria(v as Categoria)}>
              <TabsList aria-label="Categoria">
                {CATEGORIAS.map((c) => (
                  <TabsTrigger key={c.id} value={c.id}>
                    {c.nome}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
          }
        />
        <StatusNote message={nota} />
      </div>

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

      <div className={cn(MEDIDA, "flex flex-col gap-8")} data-slot="connections">
        {!dados ? (
          erro ? (
            <div className="flex flex-col items-start gap-2">
              <p className={cn(TIPO.corpo, "text-muted-foreground")}>Não foi possível ler as conexões agora.</p>
              <Button variant="outline" size="xs" onClick={() => void recarregar()}>
                Tentar de novo
              </Button>
            </div>
          ) : (
            // Esqueleto com a geometria da tela: o título do grupo e os cartões.
            GRUPOS.filter((g) => mostra(g.id)).map((g) => (
              <div key={g.id} className="flex flex-col gap-3" aria-hidden>
                <Skeleton className="h-5 w-32" />
                <div className={GRADE_DE_CARTOES}>
                  {CATALOGO.filter((f) => f.categoria === g.id).map((f) => (
                    <CartaoCarregando key={f.nome} />
                  ))}
                </div>
              </div>
            ))
          )
        ) : (
          <Cascata>
            {noTopo.length > 0 && (
              <GrupoDeFontes id="conectadas" titulo="Conectadas" descricao="Sincronizam sozinhas, de hora em hora.">
                <div className={GRADE_DE_CARTOES}>
                  {/* Uma conectada só ocupa a linha inteira, com o número ao lado (sem o vazio à direita). */}
                  {noTopo.map((f) => (
                    <ItemEmCascata key={f.nome} i={ordem.indexOf(f)} className={cn(real(f) ? "h-full" : "self-start", noTopo.length === 1 && "col-span-full")}>
                      {cartao(f, noTopo.length === 1)}
                    </ItemEmCascata>
                  ))}
                </div>
              </GrupoDeFontes>
            )}
            {grupos.map((g) => (
              <GrupoDeFontes key={g.id} id={g.id} titulo={g.titulo} descricao={g.descricao} adicional={g.adicional}>
                <div className={GRADE_DE_CARTOES}>
                  {g.fontes.map((f) => (
                    <ItemEmCascata key={f.nome} i={ordem.indexOf(f)} className={real(f) ? "h-full" : "self-start"}>
                      {cartao(f)}
                    </ItemEmCascata>
                  ))}
                </div>
              </GrupoDeFontes>
            ))}
          </Cascata>
        )}
        {nada && (
          <EstadoVazio
            titulo={`Nenhuma fonte com “${busca.trim()}”`}
            forma="grade"
            acao={
              <Button variant="outline" size="sm" onClick={() => setBusca("")}>
                Limpar busca
              </Button>
            }
          >
            Busque pelo nome do sistema ou pelo que ele traz, como campanhas, pedidos ou negócios.
          </EstadoVazio>
        )}
      </div>

      {mostraIa && (
        <div className={MEDIDA}>
          <GrupoDaIa espaco={empresa.espaco} dados={ia.dados} erro={ia.erro} recarregar={ia.recarregar} avisar={avisar} />
        </div>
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

/**
 * Sincronizar agora (direção visual › Integrações): o botão gira enquanto o pedido vai e vira ✓ quando a fila aceita. A
 * sincronização roda no servidor; o frescor do cartão se atualiza quando ela termina.
 */
function SincronizarAgora({ nome, aoPedir }: { nome: string; aoPedir: () => Promise<boolean> }) {
  const [fase, setFase] = useState<"parado" | "girando" | "feito">("parado")
  const vivo = useRef(true)
  useEffect(() => {
    vivo.current = true
    return () => {
      vivo.current = false
    }
  }, [])
  const pedir = async () => {
    if (fase !== "parado") return
    setFase("girando")
    // Gira pelo menos uma volta, mesmo quando a API responde na hora.
    const [ok] = await Promise.all([aoPedir(), new Promise((r) => window.setTimeout(r, 700))])
    if (!vivo.current) return
    setFase(ok ? "feito" : "parado")
    if (ok) window.setTimeout(() => vivo.current && setFase("parado"), 1400)
  }
  return (
    <Button variant="ghost" size="icon-xs" onClick={() => void pedir()} aria-busy={fase === "girando"} aria-label={fase === "feito" ? "Sincronização pedida" : `Sincronizar agora ${nome}`} className="-my-1 ml-auto text-muted-foreground hover:text-foreground">
      {fase === "feito" ? <Check className="text-good" /> : <RefreshCw className={cn(fase === "girando" && "motion-safe:animate-spin")} />}
    </Button>
  )
}
