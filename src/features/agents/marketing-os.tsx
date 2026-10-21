import { useCallback, useEffect, useMemo, useState } from "react"
import { Link, Outlet, useNavigate, useSearchParams } from "react-router"

import { useAgents } from "@/app/use-agents"
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet"
import { BarraDeConversas, type AcoesDaBarra } from "@/features/agents/barra-de-conversas"
import type { ValorDoMarketingOs } from "@/features/agents/use-marketing-os"
import { useDossie } from "@/lib/conta/dossie"
import { excluirConversa, fixarConversa, listarConversasDosAgentes, renomearConversa, useCatalogoDeAgentes, type ConversaNaLista, type EstadoDaIaDoAgente } from "@/lib/conta/agentes"
import { empresaAberta, type EmpresaReal } from "@/lib/conta/empresa-aberta"
import { useIa } from "@/lib/conta/ia"

// 06 Marketing OS (PD-090 · contratos 06 e 06.1): a moldura das duas telas, no padrão do ChatGPT e do Claude. À esquerda,
// a barra de conversas (no celular, um Sheet aberto pelo botão "Conversas" do topo); à direita, a área da conversa, que é
// a primeira tela de Agentes (/agents: o pedido no centro e os cartões · PD-141) ou a conversa com um agente
// (/agents/:agentId). O catálogo, o estado da IA, o dossiê e a lista vêm da API e passam para dentro pelo Outlet.

type Pendente = Pick<ConversaNaLista, "id"> & Partial<ConversaNaLista> & { em: number }

const ordenar = (a: ConversaNaLista, b: ConversaNaLista) => Number(b.fixada) - Number(a.fixada) || b.atualizada.localeCompare(a.atualizada)

export function MarketingOs() {
  if (!empresaAberta)
    return (
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-2">
        <h1 className="font-display text-2xl font-semibold">Agentes</h1>
        <p className="text-sm text-muted-foreground">
          Abra uma empresa para conversar com os agentes.{" "}
          <Link to="/" className="font-medium text-link underline-offset-2 hover:underline">
            Ir para o Início
          </Link>
        </p>
      </div>
    )
  return <Moldura empresa={empresaAberta} />
}

