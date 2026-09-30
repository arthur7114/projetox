# Brand — The Growth (PD-045)

Fonte: símbolo e logotipo entregues pelo usuário em 2026-09-23 ("Aplica a marca real"). Paleta, tipografia e regras de uso vêm do design system da marca entregue em 2026-09-30 (PD-078 · `.claude/skills/thegrowth-design`). Os arquivos prevalecem em caso de dúvida.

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

## Paleta (PD-078)

Fonte: design system da marca exportado do Claude Design pelo usuário em 2026-09-30, em `.claude/skills/thegrowth-design` (`tokens/colors.css`). O app usa o modo claro do pacote (`.light`), com a barra lateral e o cartão de destaque no oceano.

| Token            | Hex       | Uso na plataforma                                                        |
|------------------|-----------|--------------------------------------------------------------------------|
| Oceano 950       | `#060B18` | texto (`--foreground`) · barra lateral · cartão de destaque · meta no gráfico (`--brand-ocean`) |
| Oceano 800       | `#121C36` | item ativo e hover da barra lateral                                      |
| Azul 600         | `#2563EB` | botão primário · link · foco no papel · série atual (`--primary` · `--brand-cobalt`) |
| Ciano 400        | `#34D3EA` | foco e destaque sobre o oceano (série do cartão de destaque · `--brand-aqua`) |
| Ciano 600        | `#0EA5C6` | série extra do gráfico                                                   |
| Violeta 600      | `#7C3AED` | série extra, uso pontual (no pacote, ≤ 5% da peça)                       |
| Névoa 50 · 100 · 150 · 200 | `#F5F8FD` · `#EEF3FB` · `#E6EDF6` · `#D6E0EE` | canvas · muted · accent · hairline |
| Névoa 500 · 600  | `#6D7D99` · `#55647F` | série anterior do gráfico · texto secundário (6,0:1)         |
| Navy do símbolo  | `#023759` | só no logotipo e no favicon (PD-045)                                     |
| Preto do logotipo | `#000000` | só nas letras do logotipo (`--brand-black`)                             |

Derivado para contraste: limite de campo `--input #7F8FAA` (3,28:1; o névoa 250 do pacote dá 1,5:1).
Semântica de dado fora da paleta: positivo `emerald` · risco `amber` · negativo `--destructive #DC2626` (vermelho não é cor da marca).
Contraste: texto 19,7:1 no papel · branco no azul 5,2:1 · texto da barra lateral 13,2:1 · foco ciano no oceano 10,9:1.

## Tipografia (PD-078)

- **Geist** na interface, nos títulos de seção e nos dados, com números tabulares (`font-sans` · `font-heading`, `@fontsource-variable/geist`). A marca não tem mono.
- **Poppins** como voz de display: h1 da tela (24px 600) e valor de KPI (`font-display`, `@fontsource/poppins` 400 · 500 · 600).
- O logotipo **não** é escrito com elas: é o vetor traçado do arquivo entregue.

## Materiais de marca

Slides, relatórios exportados, página de venda e posts seguem o pacote inteiro (skill `thegrowth-design`): modo escuro no oceano, rótulo em caixa alta acima do título, título com um trecho em destaque, tile de ícone com gradiente violeta, cartão de vidro, brilho e grão, cartão de marca de 18px. **Nada disso entra nas telas do app** (PD-046 · PD-076).

## Sistema visual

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

- Tokens: `src/styles/globals.css` (`--brand-ocean` · `--brand-cobalt` · `--brand-aqua` · névoa · `--brand-navy` e `--brand-black` do logotipo + mapeamento shadcn). Nenhum hex em componente.
- Marca: `src/components/shell/brand-mark.tsx` (`BrandSymbol` · `BrandWordmark`, com `negative` para fundo navy) · `brand-paths.ts` (vetores gerados dos arquivos: símbolo medido, logotipo traçado com potrace — não editar à mão) · `public/favicon.svg` · `index.html` (título "The Growth", `theme-color`).
- Barra lateral no oceano com conteúdo claro; `theme-color` #060B18. Dark mode do app: não decidido.

## Histórico

- 2026-09-21 · PD-022 — Growth Co. (Brand Guidelines v1.0, imagem do usuário): nome Growth Co., tagline "IA para crescer melhor.", Navy `#0A1F44`, o ponto cobalto como sistema. **Substituída por PD-045** em 2026-09-23; cobalto, aqua, cloud, slate, Sora/Inter e as regras de IA seguem como herança.
- 2026-09-30 · PD-078 — design system da marca (Claude Design): oceano, azul, ciano, névoa, Geist e Poppins substituem o que era herdado da Growth Co.; o navy do símbolo fica só no logotipo.
