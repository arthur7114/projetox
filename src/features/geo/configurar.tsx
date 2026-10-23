import { useState, type FormEvent } from "react"
import { Link } from "react-router"

import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Switch } from "@/components/ui/switch"
import type { Avisar } from "@/features/geo/use-nota"
import type { EmpresaReal } from "@/lib/conta/empresa-aberta"
import { configurarMonitor, excluirMarca, MOTORES, NOME_DO_MOTOR, salvarMarca, textoDoErro, type Marca, type MonitorDeGeo, type Motor } from "@/lib/conta/geo"
import { TIPO } from "@/styles/tipo"

// Configurar do Monitor de GEO/AEO (PD-220 · PD-222 · contrato 17G): a gaveta com Sua marca e os Concorrentes (os do
// Mercado entram sozinhos, com os avisos de prontidão) e as IAs com a agenda semanal. Muda pouco: não merece tela.

type Props = { empresa: EmpresaReal; dados: MonitorDeGeo; recarregar: () => Promise<void>; avisar: Avisar }

export function ConfigurarDoGeo({ aberto, fechar, ...p }: Props & { aberto: boolean; fechar: () => void }) {
  return (
    <Sheet open={aberto} onOpenChange={(v) => !v && fechar()}>
      <SheetContent side="right" className="w-full gap-0 overflow-y-auto data-[side=right]:w-full data-[side=right]:sm:max-w-[34rem]">
        <SheetHeader className="border-b p-5 pr-12">
          <SheetTitle className="text-base font-semibold">Configurar o monitor</SheetTitle>
          <SheetDescription>Marcas que o monitor procura nas respostas, onde perguntar e quando.</SheetDescription>
        </SheetHeader>
        <div className="flex flex-col gap-8 p-5">
          <MarcasDoMonitor {...p} />
          <IasEAgenda {...p} />
        </div>
      </SheetContent>
    </Sheet>
  )
}

type Edicao = { marca: Marca | null; nome: string; apelidos: string; dominios: string }

