import { cn } from "@/lib/utils"

// Marca Growth Co. (brand.md · PD-022): "G" + ponto cobalto. O ponto = insight · decisão · conexão.
export function BrandMark({ className, tone = "onNavy" }: { className?: string; tone?: "onNavy" | "onLight" }) {
  return (
    <span
      aria-hidden
      className={cn(
        "flex size-7 shrink-0 items-center justify-center rounded-[7px] font-heading text-[15px] leading-none font-bold tracking-tight",
        tone === "onNavy" ? "bg-white/10 text-white" : "bg-brand-navy text-white",
        className
      )}
    >
      G<span className="ml-px mt-[7px] inline-block size-[5px] rounded-full bg-brand-cobalt" />
    </span>
  )
}

export function BrandWordmark({ className }: { className?: string }) {
  return (
    <span className={cn("font-heading text-[15px] font-bold tracking-tight whitespace-nowrap", className)}>
      Growth Co<span className="text-brand-cobalt">.</span>
    </span>
  )
}
