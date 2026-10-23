import { useState } from "react"

import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { textoDoErro } from "@/features/dashboards/textos"
import {
  pedacoDoNome,
  rotuloDoTipo,
  salvarPadraoDeNomes,
  tirarPadraoDeNomes,
  TIPOS_DE_CAMPANHA,
  usePadraoDeNomes,
  usePadroesDoEspaco,
  useTaxonomia,
  type PadraoDeNomes,
  type TipoDeCampanha,
} from "@/lib/conta/dashboards"
import type { EmpresaReal } from "@/lib/conta/empresa-aberta"
import { TIPO } from "@/styles/tipo"

// O padrão de nomes (PD-213 · Dados da empresa › Padrão de nomes): a agência diz como nomeia as campanhas
// ("VD_TENIS_REMARKETING") e a The Growth lê o tipo pelo nome, inclusive nas campanhas novas da sincronização. A pessoa
// escolhe o separador e o pedaço que tem o tipo; a tela lista os pedaços que as campanhas da conta têm ali, e cada um
// ganha um tipo (ou fica sem). A tag da Taxonomia vale acima do padrão; sem tag nem termo, vale o objetivo da Meta Ads.
// Só o Administrador muda; quem é Membro vê. "Copiar de outra empresa" traz o padrão de outra empresa do espaço para o
// rascunho (a agência que nomeia igual em todos os clientes); vale depois de salvar.

const SEPARADORES = [
  { id: "_", rotulo: "Sublinhado ( _ )" },
  { id: "|", rotulo: "Barra ( | )" },
  { id: "-", rotulo: "Hífen ( - )" },
  { id: ".", rotulo: "Ponto ( . )" },
  { id: "/", rotulo: "Barra inclinada ( / )" },
]
const ORDINAIS = ["1º", "2º", "3º", "4º", "5º", "6º", "7º", "8º"]
/** Quantos pedaços diferentes a tela lista; o resto fica sem tipo pelo nome. */
const MAXIMO_DE_TERMOS = 40

type Rascunho = { separador: string; posicao: number; termos: Record<string, TipoDeCampanha> }

/** O separador que mais corta os nomes em dois pedaços ou mais (o palpite para quem ainda não tem padrão). */
function separadorProvavel(nomes: string[]): string {
  let melhor = SEPARADORES[0].id
  let max = 0
  for (const { id } of SEPARADORES) {
    const n = nomes.filter((x) => x.split(id).length > 1).length
    if (n > max) [melhor, max] = [id, n]
  }
  return melhor
}

