import { ChevronDown } from "lucide-react"
import { useState, type ReactNode } from "react"
import { NavLink, useSearchParams } from "react-router"

import { ExplorerSubNav } from "@/components/domain/explorer-controls"
import { TelaQueNaoCarregou } from "@/components/domain/falha-de-leitura"
import { StatusNote } from "@/components/domain/status-note"
import { SUBNAV_ACTIVE, SUBNAV_ITEM } from "@/components/domain/subnav"
import { useAskScreenContext } from "@/components/shell/ask-context"
import { CabecalhoDaPagina } from "@/components/shell/cabecalho-da-pagina"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Skeleton } from "@/components/ui/skeleton"
import { ABAS_DO_GEO, comColeta } from "@/features/geo/abas"
import { ConfigurarDoGeo } from "@/features/geo/configurar"
import { useNota, type Avisar } from "@/features/geo/use-nota"
import type { EmpresaReal } from "@/lib/conta/empresa-aberta"
import { dataCurta, diaDaSemana, porcento, NOME_DO_MOTOR, rodarAgora, textoDoErro, useMonitorDeGeo, type MonitorDeGeo } from "@/lib/conta/geo"
import { cn } from "@/lib/utils"

// A área do Monitor de GEO/AEO (PD-220 · contrato 17G): o cabeçalho comum às abas (Visão geral, Perguntas, Ações), com a
// coleta escolhida no seletor (`?coleta=`, a comparação é sempre com a anterior a ela), Configurar em gaveta
// (`?configurar=1`) e Rodar agora com o motivo quando está bloqueado. Cada aba é uma rota e recebe o dado pronto.

export const TITULO_DO_GEO = "Sua marca nas respostas das IAs"

export type ContextoDoGeo = {
  empresa: EmpresaReal
  dados: MonitorDeGeo
  recarregar: () => Promise<void>
  avisar: Avisar
  /** A coleta escolhida no seletor (nulo: a última). */
  coleta: string | null
  abrirConfigurar: () => void
}

export function AreaDoGeo({ empresa, children }: { empresa: EmpresaReal; children: (c: ContextoDoGeo) => ReactNode }) {
  const [params, setParams] = useSearchParams()
  const coleta = params.get("coleta")
  const { dados, erro, carregando, recarregar } = useMonitorDeGeo(empresa.id, coleta)
  const { nota, avisar, limpar } = useNota()
  const p = dados?.painel ?? null
  useAskScreenContext(
    "Monitor de GEO/AEO",
    p
      ? [
          `Presença da marca nas respostas das IAs: ${porcento(p.presenca.valor)} (${p.respostas.validas} respostas, coleta de ${dataCurta(p.rodada.em)})`,
          `Participação entre as marcas acompanhadas: ${porcento(p.participacao.valor)}`,
          ...p.porMotor.map((m) => `${NOME_DO_MOTOR[m.motor]}: ${porcento(m.presenca.valor)}`),
          ...(dados?.acoes.filter((a) => a.estado === "a_fazer" || a.estado === "andamento").slice(0, 3).map((a) => `Ação aberta: ${a.titulo}`) ?? []),
        ]
      : ["Monitor de GEO/AEO sem coleta ainda"],
  )
  const mudar = (chave: string, valor: string | null) =>
    setParams(
      (atual) => {
        const n = new URLSearchParams(atual)
        if (valor) n.set(chave, valor)
        else n.delete(chave)
        return n
      },
      { replace: chave === "configurar" },
    )

  if (carregando && !dados) return <Carregando />
  if (!dados) return <TelaQueNaoCarregou titulo={TITULO_DO_GEO} oque="o monitor" erro={erro} tentar={recarregar} />
  const desfazer = nota?.desfazer
  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-8">
      <CabecalhoDoGeo
        dados={dados}
        empresa={empresa.id}
        recarregar={recarregar}
        coleta={coleta}
        escolher={(id) => mudar("coleta", id)}
        abrirConfigurar={() => mudar("configurar", "1")}
        nota={
          <StatusNote
            className={cn("max-sm:static max-sm:mt-0 max-sm:w-full max-sm:justify-start", !nota && "max-sm:hidden")}
            message={nota?.texto}
            action={
              desfazer
                ? {
                    label: "Desfazer",
                    onClick: () => {
                      limpar()
                      void desfazer()
                    },
                  }
                : null
            }
          />
        }
      />
      {children({ empresa, dados, recarregar, avisar, coleta, abrirConfigurar: () => mudar("configurar", "1") })}
      <ConfigurarDoGeo aberto={params.get("configurar") === "1"} fechar={() => mudar("configurar", null)} empresa={empresa} dados={dados} recarregar={recarregar} avisar={avisar} />
    </div>
  )
}

function Carregando() {
  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-8" aria-busy="true" aria-label="Carregando o monitor">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-3 w-32" />
        <Skeleton className="h-8 w-80" />
        <Skeleton className="h-4 w-72" />
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-40 rounded-xl" />
        ))}
      </div>
      <Skeleton className="h-80 rounded-xl" />
    </div>
  )
}