function Moldura({ empresa }: { empresa: EmpresaReal }) {
  const { dados: catalogo, erro: erroDoCatalogo, recarregar: lerCatalogo } = useCatalogoDeAgentes(empresa.id)
  // Se a IA está ligada (PD-088 · PD-131); a API manda junto o modelo, que diz se ele lê imagem.
  const { dados, recarregar: lerIa } = useIa(empresa.id)
  const { dados: dossie } = useDossie(empresa.id)
  const ia = dados as EstadoDaIaDoAgente | null
  const { favorites, toggleFavorite } = useAgents()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const ativa = params.get("conversa")
  const [abertas, setAbertas] = useState(false)

  // A busca vai ao servidor (sem acento, no título), um instante depois de a pessoa parar de digitar.
  const [busca, setBusca] = useState("")
  const [termo, setTermo] = useState("")
  useEffect(() => {
    const t = window.setTimeout(() => setTermo(busca.trim().slice(0, 80)), 250)
    return () => window.clearTimeout(t)
  }, [busca])

  const [lista, setLista] = useState<{ termo: string; conversas: ConversaNaLista[] } | null>(null)
  const [erroDaLista, setErroDaLista] = useState<string | null>(null)
  const [versao, setVersao] = useState(0)
  // A conversa nova aparece na barra no primeiro envio, antes de o servidor gravar (e o título gerado, quando chega).
  const [pendentes, setPendentes] = useState<Record<string, Pendente>>({})

  useEffect(() => {
    let vivo = true
    void listarConversasDosAgentes(empresa.id, termo || undefined).then((r) => {
      if (!vivo) return
      if (!r.ok) return setErroDaLista(r.erro)
      setErroDaLista(null)
      setLista({ termo, conversas: r.dados.conversas })
      // O que o servidor já gravou deixa de ser pendente; o que ele ainda não tem fica até dois minutos.
      setPendentes((p) => {
        const agora = Date.now()
        const resto = Object.entries(p).filter(([id, x]) => {
          const s = r.dados.conversas.find((c) => c.id === id)
          if (agora - x.em > 120_000) return false
          return !s || (x.atualizada !== undefined && Date.parse(s.atualizada) < Date.parse(x.atualizada) - 60_000)
        })
        return resto.length === Object.keys(p).length ? p : Object.fromEntries(resto)
      })
    })
    return () => {
      vivo = false
    }
  }, [empresa.id, termo, versao])

  const lerConversas = useCallback(() => setVersao((v) => v + 1), [])
  const anotarConversa = useCallback((c: Pick<ConversaNaLista, "id"> & Partial<ConversaNaLista>) => {
    setPendentes((p) => ({ ...p, [c.id]: { ...p[c.id], ...c, em: Date.now() } }))
  }, [])

  const conversas = useMemo(() => {
    if (!lista) return null
    const base = lista.conversas.map((c) => (pendentes[c.id] ? { ...c, ...pendentes[c.id] } : c))
    // Com busca, a lista é a do servidor; sem ela, a conversa que ele ainda não gravou entra no topo.
    const novas = lista.termo
      ? []
      : Object.values(pendentes)
          .filter((p): p is Pendente & ConversaNaLista => !lista.conversas.some((c) => c.id === p.id) && !!p.titulo && !!p.agente && !!p.atualizada)
          .map((p) => ({ id: p.id, titulo: p.titulo, agente: p.agente, atualizada: p.atualizada, criada: p.criada ?? p.atualizada, fixada: p.fixada ?? false, salva: p.salva ?? false }))
    return [...novas, ...base].sort(ordenar)
  }, [lista, pendentes])

  const mudar = useCallback((id: string, f: (c: ConversaNaLista) => ConversaNaLista | null) => {
    setLista((l) => (l ? { ...l, conversas: l.conversas.flatMap((c) => (c.id === id ? (f(c) ?? []) : [c])) } : l))
    setPendentes((p) => {
      if (!p[id]) return p
      const x = f({ fixada: false, salva: false, titulo: "", agente: "", atualizada: "", criada: "", ...p[id] })
      if (x) return { ...p, [id]: { ...p[id], titulo: x.titulo, fixada: x.fixada } }
      const resto = { ...p }
      delete resto[id]
      return resto
    })
  }, [])

  const acoes: AcoesDaBarra = {
    renomear: async (c, titulo) => {
      const r = await renomearConversa(c.id, titulo)
      if (r.ok) mudar(c.id, (x) => ({ ...x, titulo }))
      return r.ok
    },
    fixar: async (c) => {
      const r = await fixarConversa(c.id, !c.fixada)
      if (r.ok) mudar(c.id, (x) => ({ ...x, fixada: !c.fixada }))
      return r.ok
    },
    excluir: async (c) => {
      const r = await excluirConversa(c.id)
      if (!r.ok) return false
      mudar(c.id, () => null)
      if (c.id === ativa) navigate("/agents", { replace: true })
      return true
    },
  }

  const agenteDe = useCallback((id: string | undefined) => (id ? catalogo?.agentes.find((a) => a.id === id) : undefined), [catalogo])
  const nomeDoAgente = (id: string) => agenteDe(id)?.nome ?? "Agente"

  const valor: ValorDoMarketingOs = {
    empresa,
    catalogo,
    erroDoCatalogo,
    lerCatalogo,
    ia,
    lerIa,
    dossie,
    agenteDe,
    anotarConversa,
    lerConversas,
    abrirConversas: () => setAbertas(true),
    favoritos: favorites,
    alternarFavorito: toggleFavorite,
  }

  const barra = (onNavegar?: () => void) => (
    <BarraDeConversas
      conversas={conversas}
      carregando={!lista && !erroDaLista}
      erro={erroDaLista}
      busca={busca}
      onBusca={setBusca}
      ativa={ativa}
      nomeDoAgente={nomeDoAgente}
      acoes={acoes}
      onNavegar={onNavegar}
    />
  )

  return (
    // A conversa é a página (PD-076): a moldura ocupa o miolo inteiro, sem cartão em volta. Com o aviso de uma vez da shell
    // visível logo acima (uma linha e a margem), a moldura começa abaixo dele e encolhe o mesmo tanto: sem cobrir o aviso e
    // sem segunda rolagem.
    <div className="-mx-(--margem-pagina) -mt-(--margem-pagina) -mb-8 flex h-[calc(100svh-3.5rem)] min-h-[32rem] bg-background [p:not(.sr-only)+&]:mt-0 [p:not(.sr-only)+&]:h-[calc(100svh-7.25rem)]">
      <aside aria-label="Conversas com os agentes" className="hidden w-[260px] shrink-0 flex-col border-r bg-canvas md:flex">
        {barra()}
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <Outlet context={valor} />
      </div>
      <Sheet open={abertas} onOpenChange={setAbertas}>
        <SheetContent side="left" className="w-[85vw] max-w-[300px] gap-0 bg-canvas p-0 pt-12">
          <SheetTitle className="sr-only">Conversas</SheetTitle>
          <SheetDescription className="sr-only">As suas conversas com os agentes.</SheetDescription>
          {barra(() => setAbertas(false))}
        </SheetContent>
      </Sheet>
    </div>
  )
}
