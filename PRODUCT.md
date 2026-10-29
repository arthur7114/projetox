# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Primário:** gestor de marketing/growth interno de uma PME com aquisição digital e loja online (e-commerce/D2C, SaaS ou B2B com mídia paga). Usa diariamente: abre a Home, investiga no Explorer, roda Agents, monta Reports. Confirmado em 2026-09-21.
- **Secundário (PD-006):** dono/fundador (leitura rápida do Início, dos Relatórios e do link de um dashboard) · agências e gestores com várias empresas (troca de empresa, Desempenho e Relatórios para clientes). O espaço de trabalho tem as empresas do plano, cada uma com a própria conexão, equipe e dado, e o seletor só lista as empresas da pessoa (PD-041 · PD-042 · PD-087). Quem só olha recebe o link público do dashboard (PD-096).
- Situação: dados espalhados entre mídia (Meta Ads · Google Ads · GA4), loja (Shopify · Nuvemshop) e planilhas; pouco tempo e sem time analítico.

## Product Purpose

Command center de growth e loja que mostra o que mudou e ajuda a agir. Conecta dados, inteligência artificial, conhecimento e execução para que a PME entenda o que está acontecendo, decida o próximo passo e cresça com mais clareza. Sucesso = decisões tomadas com evidência, em menos tempo, com ação registrada.

## Positioning

Não é dashboard, plataforma de cursos, ferramenta de tráfego nem conjunto de agentes: é a combinação. Detecção **determinística** (regras do produto) + interpretação e recomendação **por IA com evidência** (DADO · INTERPRETAÇÃO · HIPÓTESE · RECOMENDAÇÃO, PD-016), sempre rastreável (fonte · conta · período · métrica). Nada executa sozinho: recomendação → preview → confirmação → registro.

## Operating Context

- Company = unidade de contexto (metas · conexões Growth + Commerce · contexto de negócio). Workspace pode ter várias companies.
- Fluxos: Home → Insight → Investigate (Performance/Commerce) → Ask AI → Recomendação → Action Preview / Agent / Report. Módulos funcionam sozinhos (entrada direta em Formações, Processos, Dashboards, Marketing OS, Relatórios, Serviços).
- Menu da revisão de 24/09 (PD-065): Início · Inteligência (Dashboards · Relatórios · Metas) · Análise competitiva · Monitor de GEO · Marketing OS · Formações · Processos · Serviços · Administração (Integrações · Configurações). Análise competitiva e Monitor de GEO estão em Beta, com dados de exemplo rotulados (PD-087). Desempenho e E-commerce (dashboards) e Achados (do Início) ficam fora do menu, a um clique. E-commerce e CRM são conectores adicionais (PD-074), hoje "Em breve" (PD-095).
- Ask AI é ação global persistente no header, painel lateral não-modal com contexto pinned; não é rota (PD-002 · PD-012).
- Português (pt-BR) em **todo** texto visível da interface (PD-023). Exceção só para marca de terceiro (Meta Ads · Google Ads · GA4 · Shopify · Nuvemshop · WhatsApp), a marca do produto (Reven · PD-230), sigla que é o nome da coisa no mercado (ROAS · CPL · CPA · CPM · CTR · UTM · SKU) e os dois nomes de menu do print, "Dashboards" e "Marketing OS" (PD-044). Glossário completo em `docs/product/decisions.md` › PD-023.
- Resultado da mídia no vocabulário da empresa (PD-048): quem vende fala **conversões e CPA**; quem capta fala **leads e CPL**. A empresa escolhe no contexto (Configurações › Contexto da empresa) e o código lê `vocab` em `src/lib/conta/empresa-aberta.ts`.

## Capabilities and Constraints

