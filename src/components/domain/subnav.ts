import { cn } from "@/lib/utils"

/**
 * Abas sublinhadas (decisão do usuário, 2026-09-22; DESIGN.md › Tabs e sub-navs): texto quieto,
 * ativo em tinta com sublinhado de 2px na cor da tinta colado na hairline do container. Mesmo desenho das abas
 * do shadcn em `globals.css`. Constantes fora do arquivo de componentes por causa do Fast Refresh.
 */
/** Item da sub-nav (inativo). */
export const SUBNAV_ITEM = "relative -mb-px inline-flex shrink-0 snap-start items-center border-b-2 border-transparent px-0.5 pb-2 whitespace-nowrap text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
/** Item ativo da sub-nav. */
export const SUBNAV_ACTIVE = cn(SUBNAV_ITEM, "border-foreground font-medium text-foreground")