/** Sua marca e os concorrentes, com a prontidão (PD-222): o que falta para participação e "seu site como fonte" valerem. */
export function MarcasDoMonitor({ empresa, dados, recarregar, avisar }: Props) {
  const [edicao, setEdicao] = useState<Edicao | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const [salvando, setSalvando] = useState(false)
  const propria = dados.marcas.find((m) => m.tipo === "propria")
  const concorrentes = dados.marcas.filter((m) => m.tipo === "concorrente")

  const abrir = (m: Marca | null) => {
    setErro(null)
    setEdicao({ marca: m, nome: m?.nome ?? "", apelidos: m?.apelidos.join(", ") ?? "", dominios: m?.dominios.join(", ") ?? "" })
  }
  const lista = (s: string) => s.split(/[,\n]/).map((x) => x.trim()).filter(Boolean)
  const salvar = async (e: FormEvent) => {
    e.preventDefault()
    if (!edicao) return
    setSalvando(true)
    const r = await salvarMarca(empresa.id, edicao.marca?.id ?? null, { nome: edicao.nome, apelidos: lista(edicao.apelidos), dominios: lista(edicao.dominios) })
    setSalvando(false)
    if (!r.ok) {
      setErro(r.erro === "dados_invalidos" ? "Confira o nome e os domínios (como marca.com.br)." : textoDoErro(r.erro))
      return
    }
    avisar(edicao.marca ? `${edicao.nome.trim()} salva.` : `${edicao.nome.trim()} entrou no monitor.`)
    setEdicao(null)
    await recarregar()
  }
  const tirar = async (m: Marca) => {
    const r = await excluirMarca(m.id)
    if (!r.ok) setErro(textoDoErro(r.erro))
    else
      avisar(`${m.nome} saiu do monitor.`, async () => {
        // Volta como concorrente do monitor; o do Mercado continua lá e não entra de novo sozinho.
        const de = await salvarMarca(empresa.id, null, { nome: m.nome, apelidos: m.apelidos, dominios: m.dominios })
        if (!de.ok) setErro(textoDoErro(de.erro))
        await recarregar()
      })
    await recarregar()
  }
  const usarNomeDaEmpresa = async () => {
    if (!propria) return
    const antigo = propria.nome
    const r = await salvarMarca(empresa.id, propria.id, { nome: empresa.nome, apelidos: [...propria.apelidos, antigo], dominios: propria.dominios })
    if (!r.ok) setErro(textoDoErro(r.erro))
    else
      avisar(`Sua marca agora é ${empresa.nome}.`, async () => {
        const de = await salvarMarca(empresa.id, propria.id, { nome: antigo, apelidos: propria.apelidos, dominios: propria.dominios })
        if (!de.ok) setErro(textoDoErro(de.erro))
        await recarregar()
      })
    await recarregar()
  }
  const linha = (m: Marca) => (
    <li key={m.id} className="flex items-center gap-3 py-2.5 text-sm">
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="font-medium">
          {m.nome}
          {m.tipo === "propria" && <span className="ml-2 text-xs font-normal text-muted-foreground">sua marca</span>}
          {m.doMercado && <span className="ml-2 text-xs font-normal text-muted-foreground">do Mercado</span>}
        </span>
        <span className="truncate text-xs text-muted-foreground">{[m.dominios.join(", "), m.apelidos.length ? `também: ${m.apelidos.join(", ")}` : ""].filter(Boolean).join(" · ") || "sem domínio"}</span>
      </span>
      <Button size="xs" variant="ghost" onClick={() => abrir(m)}>
        Editar
      </Button>
      {m.tipo === "concorrente" && (
        <Button size="xs" variant="ghost" onClick={() => void tirar(m)}>
          {m.doMercado ? "Tirar do monitor" : "Tirar"}
        </Button>
      )}
    </li>
  )

  const semDominio = propria && propria.dominios.length === 0
  const outroNome = propria && propria.nome.trim().toLowerCase() !== empresa.nome.trim().toLowerCase()

  return (
    <section aria-labelledby="marcas" className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="marcas" className={TIPO.tituloDoCartao}>
          Marcas
        </h2>
        <span className="text-xs text-muted-foreground">{concorrentes.length} de 10 concorrentes</span>
      </div>
      {(semDominio || outroNome || concorrentes.length === 0) && (
        <div className="flex flex-col gap-2">
          {outroNome && (
            <Alert>
              <AlertDescription className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                <span>
                  A empresa se chama {empresa.nome}; o monitor procura por {propria.nome}.
                </span>
                <Button size="xs" variant="outline" onClick={() => void usarNomeDaEmpresa()}>
                  Usar {empresa.nome}
                </Button>
              </AlertDescription>
            </Alert>
          )}
          {semDominio && (
            <Alert>
              <AlertDescription className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                <span>Sem o domínio, o monitor não sabe quando o seu site é a fonte.</span>
                <Button size="xs" variant="outline" onClick={() => abrir(propria)}>
                  Adicionar domínio
                </Button>
              </AlertDescription>
            </Alert>
          )}
          {concorrentes.length === 0 && (
            <Alert>
              <AlertDescription className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                <span>Sem concorrente, não há participação nem quem aparece no seu lugar.</span>
                <span className="flex items-center gap-3">
                  <Link to="/competitors" className="text-sm text-link underline-offset-2 hover:underline">
                    Ver no Mercado
                  </Link>
                  <Button size="xs" variant="outline" onClick={() => abrir(null)}>
                    Adicionar concorrente
                  </Button>
                </span>
              </AlertDescription>
            </Alert>
          )}
        </div>
      )}
      <ul className="flex flex-col divide-y">
        {propria && linha(propria)}
        {concorrentes.map(linha)}
      </ul>
      <div>
        <Button size="sm" variant="outline" onClick={() => abrir(null)} disabled={concorrentes.length >= 10}>
          Adicionar concorrente
        </Button>
      </div>
      {erro && !edicao && (
        <p role="alert" className="text-sm text-bad">
          {erro}
        </p>
      )}
      <Dialog open={!!edicao} onOpenChange={(v) => !v && setEdicao(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{edicao?.marca?.tipo === "propria" ? "Sua marca" : edicao?.marca ? "Editar concorrente" : "Novo concorrente"}</DialogTitle>
            <DialogDescription>Separe os apelidos e os domínios por vírgula.</DialogDescription>
          </DialogHeader>
          {edicao && (
            <form onSubmit={salvar} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="marca-nome">Nome</Label>
                <Input id="marca-nome" value={edicao.nome} maxLength={80} required onChange={(e) => setEdicao({ ...edicao, nome: e.target.value })} />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="marca-apelidos">Outros jeitos de escrever</Label>
                <Input id="marca-apelidos" value={edicao.apelidos} placeholder="Ex.: sigla, nome curto" onChange={(e) => setEdicao({ ...edicao, apelidos: e.target.value })} />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="marca-dominios">Domínios</Label>
                <Input id="marca-dominios" value={edicao.dominios} placeholder="marca.com.br" onChange={(e) => setEdicao({ ...edicao, dominios: e.target.value })} />
              </div>
              {erro && (
                <p role="alert" className="text-sm text-bad">
                  {erro}
                </p>
              )}
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setEdicao(null)}>
                  Cancelar
                </Button>
                <Button type="submit" disabled={salvando || !edicao.nome.trim()} aria-busy={salvando}>
                  {salvando ? "Salvando…" : "Salvar"}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </section>
  )
}

/** Onde perguntar (pelo menos uma IA) e a coleta de toda segunda às 8h. */
function IasEAgenda({ empresa, dados, recarregar, avisar }: Props) {
  const [erro, setErro] = useState<string | null>(null)
  const salvar = async (ativo: boolean, motores: Motor[], texto: string) => {
    setErro(null)
    const r = await configurarMonitor(empresa.id, ativo, motores)
    if (!r.ok) setErro(textoDoErro(r.erro))
    else avisar(texto)
    await recarregar()
  }
  const m = dados.monitor
  const alternar = (x: Motor) => {
    const tirando = m.motores.includes(x)
    const novos = tirando ? m.motores.filter((y) => y !== x) : [...m.motores, x]
    if (novos.length) void salvar(m.ativo, novos, `${NOME_DO_MOTOR[x]} ${tirando ? "saiu da" : "entrou na"} coleta.`)
  }
  const umaSo = m.motores.length === 1
  return (
    <section aria-labelledby="ias" className="flex flex-col gap-4 text-sm">
      <h2 id="ias" className={TIPO.tituloDoCartao}>
        IAs e agenda
      </h2>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-sm font-medium">Onde perguntar</legend>
        <div className="flex flex-col gap-2">
          {MOTORES.map((x) => (
            <label key={x} className="flex min-h-6 items-center gap-2">
              <Checkbox checked={m.motores.includes(x)} disabled={umaSo && m.motores.includes(x)} onCheckedChange={() => alternar(x)} />
              {NOME_DO_MOTOR[x]}
            </label>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">
          As respostas vêm dos apps, como a pessoa vê, sem login e sem histórico.{umaSo && " Pelo menos uma IA fica marcada."}
        </p>
      </fieldset>
      <div className="flex items-center gap-3">
        <Switch id="agenda" checked={m.ativo} onCheckedChange={(v) => void salvar(Boolean(v), m.motores, v ? "Agenda ligada." : "Agenda desligada.")} />
        <Label htmlFor="agenda" className="font-normal">
          Coletar toda segunda-feira às 8h
        </Label>
      </div>
      {erro && (
        <p role="alert" className="text-bad">
          {erro}
        </p>
      )}
    </section>
  )
}