- Fase atual: **produto real com login** (PD-087, reforma de 2026-10-16). Login obrigatório (Supabase Auth, PD-079), espaço de trabalho, empresas e equipe por convite (PD-053 · PD-078); a Meta Ads conectada de verdade, 13 meses de histórico e sincronização de hora em hora (PD-081 · PD-082); toda tela lê o banco pela API; a IA pelo OpenRouter, com a chave do espaço e o modelo que ele escolheu (PD-088 · ADR-003), lendo imagem na conversa (PD-089). Não há empresas de exemplo nem modo protótipo; o navegador guarda só preferência de interface. Sem as variáveis do banco, o deploy mostra "Configuração pendente".
- Módulos V1 (menu da PD-065):
  - **Início:** painel da Meta Ads com o ritmo do mês, o resultado em destaque e quatro cartões que levam ao Desempenho na métrica; Insights e Precisa de ação; sem dado, Comece por aqui (PD-083 · PD-087). Achados e Detalhe do achado como "ver todos", com triagem e decisão registrada.
  - **Inteligência › Dashboards** (PD-091): predefinidos com "para quem", calculados da Meta Ads (os que dependem de GA4, loja ou CRM mostram o conector que falta, sem número); criar por prompt com a IA (5 créditos, até 4 imagens); salvo no banco e visível para a empresa; compartilhar por link público com token revogável, vivo, no período móvel escolhido. Desempenho (visões Visão geral, Mídia e Aquisição, campanha → conjunto → anúncio) e E-commerce ("Nenhuma loja conectada" até haver conector · PD-095) ficam fora do menu.
  - **Relatórios** (PD-092): relatório gerado do dado no servidor e guardado como retrato; resumo da IA pelo Copiloto (1 crédito por execução); agenda no banco; entrega no aplicativo sempre e por e-mail quando configurado; WhatsApp "Em breve".
  - **Metas:** metas do mês sobre a Meta Ads, sugestão pelo mês passado (sem benchmark de segmento inventado) e regras de detecção ligáveis.
  - **Marketing OS** (PD-090): os 17 agentes da PD-085 rodam no servidor pelo OpenRouter, com imagem na conversa; barra lateral de conversas (Nova conversa, busca, grupos por data, renomear, fixar, excluir, título gerado pela IA); o catálogo é a tela de nova conversa. Agente que precisa de GA4 ou de loja diz isso e não cobra; o Gestor de CRM entrega o modelo sem número. A Meta Ads só tem leitura: ação proposta vira decisão registrada no achado.
  - **Formações** (PD-094): catálogo do banco, começa vazio, editado pela equipe da Reven em Formações › Editar catálogo; vídeo por URL (YouTube, Vimeo, Panda); progresso, anotações e certificado por pessoa, com validação pública. **Processos:** os documentos reais de `public/materiais`, "baixado" por pessoa no banco. **Serviços:** catálogo com Solicitar, que grava o pedido da empresa no banco e avisa o time por e-mail.
  - **Administração › Integrações:** Mídia, Análise do site, E-commerce e CRM (adicionais) e Inteligência artificial. Conectam hoje a Meta Ads e o OpenRouter; Google Ads, GA4, Shopify, Nuvemshop e os CRMs aparecem como "Em breve" (PD-095). **Configurações:** espaço de trabalho e empresas (com o modelo de IA), contexto da empresa (MQL "Em breve"), usuários e perfis com convites, notificações, plano e créditos de IA. **Comece por aqui** (`/onboarding?passos=1`): Meta Ads, IA, contexto, metas e equipe, com o estado de cada passo.
  - **Monitor de GEO/AEO** (PD-117 a PD-121): presença, participação e fontes nas respostas reais do ChatGPT, do Gemini e do Google com IA, sem posição média.
  - **Beta:** Análise competitiva, com dados de exemplo rotulados ("Beta · dados de exemplo"), que nunca vão para a IA (PD-087).
  - Fonte: `docs/product/v1-scope.md`; contratos em `docs/product/screen-contracts.md`.
- Notificações (PD-093): o sino lê do banco, por pessoa: achado novo em Precisa de ação, falha de conexão, saldo baixo ou esgotado, convite aceito, relatório pronto, resumo da IA, pedido de serviço. Preferência por tipo em Configurações; e-mail das notificações "Em breve" (relatórios e resumos têm o e-mail próprio).
- Créditos de IA (PD-057 · PD-084): saldo do espaço, no banco, franquia de 300 por mês, debitado sempre no servidor. Gastam: resposta com dado do Perguntar à IA (1, PD-064); Marketing OS, a entrega pelo custo do agente e depois 1 por resposta com dado, sem gastar no pedido nem na pergunta do agente (PD-090); dashboard por prompt (5, PD-091); resumo da IA (1 por execução, de quem criou, PD-092). O custo aparece antes; sem saldo, não roda. Não gastam: leitura da IA nos achados, Insights, relatórios, metas e dashboards salvos. A recarga é pedida ao time (PD-084), nos pacotes da PD-059. O preço em créditos é o mesmo em qualquer modelo (PD-088).
- Empresa sem loja e fontes que faltam (PD-040 · PD-095): o que depende de loja mostra "Nenhuma loja conectada"; receita e ROAS só para quem vende; o que depende de GA4 ou CRM (funil da página de destino, Vendas, MQL) mostra o conector que falta, nunca zero nem exemplo.
- Stack (PD-021): React · TypeScript · Vite · React Router · shadcn/ui (Vega, referência Geist · PD-076 · Base UI · Lucide · CSS variables) · Recharts via shadcn chart · TanStack Table v8. Conversas (Perguntar à IA, Marketing OS e Criar dashboard): AI SDK (`useChat` com `DefaultChatTransport`) + AI Elements. API: Hono na Vercel; banco, login e agenda: Supabase (ADR-002). Agentes: Mastra no servidor (ADR-001); modelo pelo OpenRouter (`@openrouter/ai-sdk-provider` · PD-088 · ADR-003); e-mail pelo Resend. Sem design system paralelo.
- Regras de detecção: thresholds do produto (PROVISIONAL DEFAULTS, PD-020), rodando no banco (`interno.detectar`); usuário edita metas e liga/desliga regras.
- Não decidido: dark mode · DataGrid · state global · biblioteca de cache da API. Decidido: movimento com a biblioteca motion, o dado sobe uma vez e para (PD-163); tokens da passada visual (PD-162); backend (Vercel + Supabase), login (Supabase Auth) e Meta Ads como primeira fonte (ADR-002 · PD-060); IA pelo OpenRouter com o modelo escolhido pelo espaço, padrão GPT-6.1 Sol (PD-088, no lugar do modelo fixo da PD-084); raio 14px dos contêineres (PD-024); Marketing OS (PD-058 · PD-085 · PD-090).