function CabecalhoDoGeo({
  dados,
  empresa,
  recarregar,
  coleta,
  escolher,
  abrirConfigurar,
  nota,
}: {
  dados: MonitorDeGeo
  empresa: string
  recarregar: () => Promise<void>
  coleta: string | null
  escolher: (id: string | null) => void
  abrirConfigurar: () => void
  nota: ReactNode
}) {
  const [rodando, setRodando] = useState(false)
  const [falha, setFalha] = useState<string | null>(null)
  const [agora] = useState(Date.now)
  const ativas = dados.perguntas.filter((q) => q.ativa).length
  const ias = dados.monitor.motores.length
  const concorrentes = dados.marcas.filter((m) => m.tipo === "concorrente").length
  const prontas = dados.rodadas.filter((r) => r.estado === "pronta")
  const mostrada = dados.painel ? prontas.find((r) => r.id === dados.painel?.rodada.id) : undefined
  const abertas = dados.acoes.filter((a) => a.estado === "a_fazer" || a.estado === "andamento").length
  const partes = [
    `${ativas} ${ativas === 1 ? "pergunta" : "perguntas"} em ${ias} ${ias === 1 ? "IA" : "IAs"}`,
    `${concorrentes} ${concorrentes === 1 ? "concorrente" : "concorrentes"}`,
    // A coleta mostrada com respostas que falharam (PD-221): o número fica honesto sobre a base.
    mostrada && mostrada.falhas > 0 ? `${mostrada.falhas} de ${mostrada.respostas} respostas falharam` : null,
    dados.monitor.ativo && dados.monitor.proximaEm ? `próxima ${diaDaSemana(dados.monitor.proximaEm)}` : "agenda desligada",
  ].filter(Boolean)
  const podeEm = dados.podeRodarEm ? new Date(dados.podeRodarEm) : null
  const bloqueio =
    dados.coleta === "pendente" ? "A coleta ainda não está configurada."
    : dados.coleta === "parada" ? "A coleta está parada do nosso lado."
    : ativas === 0 ? "Ligue uma pergunta antes."
    : !podeEm ? "Há uma coleta em andamento."
    : podeEm.getTime() > agora ? `De novo a partir de ${podeEm.toLocaleString("pt-BR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" }).replace(".", "")}.`
    : null

  const rodar = async () => {
    setRodando(true)
    setFalha(null)
    const r = await rodarAgora(empresa)
    setRodando(false)
    if (!r.ok) setFalha(textoDoErro(r.erro))
    await recarregar()
  }

  return (
    <CabecalhoDaPagina
      // z-30: a StatusNote flutua abaixo do cabeçalho, por cima das abas que grudam (z-20).
      className="relative z-30 -mb-4"
      caminho={[{ rotulo: "Monitor de GEO/AEO" }]}
      titulo={TITULO_DO_GEO}
      resumo={partes.join(" · ")}
      acoes={
        <div className="flex flex-col items-end gap-1 max-sm:items-start">
          <div className="flex flex-wrap items-center gap-2">
            {prontas.length > 1 && (
              <DropdownMenu>
                <DropdownMenuTrigger render={<Button variant="ghost" size="sm" className="gap-1 font-normal text-ink-2" aria-label="Coleta" />}>
                  Coleta de {dataCurta(mostrada?.criadaEm ?? prontas[0].criadaEm)}
                  <ChevronDown aria-hidden className="size-3.5 text-muted-foreground" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="min-w-48">
                  <DropdownMenuGroup>
                    <DropdownMenuLabel>Comparada com a anterior</DropdownMenuLabel>
                    <DropdownMenuRadioGroup value={coleta ?? prontas[0].id} onValueChange={(v) => escolher(v === prontas[0].id ? null : String(v))}>
                      {prontas.map((r, i) => (
                        <DropdownMenuRadioItem key={r.id} value={r.id} closeOnClick>
                          {dataCurta(r.criadaEm)}
                          {i === 0 ? " · a última" : ""}
                        </DropdownMenuRadioItem>
                      ))}
                    </DropdownMenuRadioGroup>
                  </DropdownMenuGroup>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
            <Button size="sm" variant="outline" onClick={abrirConfigurar}>
              Configurar
            </Button>
            {dados.perguntas.length > 0 && (
              <Button size="sm" onClick={() => void rodar()} disabled={rodando || !!bloqueio} aria-busy={rodando} aria-describedby={bloqueio ? "geo-bloqueio" : undefined}>
                {rodando ? "Pedindo…" : "Rodar agora"}
              </Button>
            )}
          </div>
          {dados.perguntas.length > 0 && (bloqueio || falha) && (
            <p id="geo-bloqueio" className={cn("text-xs", falha ? "text-bad" : "text-muted-foreground")} role={falha ? "alert" : undefined}>
              {falha ?? bloqueio}
            </p>
          )}
          {nota}
        </div>
      }
      abas={
        <ExplorerSubNav label="Monitor de GEO/AEO">
          {ABAS_DO_GEO.map((a) => (
            <NavLink key={a.to} to={comColeta(a.to, coleta)} end className={({ isActive }) => (isActive ? SUBNAV_ACTIVE : SUBNAV_ITEM)}>
              {a.rotulo}
              {a.to === "/geo/acoes" && abertas > 0 && <span className="ml-1.5 text-xs text-muted-foreground tabular-nums">{abertas}</span>}
            </NavLink>
          ))}
        </ExplorerSubNav>
      }
    />
  )
}
