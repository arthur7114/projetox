import { useState } from "react"
import { Link } from "react-router"

import { StatusBadge } from "@/components/domain/status-badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { ConectarMetaDialog } from "@/features/integrations/conectar-meta-dialog"
import { haQuanto, ROTULO_DO_ESTADO, useConexoes, type Conexao } from "@/features/integrations/conexoes-dados"
import { LogoDaFonte } from "@/features/integrations/logo-da-fonte"
import type { EmpresaReal } from "@/lib/conta/empresa-aberta"
import { cn } from "@/lib/utils"
import { TIPO } from "@/styles/tipo"

// 12 Configurações › Espaço de trabalho › Sistemas integrados (PD-128): o canto que lista o que está conectado na empresa
// e leva a Integrações, com o atalho "Trocar conta da Meta" (o Arthur procurou aqui primeiro). Conectar, tentar de novo e
// desconectar seguem em Integrações.

const NOME_DA_FONTE: Record<string, string> = {
  meta_ads: "Meta Ads",
  ga4: "GA4",
  google_analytics: "GA4",
  search_console: "Search Console",
  nuvemshop: "Nuvemshop",
  rd_station_crm: "RD Station CRM",
  hubspot: "HubSpot",
  google_ads: "Google Ads",
  shopify: "Shopify",
}
const nomeDaFonte = (f: string) => NOME_DA_FONTE[f] ?? f.replace(/_/g, " ").replace(/^./, (x) => x.toUpperCase())

const LINK = "font-medium text-link underline-offset-4 hover:underline"

export function SistemasIntegrados({ empresa }: { empresa: EmpresaReal }) {
  const { dados, erro, recarregar } = useConexoes(empresa.id)
  const [trocando, setTrocando] = useState(0)
  const conectadas = (dados?.conexoes ?? []).filter((c) => c.estado !== "desconectada" && c.estado !== "autorizada")
  const meta = conectadas.find((c) => c.fonte === "meta_ads")
  const admin = empresa.perfil === "administrador"

  return (
    <Card className="shadow-e1 ring-0">
      <CardHeader className="flex flex-row flex-wrap items-baseline justify-between gap-2">
        <CardTitle className={TIPO.secao}>Sistemas integrados</CardTitle>
        <Link to="/integrations" className={cn(LINK, "text-sm")}>
          Abrir Integrações
        </Link>
      </CardHeader>
      <CardContent className="flex flex-col gap-3 text-sm">
        {!dados ? (
          erro ? (
            <div className="flex flex-col items-start gap-2">
              <p className="text-muted-foreground">Não foi possível ler as conexões agora.</p>
              <Button variant="outline" size="xs" onClick={() => void recarregar()}>
                Tentar de novo
              </Button>
            </div>
          ) : (
            <div className="flex flex-col gap-2" aria-busy>
              <Skeleton className="h-4 w-64" />
              <Skeleton className="h-4 w-48" />
            </div>
          )
        ) : conectadas.length === 0 ? (
          <p className="text-muted-foreground">
            Nenhum sistema conectado na {empresa.nome}. A Meta Ads, o GA4, a loja e o CRM se conectam em{" "}
            <Link to="/integrations" className={LINK}>
              Integrações
            </Link>
            .
          </p>
        ) : (
          <ul className="flex flex-col divide-y divide-border/70">
            {conectadas.map((c) => (
              <Linha key={c.id} c={c} />
            ))}
          </ul>
        )}
        {meta && admin && (
          <div>
            <Button variant="outline" size="sm" onClick={() => setTrocando((n) => n + 1)}>
              Trocar conta da Meta
            </Button>
          </div>
        )}
      </CardContent>
      {trocando > 0 && meta && (
        <ConectarMetaDialog key={trocando} empresa={empresa} passo={1} trocar contaAtual={meta.contaId} onClose={() => setTrocando(0)} onConectada={() => void recarregar()} />
      )}
    </Card>
  )
}

function Linha({ c }: { c: Conexao }) {
  const nome = nomeDaFonte(c.fonte)
  return (
    <li className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-0.5 py-3 first:pt-0 last:pb-0">
      <LogoDaFonte nome={nome} tamanho="sm" />
      <span className="flex min-w-0 flex-col">
        <span className="font-medium">{nome}</span>
        <span className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
          {c.estado === "ativa" && <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-good-mark" />}
          <span className="truncate">{[c.contaNome, c.ultimaSincronizacaoEm && `sincronizou ${haQuanto(c.ultimaSincronizacaoEm)}`].filter(Boolean).join(", ")}</span>
        </span>
      </span>
      <StatusBadge status={ROTULO_DO_ESTADO[c.estado]} />
    </li>
  )
}
