# Brand — The Growth (PD-045)

Fonte: símbolo e logotipo entregues pelo usuário em 2026-09-23 ("Aplica a marca real"). Os arquivos prevalecem em caso de dúvida. O que eles não trazem (paleta de apoio, fonte da interface, regras de uso) segue **herdado** da marca anterior — Growth Co. (PD-022) — até existir manual da marca real.

## Nome e marca

- Nome: **The Growth** (o PRD: "The Growth — Demand Intelligence", da The Growth Group). Na frase, sem artigo: "The Growth pede à Meta…".
- **Símbolo**: três barras que sobem, brancas, com pontas redondas, alinhadas pela base, num quadrado navy de cantos suaves (raio ≈ 6,4% do lado). Alturas ≈ 1 : 1,6 : 2,3.
- **Logotipo**: "The Growth" em preto + as mesmas três barras em navy à direita, na linha de base.

```
┌──────────┐
│     ▐█▌  │    símbolo              The Growth ▗▟█     logotipo
│  ▐█▌▐█▌  │    (quadrado navy,                         (letras pretas,
│ ▐█▌▐█▌▐█▌│     barras brancas)                         barras navy)
└──────────┘
```

Versões na plataforma:

```
sobre papel        letras pretas · barras navy                 certificado
sobre navy         tudo branco (as barras navy sumiriam)       sidebar aberta
símbolo            quadrado navy · barras brancas              favicon · ícone
símbolo no navy    quadrado branco a 10% · barras brancas      rail de ícones da sidebar
```

## Paleta

| Token             | Hex       | Origem            | Uso na plataforma                                           |
|-------------------|-----------|-------------------|-------------------------------------------------------------|
| The Growth Navy   | `#023759` | símbolo entregue  | botão primário (`--primary`) · sidebar · cartões navy · meta/ênfase |
| Preto do logotipo | `#000000` | logotipo entregue | só nas letras do logotipo (`--brand-black`)                 |
| Cobalt Blue       | `#2563EB` | herdado (PD-022)  | sinal: foco sobre papel · série atual · link (`--link` #1D4ED8) |
| Aqua Teal         | `#06B6D4` | herdado           | série extra (`--chart-3`) · destaque pontual                |
| Cloud             | `#F1F5F9` | herdado           | `--muted` / `--secondary` · superfícies de apoio            |
| Slate Gray        | `#94A3B8` | herdado           | scrollbar · marcas terciárias (não texto)                   |

Derivados (não são cores de marca, servem contraste · neutros do Geist, PD-076): tinta `--foreground #0F1B2D` · `--muted-foreground #5B6472` · `--canvas #F7F8FA` · `--muted #F1F3F5` · `--border #E5E8EC` · limite de campo `--input #8A94A3`.
Semântica de dado fora da paleta: positivo `emerald` · risco `amber` · negativo `--destructive #DC2626`.
Contraste do navy novo: 12,4:1 com branco. Foco: cobalto sobre papel; **branco sobre navy** (`--sidebar-ring`) — o cobalto dá 2,4:1 contra `#023759`.

## Tipografia

- Interface (herdado, uso revisto na PD-076): **Sora** só no h1 da tela e nos valores de KPI (`font-display`) · **Inter** em todo o resto, títulos de seção inclusive (`font-sans` · `font-heading`). Ambas via `@fontsource-variable/*`, sem CDN.
- O logotipo **não** é escrito com elas: é o vetor traçado do arquivo entregue.

## Sistema visual (herdado)

- IA representada por nós, conexões, camadas e movimento — **nunca por robôs ou símbolos óbvios**.
- O "ponto" da Growth Co. saiu com ela: o elemento da marca agora são as barras que sobem.

```
DO                                   DON'T
✓ grids e respiro                    ✗ foguetes ou robôs
✓ destacar dados e decisões          ✗ poluir a composição
✓ azul como sinal                    ✗ parecer uma agência
✓ fazer a IA parecer útil            ✗ exagerar no neon
```

## Implementação

- Tokens: `src/styles/globals.css` (`--brand-navy #023759` · `--brand-black` · cobalt · aqua · cloud · slate + mapeamento shadcn). Nenhum hex em componente.
- Marca: `src/components/shell/brand-mark.tsx` (`BrandSymbol` · `BrandWordmark`, com `negative` para fundo navy) · `brand-paths.ts` (vetores gerados dos arquivos: símbolo medido, logotipo traçado com potrace — não editar à mão) · `public/favicon.svg` · `index.html` (título "The Growth", `theme-color`).
- Sidebar navy com conteúdo claro. Dark mode: não decidido.

## Histórico

- 2026-09-21 · PD-022 — Growth Co. (Brand Guidelines v1.0, imagem do usuário): nome Growth Co., tagline "IA para crescer melhor.", Navy `#0A1F44`, o ponto cobalto como sistema. **Substituída por PD-045** em 2026-09-23; cobalto, aqua, cloud, slate, Sora/Inter e as regras de IA seguem como herança.