export function PadraoDeNomesDaEmpresa({ empresa, avisar }: { empresa: EmpresaReal; avisar: (texto: string) => void }) {
  const admin = empresa.perfil === "administrador"
  const { dados: salvo, erro: erroDoPadrao, recarregar: lerPadrao } = usePadraoDeNomes(empresa.id)
  const { dados: tax, erro: erroDasCampanhas, recarregar: lerCampanhas } = useTaxonomia(empresa.id, true)
  const { dados: doEspaco } = usePadroesDoEspaco(empresa.id, admin)
  const [rascunho, setRascunho] = useState<Rascunho | null>(null)
  const [ocupado, setOcupado] = useState<"salvar" | "tirar" | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)

  const campanhas = tax?.campanhas ?? []
  const padrao: PadraoDeNomes | null = salvo?.padrao ?? null
  // O que está na tela: o rascunho, senão o salvo, senão o palpite (o separador mais comum, no 1º pedaço, sem termos).
  const atual: Rascunho = rascunho ?? (padrao ? { separador: padrao.separador, posicao: padrao.posicao, termos: padrao.termos } : { separador: separadorProvavel(campanhas.map((c) => c.nomeDaMeta)), posicao: 1, termos: {} })
  const mudou = rascunho !== null
  const mudar = (d: Partial<Rascunho>) => {
    setAviso(null)
    setRascunho({ ...atual, ...d })
  }

  // Os pedaços que as campanhas têm na posição escolhida, do mais usado ao menos; o exemplo guarda a grafia da Meta.
  const pedacos = new Map<string, { exemplo: string; campanhas: number }>()
  for (const c of campanhas) {
    const termo = pedacoDoNome(c.nomeDaMeta, atual.separador, atual.posicao)
    if (!termo) continue
    const p = pedacos.get(termo)
    if (p) p.campanhas += 1
    else pedacos.set(termo, { exemplo: (c.nomeDaMeta.split(atual.separador)[atual.posicao - 1] ?? termo).trim(), campanhas: 1 })
  }
  const lista = [...pedacos.entries()].sort((a, b) => b[1].campanhas - a[1].campanhas || a[0].localeCompare(b[0])).slice(0, MAXIMO_DE_TERMOS)
  const comTipo = campanhas.filter((c) => atual.termos[pedacoDoNome(c.nomeDaMeta, atual.separador, atual.posicao)]).length
  const maximoDePedacos = Math.min(8, Math.max(1, ...campanhas.map((c) => c.nomeDaMeta.split(atual.separador).length)))
  const termosQueFaltam = Object.keys(atual.termos).filter((t) => !pedacos.has(t)).length
  const exemplo = campanhas.find((c) => c.nomeDaMeta.split(atual.separador).length > 1)?.nomeDaMeta

  const salvar = async () => {
    // Todos os termos do rascunho, também os que ainda não aparecem aqui (o padrão copiado vale para a campanha nova).
    const termos = atual.termos
    if (!Object.keys(termos).length) return setAviso("Ligue ao menos um pedaço a um tipo.")
    setOcupado("salvar")
    const r = await salvarPadraoDeNomes(empresa.id, { separador: atual.separador, posicao: atual.posicao, termos })
    setOcupado(null)
    if (!r.ok) return setAviso(textoDoErro(r.erro))
    setRascunho(null)
    await Promise.all([lerPadrao(), lerCampanhas()])
    avisar(`Padrão de nomes salvo: ${comTipo} ${comTipo === 1 ? "campanha ganha" : "campanhas ganham"} o tipo pelo nome.`)
  }

  const tirar = async () => {
    setOcupado("tirar")
    const r = await tirarPadraoDeNomes(empresa.id)
    setOcupado(null)
    if (!r.ok) return setAviso(textoDoErro(r.erro))
    setRascunho(null)
    await Promise.all([lerPadrao(), lerCampanhas()])
    avisar("Padrão de nomes tirado: o tipo volta à taxonomia e ao objetivo da Meta Ads.")
  }

  const erro = (!salvo && erroDoPadrao) || (!tax && erroDasCampanhas)

  return (
    <Card className="shadow-e1 ring-0">
      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex max-w-2xl flex-col gap-1">
            <h2 className={TIPO.secao}>Padrão de nomes</h2>
            <p className="text-sm text-muted-foreground">
              Como a agência nomeia as campanhas. A The Growth lê o tipo pelo nome, também nas campanhas novas. A tag da taxonomia vale acima do padrão; sem tag nem pedaço conhecido, vale o objetivo da Meta Ads.
            </p>
          </div>
          {admin && (
            <div className="flex flex-wrap items-center gap-2">
              {!!doEspaco?.padroes.length && (
                <DropdownMenu>
                  <DropdownMenuTrigger render={<Button size="sm" variant="outline" disabled={ocupado !== null} />}>Copiar de outra empresa</DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    {doEspaco.padroes.map((p) => (
                      <DropdownMenuItem
                        key={p.empresa}
                        onClick={() => {
                          mudar({ separador: p.separador, posicao: p.posicao, termos: p.termos })
                          setAviso(`O padrão da ${p.nome} está no rascunho. Confira e salve.`)
                        }}
                      >
                        {p.nome}
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
              {padrao && (
                <Button size="sm" variant="ghost" onClick={() => void tirar()} disabled={ocupado !== null} aria-busy={ocupado === "tirar" || undefined}>
                  {ocupado === "tirar" ? "Tirando…" : "Tirar o padrão"}
                </Button>
              )}
              <Button size="sm" onClick={() => void salvar()} disabled={ocupado !== null || (!mudou && !!padrao) || !campanhas.length} aria-busy={ocupado === "salvar" || undefined}>
                {ocupado === "salvar" ? "Salvando…" : "Salvar o padrão"}
              </Button>
            </div>
          )}
        </div>
        {aviso && (
          <p role="status" className="text-xs text-muted-foreground">
            {aviso}
          </p>
        )}
        {erro ? (
          <p role="alert" className="text-sm">
            {textoDoErro(erro, "Não foi possível ler o padrão agora.")}{" "}
            <button type="button" className="font-medium text-link underline-offset-4 hover:underline" onClick={() => void Promise.all([lerPadrao(), lerCampanhas()])}>
              Tentar de novo
            </button>
          </p>
        ) : !salvo || !tax ? (
          <div className="flex flex-col gap-2" aria-busy>
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        ) : campanhas.length === 0 ? (
          <p className="text-sm text-muted-foreground">A Meta Ads ainda não trouxe campanhas. O padrão aparece aqui com os nomes delas.</p>
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <Label htmlFor="padrao-separador">Separador</Label>
                <Select value={atual.separador} disabled={!admin} onValueChange={(v) => mudar({ separador: String(v ?? "_"), termos: {} })}>
                  <SelectTrigger id="padrao-separador" className="w-full">
                    <SelectValue>{(v: string) => SEPARADORES.find((s) => s.id === v)?.rotulo ?? v}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {SEPARADORES.map((s) => (
                      <SelectItem key={s.id} value={s.id}>
                        {s.rotulo}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="padrao-posicao">O tipo está no</Label>
                <Select value={String(atual.posicao)} disabled={!admin} onValueChange={(v) => mudar({ posicao: Number(v ?? 1), termos: {} })}>
                  <SelectTrigger id="padrao-posicao" className="w-full">
                    <SelectValue>{(v: string) => `${ORDINAIS[Number(v) - 1]} pedaço`}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {ORDINAIS.slice(0, Math.max(maximoDePedacos, atual.posicao)).map((o, i) => (
                      <SelectItem key={o} value={String(i + 1)}>
                        {o} pedaço
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            {exemplo && (
              <p className="text-xs text-muted-foreground">
                Exemplo:{" "}
                {exemplo.split(atual.separador).map((p, i, todos) => (
                  <span key={i}>
                    <span className={i === atual.posicao - 1 ? "font-medium text-foreground" : undefined}>{p}</span>
                    {i < todos.length - 1 ? atual.separador : ""}
                  </span>
                ))}
              </p>
            )}
            {lista.length === 0 ? (
              <p className="text-sm text-muted-foreground">Nenhuma campanha tem o {ORDINAIS[atual.posicao - 1]} pedaço com esse separador. Troque o separador ou o pedaço.</p>
            ) : (
              <Table aria-label="Pedaços do nome" className="table-fixed">
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead>Pedaço</TableHead>
                    <TableHead className="w-28 text-right max-sm:hidden">Campanhas</TableHead>
                    <TableHead className="w-48">Tipo</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {lista.map(([termo, p]) => (
                    <TableRow key={termo}>
                      <TableCell className="truncate font-medium" title={p.exemplo}>
                        {p.exemplo}
                      </TableCell>
                      <TableCell className="text-right text-muted-foreground tabular-nums max-sm:hidden">{p.campanhas}</TableCell>
                      <TableCell>
                        <Select
                          value={(atual.termos[termo] as string | undefined) ?? "sem"}
                          disabled={!admin}
                          onValueChange={(v) => {
                            const termos = { ...atual.termos }
                            if (!v || v === "sem") delete termos[termo]
                            else termos[termo] = v as TipoDeCampanha
                            mudar({ termos })
                          }}
                        >
                          <SelectTrigger size="sm" aria-label={`Tipo de ${p.exemplo}`} className="w-full">
                            <SelectValue>{(v: string) => (v === "sem" ? "Sem tipo pelo nome" : (rotuloDoTipo(v) ?? v))}</SelectValue>
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="sem">Sem tipo pelo nome</SelectItem>
                            {TIPOS_DE_CAMPANHA.map((t) => (
                              <SelectItem key={t.id} value={t.id}>
                                {t.rotulo}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
            <p className="text-xs text-muted-foreground tabular-nums">
              {comTipo} de {campanhas.length} {campanhas.length === 1 ? "campanha" : "campanhas"} {comTipo === 1 ? "ganha" : "ganham"} o tipo pelo nome
              {mudou ? " depois de salvar" : ""}.
              {termosQueFaltam > 0 ? ` Mais ${termosQueFaltam} ${termosQueFaltam === 1 ? "termo do padrão ainda não aparece" : "termos do padrão ainda não aparecem"} nas campanhas desta conta.` : ""}
              {!admin ? " Só o Administrador muda o padrão." : ""}
            </p>
          </>
        )}
      </CardContent>
    </Card>
  )
}
