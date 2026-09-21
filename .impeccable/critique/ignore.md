# Critique ignore list — falsos positivos confirmados (2026-09-21)

- `design-system-font-size` em `src/components/shell/brand-mark.tsx` (15px): tamanho da marca documentado em DESIGN.md › Brand Mark.
- `design-system-font-size` em `src/components/domain/evidence-line.tsx` (13px): variante `compact` documentada em DESIGN.md › Evidence Line.
- `layout-transition` em `src/components/ui/sidebar.tsx` (transição de largura do Sidebar): comportamento padrão do shadcn/ui; não editar `ui/*`.
- `nested-cards` na `<ul>` de Needs attention (`src/features/home/components/needs-attention.tsx`): a `<section>` não é card; a lista é o único container com borda por decisão de contrato (01 · Decision log 2026-09-19).