## Brand Commitments

- Nome **Reven** (PD-230, 2026-10-28; antes The Growth · PD-045 e Growth Co. · PD-022). Logotipo "Reven" + três barras cinza; símbolo: as mesmas barras num quadrado preto. The Growth é o grupo que vende os Serviços. Transcrição em `docs/product/brand.md`. Repositório continua `projetox`.
- Paleta e tipografia do design system da marca (PD-086 · skill `thegrowth-design`), no modo claro: texto oceano #060B18 · azul #2563EB (ação, link, série atual) · ciano #34D3EA (destaque sobre o oceano) · névoa nos neutros · barra lateral e destaque no oceano. Geist na interface, Poppins no h1 e no KPI. O navy #023759 do símbolo e o preto #000 ficam só no logotipo, que é vetor, não fonte. Recursos de marca (caixa alta acima de título, tile com gradiente, vidro, brilho, grão) só em materiais, nunca nas telas.
- Personalidade (herdada): inteligente · clara · confiante · contemporânea · tecnológica, mas humana.
- Sistema: o elemento da marca são **as barras que sobem**; IA representada por nós, conexões, camadas, movimento — **nunca robôs ou símbolos óbvios**. DO: grids e respiro · destacar dados e decisões · azul como sinal · IA útil. DON'T: foguetes/robôs · poluir · parecer agência · exagerar no neon.
- Voz: linguagem de negócio, densa e analítica; nunca "causa provável" — a hipótese é hipótese. Sem "AI slop" (PD-046): frase curta, sem travessão, sem cadeia "·" longa, sem metacomentário de protótipo, sem frase que explica o produto, sem rótulo em caixa alta acima de título, uma atribuição de IA por bloco. Regras e glossário em `DESIGN.md` › Voz e `decisions.md` › PD-023 · PD-046.

## Evidence on Hand

- Brand Guidelines v1.0 (imagem entregue pelo usuário) → `docs/product/brand.md`.
- PRD gerado com IA em `docs/source/PRD-demand-intelligence.pdf` (vigente desde 2026-09-23; texto em `.txt`; v2 em `PRD-growth-v2.md`, v1 em `PRD-growth.pdf`) — hipóteses, não verdade (hierarquia em `CLAUDE.md`). Conflitos PRD × decisões: `decisions.md` › Conflitos C1–C29; nenhuma pergunta aberta em `open-questions.md` (Q34–Q45 respondidas em 2026-09-23 → PD-047..056).
- **Os dados da UI são reais** (PD-087): empresas, pessoas, campanhas, números, achados, conversas, dashboards, relatórios, formações e pedidos vêm do banco, da Meta Ads e do OpenRouter. Onde a fonte não existe, a tela diz isso ("Conecte o GA4 · Em breve"), sem zero nem exemplo. **Exceção:** Análise competitiva e Monitor de GEO, em Beta, usam dados de exemplo rotulados (`src/mocks/beta/*`: "Sua marca" e as concorrentes "Marca A/B/C"), que nunca vão para a IA. O catálogo de Formações começa vazio. Ainda não existem clientes, depoimentos, benchmarks de segmento ou preços públicos para citar; nada disso pode ser inventado.

## Product Principles

1. Evidência antes de opinião: toda leitura segue DADO · INTERPRETAÇÃO · HIPÓTESE · RECOMENDAÇÃO.
2. Simplicidade PME: poucas telas, visões prontas, linguagem de negócio, onboarding progressivo.
3. IA em contexto e como apoio à decisão: pergunta onde ela surge; nada executa sem confirmação.
4. Modular: cada módulo vale sozinho e se conecta quando faz sentido; sem jornada obrigatória.
5. Opera acima dos sistemas: não substitui ads, analytics, loja ou ERP.

## Accessibility & Inclusion

WCAG 2.2 AA como piso (confirmado 2026-09-21): contraste ≥ 4.5:1 em texto, foco visível, tudo operável por teclado. Slate #94A3B8 nunca como cor de texto.
