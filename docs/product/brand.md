# Brand — Growth Co. (PD-022)

Fonte: Brand Guidelines v1.0 (imagem entregue pelo usuário, 2026-09-21). Este arquivo é a transcrição operacional; a imagem original prevalece em caso de dúvida.

## Nome e conceito

- **Growth Co.** — Growth = crescimento, evolução, performance · Co. = Company, Companion, Copilot, Collective.
- Tagline: **IA para crescer melhor.**
- Conceito: **crescimento com inteligência aplicada** — `Dados → Inteligência → Ação → Crescimento`.
- Personalidade: inteligente · clara · confiante · contemporânea · tecnológica, mas humana.
- Pilares: Inteligência (interpreta contexto e dados) · Clareza (simplifica o complexo) · Execução (recomenda o próximo movimento) · Crescimento (transforma decisão em resultado).

## Paleta

| Token           | Hex       | Uso na plataforma                                         |
|-----------------|-----------|-----------------------------------------------------------|
| Growth Navy     | `#0A1F44` | sidebar · texto (`--foreground`) · chart meta/ênfase       |
| Cobalt Blue     | `#2563EB` | `--primary` · ring · série atual · ícone IA · ponto da marca |
| Aqua Teal       | `#06B6D4` | série extra (`--chart-3`) · destaque pontual              |
| Cloud           | `#F1F5F9` | `--muted` / `--secondary` · superfícies de apoio          |
| Slate Gray      | `#94A3B8` | série anterior · scrollbar · marcas terciárias (não texto) |

Derivados (não são cores de marca, servem contraste): `--muted-foreground #5B6B85` · `--border #E2E8F0` · `--accent #EAF1FB`.
Semântica de dado fora da paleta: positivo `emerald` · risco `amber` · negativo `--destructive #DC2626`.

## Tipografia

- **Sora** — títulos (h1–h3), marca, valores de KPI (`font-heading`).
- **Inter** — interface e textos (`font-sans`).
- Ambas via `@fontsource-variable/*`, sem CDN.

## Sistema visual

- O **ponto** representa insight, decisão e conexão (ponto cobalto na marca e no wordmark).
- IA representada por nós, conexões, camadas e movimento — **nunca por robôs ou símbolos óbvios**.

## Guidelines

```
DO                                   DON'T
✓ grids e respiro                    ✗ foguetes ou robôs
✓ destacar dados e decisões          ✗ poluir a composição
✓ azul como sinal                    ✗ parecer uma agência
✓ fazer a IA parecer útil            ✗ exagerar no neon
```

## Implementação

- Tokens: `src/styles/globals.css` (`--brand-*` + mapeamento shadcn). Nenhum hex em componente.
- Marca: `src/components/shell/brand-mark.tsx` (`BrandMark` · `BrandWordmark`) · `public/favicon.svg`.
- Sidebar navy com conteúdo claro (aplicação SaaS do guideline). Dark mode: não decidido.
