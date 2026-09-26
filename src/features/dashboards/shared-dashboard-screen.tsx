import { useParams } from "react-router"

import { BrandWordmark } from "@/components/shell/brand-mark"
import { WidgetGrid } from "@/features/dashboards/components/widget"
import { decodeShare } from "@/features/dashboards/share"
import { loadState } from "@/lib/persist"
import { findCompany } from "@/mocks/companies"
import { period } from "@/mocks/seed"

// 16.3 Dashboard compartilhado (screen-contracts.md › 16.3 · PD-066): fora da shell, só leitura. A empresa e as peças
// vêm do link; os números, do seed dessa empresa (a empresa ativa já é a do link: mocks/companies.ts).
export function SharedDashboardScreen() {
  const { token } = useParams()
  const p = decodeShare(token)
  const encerrado = !!p && loadState<string[]>("dashboards:encerrados", [], "empresa", p.c).includes(token ?? "")
  const empresa = p ? findCompany(p.c) : undefined
  return (
    <div className="min-h-dvh bg-muted">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-8 sm:px-6">
        <header className="flex flex-col gap-4">
          <BrandWordmark className="h-5 w-auto self-start" />
          {p && !encerrado && empresa ? (
            <div className="flex flex-col gap-1">
              <h1 className="font-heading text-3xl font-semibold tracking-tight">{p.d.title}</h1>
              <p className="text-sm text-muted-foreground">
                {empresa.name} · {period.label}, dados até {period.dataUntil}
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-1">
              <h1 className="font-heading text-2xl font-semibold tracking-tight">Este link não está mais disponível.</h1>
              <p className="text-sm text-muted-foreground">Peça um link novo a quem compartilhou o dashboard.</p>
            </div>
          )}
        </header>
        {p && !encerrado && empresa && (
          <>
            <WidgetGrid widgets={p.d.widgets} readOnly />
            <p className="text-xs text-muted-foreground">
              Compartilhado por {p.by} em {p.at}.
            </p>
          </>
        )}
      </div>
    </div>
  )
}
