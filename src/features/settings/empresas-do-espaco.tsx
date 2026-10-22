import { Ellipsis, Plus, Search } from "lucide-react"
import { useState, type Ref } from "react"

import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { switchCompany } from "@/lib/conta/empresa-aberta"
import { PERFIL_LABEL, VOCABULARIOS, type EspacoDaPessoa } from "@/lib/conta/tipos"
import { TIPO } from "@/styles/tipo"

// As empresas do espaço (12 · PD-102 · plano de 22/10 › 9): uma linha por empresa, com o nome cortado e inteiro na dica,
// o resultado da mídia e o perfil; "Abrir" de largura fixa (antes era "Trocar para {nome}", que crescia com o nome) e
// o ⋯ com Arquivar para quem gerencia. Acima de 5 empresas, a busca pelo nome.

const RESULTADO = Object.fromEntries(VOCABULARIOS.map((v) => [v.id, v.titulo])) as Record<string, string>
const BUSCA_A_PARTIR_DE = 6
const sem = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()

export function EmpresasDoEspaco({
  espaco,
  aberta,
  vagas,
  adicionar,
  adicionarRef,
  arquivar,
}: {
  espaco: EspacoDaPessoa
  aberta: string
  vagas: { empresas: number; limiteEmpresas: number } | null
  /** Abre o diálogo de empresa nova; sem ele (quem não gerencia, plano no limite), o botão não aparece. */
  adicionar: (() => void) | null
  adicionarRef?: Ref<HTMLButtonElement>
  arquivar: (e: { id: string; nome: string }) => void
}) {
  const [busca, setBusca] = useState("")
  const comBusca = espaco.empresas.length >= BUSCA_A_PARTIR_DE
  const visiveis = busca.trim() ? espaco.empresas.filter((e) => sem(e.nome).includes(sem(busca.trim()))) : espaco.empresas
  const podeArquivar = espaco.gerencia && espaco.empresas.length > 1

  return (
    <Card className="shadow-e1 ring-0">
      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
          <div className="flex min-w-0 flex-col gap-0.5">
            <h2 id="empresas-do-espaco" className={TIPO.secao}>
              Empresas
            </h2>
            {vagas && (
              <p className="text-xs text-muted-foreground">
                {vagas.empresas} de {vagas.limiteEmpresas} empresas do plano
                {espaco.gerencia && vagas.empresas >= vagas.limiteEmpresas ? ". Arquive uma para abrir a vaga." : ""}
              </p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {comBusca && (
              <InputGroup className="h-8 w-full sm:w-56">
                <InputGroupAddon>
                  <Search aria-hidden />
                </InputGroupAddon>
                <InputGroupInput type="search" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar empresa" aria-label="Buscar empresa" />
              </InputGroup>
            )}
            {adicionar && (
              <Button ref={adicionarRef} variant="outline" size="sm" onClick={adicionar}>
                <Plus data-icon="inline-start" aria-hidden />
                Adicionar empresa
              </Button>
            )}
          </div>
        </div>

        <Table aria-labelledby="empresas-do-espaco" className="table-fixed">
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>Empresa</TableHead>
              <TableHead className="w-36 max-sm:hidden">Resultado da mídia</TableHead>
              <TableHead className="w-32 max-sm:hidden">Seu perfil</TableHead>
              <TableHead className="w-40 text-right">
                <span className="sr-only">Ações</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {visiveis.map((e) => {
              const estaAberta = e.id === aberta
              return (
                <TableRow key={e.id} data-aberta={estaAberta || undefined}>
                  <TableCell className="py-2.5">
                    <span className="flex min-w-0 flex-col">
                      <span className="truncate font-medium" title={e.nome}>
                        {e.nome}
                      </span>
                      <span className="truncate text-xs text-muted-foreground">
                        {/* No celular, o resultado e o perfil descem para baixo do nome. */}
                        <span className="sm:hidden">{[RESULTADO[e.vocabulario], PERFIL_LABEL[e.perfil]].join(" · ")}</span>
                        {e.segmento && (
                          <span className="max-sm:hidden" title={e.segmento}>
                            {e.segmento}
                          </span>
                        )}
                      </span>
                    </span>
                  </TableCell>
                  <TableCell className="text-muted-foreground max-sm:hidden">{RESULTADO[e.vocabulario]}</TableCell>
                  <TableCell className="text-muted-foreground max-sm:hidden">{PERFIL_LABEL[e.perfil]}</TableCell>
                  <TableCell className="py-2.5">
                    <span className="flex items-center justify-end gap-1">
                      {estaAberta ? (
                        <span className="inline-flex items-center gap-1.5 text-xs whitespace-nowrap text-muted-foreground">
                          <span aria-hidden className="size-1.5 rounded-full bg-good-mark" />
                          Aberta agora
                        </span>
                      ) : (
                        <Button variant="outline" size="xs" className="w-16" aria-label={`Abrir ${e.nome}`} onClick={() => switchCompany(e.id, "/settings?secao=workspace")}>
                          Abrir
                        </Button>
                      )}
                      {podeArquivar ? (
                        <DropdownMenu>
                          <DropdownMenuTrigger render={<Button variant="ghost" size="icon-xs" aria-label={`Mais ações de ${e.nome}`} />}>
                            <Ellipsis aria-hidden />
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem variant="destructive" onClick={() => arquivar({ id: e.id, nome: e.nome })}>
                              Arquivar empresa
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      ) : (
                        espaco.gerencia && <span aria-hidden className="size-6" />
                      )}
                    </span>
                  </TableCell>
                </TableRow>
              )
            })}
            {visiveis.length === 0 && (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={4} className="py-6 text-center text-muted-foreground">
                  Nenhuma empresa com “{busca.trim()}”.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}
