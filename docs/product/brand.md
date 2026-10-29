# Brand — Reven (PD-230)

Fonte: símbolo e logotipo entregues pelo usuário em 2026-09-23 ("Aplica a marca real"). Paleta, tipografia e regras de uso vêm do design system da marca entregue em 2026-09-30 (PD-086 · `.claude/skills/thegrowth-design`). Os arquivos prevalecem em caso de dúvida.

## Nome e marca

- Nome: **Reven** (PD-230, 2026-10-28; antes The Growth, PD-045). No feminino: "a Reven", "na Reven". **The Growth** segue como o grupo que vende os Serviços (agência e consultoria).
- **Logotipo (PD-230, 2026-10-28)**: "Reven" em preto + três barras cinza que sobem à direita, na linha de base, com pontas redondas e quase encostadas. Arquivos entregues pelo usuário: `logo-reven-black.svg` e `logo-reven-white.svg`. 
- **Símbolo**: as mesmas três barras, brancas, centradas num quadrado preto de cantos suaves (raio ≈ 6,4% do lado). Alturas ≈ 1 : 1,7 : 2,5. Não veio no pacote: derivado do logotipo por Claude (PD-230).

```
┌──────────┐
│      ▐█▌ │    símbolo              Reven ▗▟█     logotipo
│   ▐█▌▐█▌ │    (quadrado preto,                   (letras pretas,
│ ▐█▌▐█▌▐█▌│     barras brancas)                    barras #717171)
└──────────┘
```

Versões na plataforma:

```
sobre papel        letras pretas · barras #717171              login · certificado · link público
sobre escuro       letras brancas · barras #D3D3D3             sidebar aberta · painel do login
símbolo            quadrado preto · barras brancas             favicon · ícone
símbolo no oceano  quadrado branco a 10% · barras brancas      rail de ícones da sidebar
```

## Paleta (PD-086)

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
| Preto do logotipo | `#000000` | letras do logotipo e quadrado do símbolo e do favicon (`--brand-black`) |
| Barras do logotipo | `#717171` · `#D3D3D3` | barras sobre papel · sobre escuro (`--brand-bar` · `--brand-bar-negative`) |

Derivado para contraste: limite de campo `--input #7F8FAA` (3,28:1; o névoa 250 do pacote dá 1,5:1).
Semântica de dado fora da paleta: positivo `emerald` · risco `amber` · negativo `--destructive #DC2626` (vermelho não é cor da marca).
Contraste: texto 19,7:1 no papel · branco no azul 5,2:1 · texto da barra lateral 13,2:1 · foco ciano no oceano 10,9:1.

## Tipografia (PD-086)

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

- Tokens: `src/styles/globals.css` (`--brand-ocean` · `--brand-cobalt` · `--brand-aqua` · névoa · `--brand-black`, `--brand-bar` e `--brand-bar-negative` do logotipo + mapeamento shadcn). Nenhum hex em componente.
- Marca: `src/components/shell/brand-mark.tsx` (`BrandSymbol` · `BrandWordmark`, com `negative` para fundo escuro) · `brand-paths.ts` (vetores copiados dos SVGs entregues; o símbolo sai das mesmas barras — não editar à mão) · `public/favicon.svg` · `index.html` (título "Reven", `theme-color`).
- Barra lateral no oceano com conteúdo claro; `theme-color` #060B18. Dark mode do app: não decidido.

## Histórico

- 2026-09-23 · PD-045 — logotipo "The Growth" + barras navy, símbolo num quadrado navy `#023759`. **Logotipo, símbolo e navy substituídos pela PD-230** em 2026-10-28.
- 2026-09-21 · PD-022 — Growth Co. (Brand Guidelines v1.0, imagem do usuário): nome Growth Co., tagline "IA para crescer melhor.", Navy `#0A1F44`, o ponto cobalto como sistema. **Substituída por PD-045** em 2026-09-23; cobalto, aqua, cloud, slate, Sora/Inter e as regras de IA seguem como herança.
- 2026-09-30 · PD-086 — design system da marca (Claude Design): oceano, azul, ciano, névoa, Geist e Poppins substituem o que era herdado da Growth Co.; o navy do símbolo fica só no logotipo.
