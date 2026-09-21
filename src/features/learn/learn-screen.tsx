import { ArrowRight, Download } from "lucide-react"
import { Link } from "react-router"

import { useAskScreenContext } from "@/components/shell/ask-context"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { cn } from "@/lib/utils"
import { assets, courses, paths } from "@/mocks/misc"

// 09/10 Learn (screen-contracts.md › 09/10 · PD-007 · PD-010). Baixa profundidade: Academy · Library em tabs.
export function LearnScreen() {
  useAskScreenContext("Learn", [`Trilha atual: ${paths[1]}`])
  const done = courses.reduce((a, c) => a + c.done, 0), total = courses.reduce((a, c) => a + c.lessons, 0)
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <header className="flex flex-col gap-1"><h1 className="text-2xl font-semibold tracking-tight">Aprender</h1><p className="text-sm text-muted-foreground">Cursos · Biblioteca · {done}/{total} aulas concluídas · {assets.length} materiais</p></header>
      <Separator />
      <Tabs defaultValue="academy">
        <TabsList><TabsTrigger value="academy">Cursos</TabsTrigger><TabsTrigger value="library">Biblioteca</TabsTrigger></TabsList>
        <TabsContent value="academy" className="flex flex-col gap-6 pt-4">
          <section aria-labelledby="paths" className="flex flex-col gap-2">
            <h2 id="paths" className="text-sm font-medium text-muted-foreground">Trilhas</h2>
            <ul className="grid grid-cols-4 gap-6">
              {paths.map((p) => { const cs = courses.filter((c) => c.path === p); const d = cs.reduce((a, c) => a + c.done, 0), t = cs.reduce((a, c) => a + c.lessons, 0); const pct = t ? Math.round((d / t) * 100) : 0
                return <li key={p} className="flex flex-col gap-1.5 border-t pt-2"><span className="text-sm font-medium">{p}</span><span className="text-xs text-muted-foreground">{cs.length} cursos · {pct}%</span><span className="h-1 w-full overflow-hidden rounded-full bg-muted"><span className="block h-full rounded-full bg-foreground" style={{ width: `${pct}%` }} /></span></li> })}
            </ul>
          </section>
          <section aria-labelledby="courses" className="flex flex-col gap-2">
            <h2 id="courses" className="text-sm font-medium text-muted-foreground">Cursos</h2>
            <ul className="divide-y divide-border/70 border-t">
              {courses.map((c) => (
                <li key={c.id} className="grid grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_auto_auto] items-center gap-6 py-2.5 text-sm">
                  <span className="flex flex-col"><span className="font-medium">{c.title}</span><span className="text-xs text-muted-foreground">{c.path} · {c.level}</span></span>
                  <span className="flex items-center gap-2 text-xs text-muted-foreground"><span className="h-1 w-24 overflow-hidden rounded-full bg-muted"><span className="block h-full rounded-full bg-foreground" style={{ width: `${(c.done / c.lessons) * 100}%` }} /></span>{c.done}/{c.lessons} aulas · {c.duration}</span>
                  <span className={cn("text-xs", c.done === c.lessons ? "text-emerald-700" : "text-muted-foreground")}>{c.done === c.lessons ? "concluído" : c.done ? "em andamento" : "não iniciado"}</span>
                  <Button variant="ghost" size="xs">{c.done === c.lessons ? "Rever" : c.done ? "Continuar" : "Começar"}<ArrowRight data-icon="inline-end" /></Button>
                </li>
              ))}
            </ul>
          </section>
        </TabsContent>
        <TabsContent value="library" className="flex flex-col gap-2 pt-4">
          <h2 className="text-sm font-medium text-muted-foreground">Materiais · templates e frameworks</h2>
          <ul className="divide-y divide-border/70 border-t">
            {assets.map((a) => (
              <li key={a.id} className="grid grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_auto_auto] items-center gap-6 py-2.5 text-sm">
                <span className="flex flex-col"><span className="font-medium">{a.title}</span><span className="text-xs text-muted-foreground">{a.category} · {a.format} · {a.downloads} downloads</span></span>
                <span className="text-xs text-muted-foreground">{a.relatedCourse ? `curso: ${courses.find((c) => c.id === a.relatedCourse)?.title}` : ""}</span>
                <Button variant="ghost" size="xs"><Download data-icon="inline-start" />Baixar</Button>
                {a.agent ? <Button variant="outline" size="xs" nativeButton={false} render={<Link to={`/agents/${a.agent}`} />}>Aplicar com Agent<ArrowRight data-icon="inline-end" /></Button> : <span />}
              </li>
            ))}
          </ul>
        </TabsContent>
      </Tabs>
    </div>
  )
}
