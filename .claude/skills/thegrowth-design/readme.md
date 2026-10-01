# The Growth — Design System

Base para os materiais funcionais da marca **The Growth** (propostas, apresentações, relatórios, posts, interfaces).

**Contexto:** The Growth — *Demand Intelligence para Marketing*. Plataforma + consultoria que reúne formações, ferramentas, playbooks, dashboards, relatórios e IA para estruturar operações de marketing e geração de demanda. Módulos: Copiloto de Growth, Marketing OS (agentes), Dashboards e Relatórios, Integrações (Meta Ads, Google Ads, Google Analytics), Workspaces. Ciclo: Conectar → Entender → Decidir → Executar → Evoluir. Nas propostas: Planejar → Executar → Gerenciar → Melhorar → Escalar. Mercado B2B: comunicação limpa, dinâmica, tecnológica e de quem já tem experiência.

## Fontes
- `uploads/Documento sem título.md` — tema shadcn/ui (estrutura de tokens, raio 0.45rem, estados de componentes).
- `uploads/[TG] Projeto Simple Hub.pptx` / `.pdf` — proposta real da The Growth. **Fonte do logo oficial**, paleta, layout de slides e padrão de copy. 18 slides, 1440×810, fundo `#060B18`, Poppins + Inter.
- Moodboard (3 imagens, `assets/moodboard/`) — grão claro com azul desfocado, card de vidro sobre luz azul, vidro canelado com brilho ciano.
- https://thegrowthco.com.br/ — apenas conceito e tom de voz.

## Índice
- `styles.css` — entrada (só `@import`).
- `tokens/` — `fonts.css`, `colors.css` (paleta + dark padrão + `.light` + `.dark`), `typography.css`, `spacing.css`, `effects.css` (gradientes, brilhos, canelado, grão).
- `components/components.css` — classes `.tg-*`.
- `components/<grupo>/` — componentes React + `.d.ts` + `.prompt.md` + card.
- `guidelines/` — cards: Colors, Type, Spacing, Textures, Brand.
- `slides/` — 5 slides de referência (capa, contexto, pilares, resultados, momento claro).
- `assets/logo/` — logo oficial (PNG): `logo-thegrowth-white/black`, `app-icon-white/black`, `symbol-bars-white/black`.
- `assets/moodboard/` — referências visuais.
- `thumbnail.html`, `SKILL.md`.

## Components
- **brand:** Logo, SectionTitle, IconTile, Stat, Step, BrandSurface
- **core:** Button, Badge, Card (default · glass · highlight · feature · solid), Separator
- **forms:** Label, Input, Textarea, Select, Checkbox, Radio, RadioGroup, Switch
- **navigation:** Tabs
- **feedback:** Alert, Dialog, Toast, Tooltip
- **data:** Table

Adições intencionais: os componentes de **brand** traduzem padrões recorrentes da apresentação (eyebrow + título, tile de ícone com gradiente, números de resultado, etapas numeradas, fundo texturizado). Os demais seguem o shadcn/ui.

## CONTENT FUNDAMENTALS
- **Idioma:** português do Brasil. Números BR: `R$ 13.832,00`, `R$ 48,2 mil`, `+55%`, `8×`, `−12%` (sinal de menos real), datas `28/09`.
- **Tom:** claro, seguro, consultivo, sem hype. Diagnóstico antes da solução ("Uma proposta de valor ampla, que pede maior especialização"). Voz de quem já fez: resultados concretos, método, cadência.
- **Estrutura de slide/seção:** EYEBROW (2–4 palavras, caixa alta) → título-afirmação com **um trecho em destaque** → corpo curto (1–2 frases, com 1 termo em negrito) → rodapé "Cliente · Projeto".
  - Eyebrows reais: CONTEXTO ATUAL · PONTOS CENTRAIS · ETAPAS DO PROJETO · MODELO FINAL DE EXECUÇÃO · MARCOS DE SUCESSO · CRONOGRAMA DO PROJETO · COMO O PROJETO SERÁ EXECUTADO.
  - Títulos reais: "Fundamentos para a **estratégia de crescimento**" · "Da estratégia para uma **rotina contínua** de crescimento" · "Resultados de **projetos anteriores**" · "4 meses **para estratégia, modelo e tração**".
- **Perguntas como guia:** pilares descritos por perguntas ("Quais perfis têm maior potencial de interesse e compra?").
- **Numeração:** etapas `01`, `02`… e `ETAPA 01 · EXEMPLO DE ENTREGAS`. Separador ponto médio ` · `.
- **Pessoa:** "você"/nome do cliente para o leitor; "a gente"/"nós" para a The Growth ("Empresas que cresceram com a gente").
- **Caixa:** sentence case em títulos e botões; caixa alta só em eyebrows e siglas (MQL, SQL, CRM).
- **Emoji:** não. Exclamação: não.
- Em mocks de dados: "Dados ilustrativos".

