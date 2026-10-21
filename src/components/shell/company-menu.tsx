import { ChevronDown, Plus, Settings2 } from "lucide-react"
import { Link, useLocation } from "react-router"

import { useConta } from "@/app/use-conta"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { empresaAberta, pathForSwitch, switchCompany } from "@/lib/conta/empresa-aberta"
import { PERFIL_LABEL } from "@/lib/conta/tipos"
import { cn } from "@/lib/utils"

/**
 * Seletor de empresa (PD-041 · PD-087): as empresas da pessoa, por espaço de trabalho, com o nome do espaço no título
 * do grupo (o da conta lida por último: renomear em Configurações aparece aqui na hora · PD-207). Trocar recarrega no
 * mesmo módulo; um detalhe volta à lista (PD-042).
 */
export function CompanyMenu({ className }: { className?: string }) {
  const { pathname, search } = useLocation()
  const conta = useConta()
  const espacos = conta.modo === "dentro" ? (conta.eu?.espacos ?? (empresaAberta ? [empresaAberta.espaco] : [])) : []
  const nomeAberto = empresaAberta?.nome ?? "Sem empresa"

  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="ghost" size="sm" aria-label={`Empresa: ${nomeAberto}. Trocar de empresa`} className={cn("max-w-[14rem] gap-1.5 px-2 font-medium text-foreground [&_svg]:text-muted-foreground", className)} />}>
        <span className="truncate">{nomeAberto}</span>
        <ChevronDown data-icon="inline-end" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-[min(20rem,calc(100vw-1.5rem))] p-1.5">
        <DropdownMenuRadioGroup
          value={empresaAberta?.id ?? ""}
          onValueChange={(v) => {
            if (v && v !== empresaAberta?.id) switchCompany(v as string, pathForSwitch(pathname, search))
          }}
        >
          {espacos.every((e) => e.empresas.length === 0) ? (
            <DropdownMenuGroup>
              <DropdownMenuLabel>Empresas do espaço de trabalho</DropdownMenuLabel>
              <DropdownMenuItem render={<Link to="/onboarding" />}>
                <Plus aria-hidden />
                Criar a sua empresa
              </DropdownMenuItem>
            </DropdownMenuGroup>
          ) : (
            espacos.map((espaco) => (
              <DropdownMenuGroup key={espaco.id}>
                <DropdownMenuLabel className="truncate">{espaco.nome}</DropdownMenuLabel>
                {espaco.empresas.map((e) => (
                  <DropdownMenuRadioItem key={e.id} value={e.id} closeOnClick className="items-start py-2 data-checked:bg-muted/60">
                    <span className="flex min-w-0 flex-col gap-0.5">
                      <span className="truncate font-medium">{e.nome}</span>
                      <span className="truncate text-xs text-muted-foreground">{[e.segmento, PERFIL_LABEL[e.perfil]].filter(Boolean).join(" · ")}</span>
                    </span>
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuGroup>
            ))
          )}
        </DropdownMenuRadioGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem render={<Link to="/settings?secao=workspace" />}>
          <Settings2 aria-hidden />
          Gerenciar empresas
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