## VISUAL FOUNDATIONS
- **Modo:** **dark-first**. `:root` = oceano escuro. Momentos de destaque em branco com a classe `.light` (slides de respiro, documentos para impressão, tabelas densas). `.dark` existe como alias.
- **Cores:**
  - *Ocean* `#060B18` (fundo) · `#0D1426` (card sólido) · `#121C36` · `#1A2A52` · `#1E3A8A` — profundidade.
  - *Blue* `#2563EB` (primário/ação) · `#3B82F6` (números) · `#60A5FA`.
  - *Cyan* `#34D3EA` — eyebrows, bordas de destaque, anel de foco. Teal `#5EEAD4` pontual.
  - *Violet → magenta* `#7C3AED → #C026D3` — tiles de ícone e card de case. *Lilac* `#C084FC`, `#E0C6FF`, `#EADBFF`. *Blush* `#F9A8D4`, `#FBCFE8` — contraste quente, uso pontual (gráficos, brilho aurora).
  - *Mist* `#EEF3FB` (títulos no escuro) · `#C9D5E6` (corpo) · `#98A9C4` (muted) · `#6D7D99` (rodapé).
  - **Vermelho não é cor da marca** — só `--destructive` em estados de erro.
  - Proporção: ~80% oceano/névoa, ~15% azul/ciano, ≤5% violeta/lilás/rosa.
- **Tipo:** Poppins (display: títulos 400 com ênfase 600, números de resultado 600) + Geist (corpo, UI, eyebrows 700 caps +0.06em). **Sem fonte mono**: dados usam Geist com `tabular-nums`. Slide 1280: eyebrow 16, título 43, corpo 17, rodapé 12.
- **Fundos:** oceano chapado + camadas opcionais: **brilho** difuso (`--glow-ocean`, `--glow-aurora`, `--glow-mist`), **vidro canelado** (`--texture-ribbed`, faixas verticais), **grão** (`--texture-noise`, overlay ~16%). Brilho fica do lado oposto ao texto. Sem padrões geométricos nem fotos genéricas.
- **Cards:** *glass* — gradiente branco 12%→3%, borda branca 14%, raio 18px, blur 14px, sem sombra (padrão da apresentação). *solid* — `#0D1426` + borda. *highlight* — azul→ciano translúcido com borda ciano 50% (objetivo). *feature* — gradiente violeta com brilho (1 por slide).
- **Raios:** controles 5.2px, cards de UI 11.2px, cards de marca 18px, tiles de ícone ~8px, pills 9999px.
- **Bordas:** hairline 1px branco 10–14% no escuro; `#D6E0EE` no claro.
- **Sombras:** quase nenhuma no escuro; profundidade vem de brilho (`--shadow-glow-cyan/violet`). No claro, `--shadow-sm`.
- **Transparência/blur:** vidro sobre brilho; overlay de modal 70% oceano. Nunca blur sobre texto.
- **Hover:** primário 90%; outline/ghost → `--accent`. Foco: anel ciano 3px. Desabilitado 50%.
- **Motion:** transições 150–200ms ease-out; brilhos podem derivar lentamente em peças animadas. Sem bounce.
- **Layout de slide:** margem esquerda 86px (1280), título no topo-esquerda, ícone da marca no canto superior direito, rodapé "Cliente · Projeto" inferior-esquerdo. Grids 2–3 colunas, gap 14–22px.
- **Imagem:** azul frio, luz difusa, grão; ver moodboard.

## ICONOGRAPHY
- Apresentação usa ícones brancos lineares dentro de tiles 36px com gradiente violeta. Substituídos por **Lucide** (CDN `lucide@0.460.0`), traço 2px, branco em tiles (`IconTile`) ou `--mist-400` soltos. *Substituição sinalizada.*
- Diagramas (ciclos, hubs) usam círculos com gradiente ciano→azul (`--gradient-hub`) e linhas pontilhadas ciano.
- Sem emoji. Unicode só para `×`, `−`, `·`, `→`.

## Logo
Oficial, extraído da apresentação: **"The Growth"** (sans geométrica bold) + símbolo de **barras crescentes** (ponto + duas barras). Versões: branco (escuro), preto (claro), tile quadrado (`app-icon`) e símbolo isolado. Use `<Logo>` ou os PNGs em `assets/logo/`. Não recriar em tipo, não recolorir, não distorcer.

## Caveats
- Logo disponível só em PNG de ~390px — precisa de SVG para impressão.
- Inter (corpo da apresentação) substituída por Geist conforme pedido; Poppins mantida nos títulos.
- Ícones da apresentação são PNG sem nome; usado Lucide.
