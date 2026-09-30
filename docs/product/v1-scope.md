# Escopo V1

Atualizado 2026-09-26 · base: PRD Demand Intelligence (vigente) + PD-001..070 (revisão de 24/09)

## Lógica

```
PRD
│
├─ requisito claramente V1 ──────┐
├─ hipótese / escopo incerto ────┼─→ DECISÕES (confirmam · alteram · removem · adiam) ─→ V1-SCOPE ATUAL
└─ V2 / fora ────────────────────┘
```

Nem todo IN precisa de PD. Coluna **Base**: `PRD` requisito claro · `PD-NNN` decisão que confirma/altera.

## IN

| Item | Base | Nota |
|---|---|---|
| Auth · Workspace › Company › Users & roles | PRD · PD-053 · PD-078 · PD-079 · PD-080 | login por e-mail e senha no Supabase Auth, sem Google na V1 (PD-079): criar conta, confirmar o e-mail, entrar, recuperar senha, aceitar convite; o espaço de trabalho é de quem o criou (PD-078); perfis Administrador e Membro, convites (convidar · reenviar · cancelar · remover) e limite de pessoas do plano, no banco para a empresa real e no navegador para os exemplos (PD-080); trocar senha logado, sair de todos os aparelhos e excluir conta ficam para um contrato de Configurações |
| Billing foundation (plano · assinatura · limites) | PRD · PD-053 | plano Performance com os limites de hipótese do PRD (3 empresas · 5 pessoas · 300 créditos de IA); empresa e pessoa adicionais com "Solicitar", créditos com "Comprar"; preço e cobrança indefinidos |
| Créditos de IA (saldo · franquia · consumo · histórico · compra · avisos) | PRD § 22 · PD-057 | saldo da conta, um para as duas empresas; gastam Perguntar à IA, agentes (por entrega, 21 no catálogo · PD-058) e rotinas, com o custo antes de executar; saldo baixo e esgotado na tela e no sino; pacotes de 100 por R$ 50, 300 por R$ 135 e 500 por R$ 200 (PD-059) |
| Connections Growth: Meta Ads · Google Ads · GA4 | PRD · PD-006 · PD-043 · PD-055 · PD-060 | conectar em 3 passos (autorizar · escolher conta · sincronizar), uma conta por fonte na empresa, trocar conta, status, último sync; conta nova = primeira sincronização (no protótipo não termina); falha explicada (autorização expirada · erro) com Reconectar ou Tentar agora; dado real: Meta Ads primeiro, Google Ads + GA4 em seguida (PD-060 · ADR-002) |
| Connections Commerce: Shopify · Nuvemshop | PRD · PD-006 · PD-043 · PD-074 | mesmo fluxo, escolha de loja; adicional |
| Connections CRM: RD Station CRM · HubSpot · Pipedrive (no protótipo) | PD-069 · PD-074 | adicional; Clínica Aurora com RD Station CRM de exemplo; o CRM real entra depois das fontes da PD-060 |
| MQL por critério da empresa (formulário ou CRM) | PD-069 | sem critério não aparece; critério novo conta dali em diante |
| Company context (segmento · modelo · objetivos · canais · ofertas · critério de MQL) | PRD · PD-069 | progressivo; alimenta IA; segmento alimenta o benchmark (PD-071) |
| Home = Command Center + Intelligence | PD-001 · PD-047 · PD-051 · PD-067 · PD-068 | visões escolhidas pela pessoa (Geração de demanda padrão); ritmo e tendência em toda visão; um bloco de Insights; sem blocos "recentes" |
| Menu da revisão (Início · Inteligência › Dashboards · Relatórios · Metas · Análise competitiva · Monitor de GEO · Marketing OS · Formações · Processos · Serviços · Administração › Integrações · Configurações) | PD-065 | Análise competitiva e Monitor de GEO em breve; E-commerce e CRM viram conector e dashboard |
| Dashboards: predefinidos com "para quem" (Marketing · Geração de demanda · Mídia paga · E-commerce · Meta Ads vs Google Ads · Pago vs orgânico · Campanhas que vendem ou convertem · Criativos · Produtos que mais vendem · Vendas), criar por prompt, compartilhar por link, enviar como relatório | PRD (2.1 · § 16 · § 19) · PD-070 · PD-003 · PD-049 | a IA monta com peças prontas (5 créditos); sem arrastar e soltar |
| Performance + Explorer guiado | PRD (dashboards) → PD-003 · PD-049 | não é dashboard builder; é o dashboard de Marketing (fora do menu, PD-044); métricas de mídia (impressões · cliques · CTR · custo por clique · CPM; alcance e frequência da Meta Ads no detalhe) |
| Commerce: receita · pedidos · produtos · clientes · conversão · funil da loja | PRD (copilot e-commerce) → PD-006 · PD-051 · PD-065 · PD-075 | dashboard E-commerce, fora do menu; abas Visão geral (com cliques no WhatsApp e funil por categoria) · Produtos (vendidos, abandonados, sem estoque) · Clientes (base e RFV da loja) · Auditoria (vira achado); estoque por ERP fora |
| Goals: ROAS · CPL · CPA · orçamento · conversões · receita (+ comercial) | PRD · PD-054 · PD-071 | por empresa · conta · canal; só o mês corrente e as métricas do Início, no vocabulário da empresa (PD-048); projeção nas cumulativas; benchmark do histórico ou do segmento (conversão e custo) |
| Intelligence: detecção por regra + interpretação e recomendação IA | PRD (alertas) → PD-004 · PD-008 · PD-011 · PD-044 | Achados = "alertas e oportunidades" do Início (fora do menu); Home mostra top itens |
| Alertas in-app + e-mail | PRD · PD-037 | regras pré-definidas pelo produto; in-app = sino no header; e-mail com o backend |
| Ask AI: side panel contextual (contexto pinned) + expanded; threads salvas por company | PRD (copilotos) → PD-002 · PD-012 · PD-056 | fora da nav; conversa sobre AI Elements (ADR-001); avaliação útil / não útil e "Para aprofundar" (playbook ou formação) |
| Marketing OS: catálogo do PRD (21 agentes) · conversa com o agente · ação só com confirmação · custo por entrega | PRD § 21–22 → PD-058 · PD-057 · PD-044 · PD-056 · ADR-001 | conversa sobre AI Elements com transporte simulado, sem modelo; backend = Mastra (ADR-001); avaliação em cada entrega; custos dos 21 agentes confirmados pelo usuário (PD-057 · PD-058); a prévia do achado mostra a proposta do agente e registrá-la não encerra o achado de estouro (PD-062); depois da entrega só a resposta com dado custa 1 (PD-063) e entregar de novo é ação com preço (PD-061) |
| Reports: sob demanda · recorrente · web · PDF · link · e-mail · WhatsApp · marca do cliente | PRD · PD-007 · PD-052 · PD-066 | relatório e resumo da IA na mesma lista; agendado ou salvo; período com calendário; e-mail, WhatsApp e no aplicativo; PDF, link e marca do cliente fora (C28) |
| Formações: catálogo em cards · categorias · busca · formação · aula (player) · materiais · anotações · progresso · certificado | PRD · PD-007 · PD-035 · PD-044 | item próprio do menu; professor único William Brito (PRD § 5.2); conteúdo e vídeo reais fora do escopo (mock) |
| Processos: galeria de documentos para baixar (playbooks · modelos · planilhas · ferramentas · cargos) | PD-072 | arquivos de verdade (DOCX · XLSX · PDF) com a marca, trocáveis pelos definitivos |
| Serviços: catálogo de agência e consultoria com Solicitar | PD-073 | serviços de exemplo até a lista definitiva; sem preço |
| IA externa: API · MCP · tools com permissões | PRD | Settings; sem impacto na nav |
| Rastreabilidade: fonte · conta · período · métrica em toda análise | PRD | regra transversal |
| Detection Rules V1: regras determinísticas (goal · delta · budget · commerce · data quality) | PRD (alertas) · PD-008 · PD-020 | `detection-rules.md`; valores = PROVISIONAL DEFAULTS; usuário só metas + on/off |
| Relação Growth × Commerce via tracking (progressive enhancement) | PD-019 | sem tracking → indisponível + CTA |
| Resumo da IA (antigas rotinas): prompts agendados (Perguntar à IA ou agente · frequência · entrega · histórico) | PRD v2 · PD-027 · PD-066 | dentro de Relatórios; não altera campanhas |
| Integrações e Configurações em Administração (antes Configurações › Conexões) | PRD · PD-028 · PD-044 | mesmo estado de conexões |
| Início com visões predefinidas escolhidas pela pessoa (Geração de demanda · Marketing · Vendas · E-commerce) | PRD v2 · PD-067 | sem montar blocos; visão sem conector pede o conector (adicional) |
| Multiempresa: seletor com resumo por empresa · estado da empresa separado · Aprender da pessoa | PRD v2 § 9 · PD-040 · PD-041 · PD-042 | protótipo com duas empresas (Norte · Clínica Aurora); criar, editar e arquivar empresa entram com o backend |
| Empresa sem loja (lead): o que depende de receita ou loja sai da tela; funil da página de destino (GA4) no lugar de produtos | PD-040 · PD-048 | ROAS só com receita; resultado = leads e CPL (quem vende: conversões e CPA) |

Stack do protótipo: React · TypeScript · Vite · React Router · shadcn/ui (Vega · Base UI · Lucide · CSS variables) — PD-021; referência visual Geist — PD-076.

## OUT (V1)

- Dashboard builder livre (arrastar e soltar, editar peça por peça) — PD-003 · PD-070 (a IA monta a partir das peças prontas)
- Análise competitiva e Monitor de GEO com dado — PD-065: no menu como "em breve"; cada uma pede contrato antes
- Montar blocos do Início e blocos "recentes" — PD-051 · PD-067 (a pessoa escolhe visões prontas)
- Atribuição cross-channel proprietária
- Execução autônoma / ação sem confirmação
- Motor avançado de anomaly detection — PD-008
- Marketplace aberto · gestão de projetos · CRM próprio · BI enterprise · orquestração multiagente complexa
- ERP / MRP / MES / WMS / PCP próprios

## LATER

- Vertical Indústria: Bling · Omie · estoque · demanda · forecast — PD-006 (extensão futura)
- Áreas secundárias — PD-007 · PD-065: Análise competitiva e Monitor de GEO (no menu, em breve)
- PRD V2: data lake / camada semântica · CRM real (HubSpot · RD · Pipedrive; no protótipo desde PD-069) · inteligência proativa avançada · workshop tools

## UNCERTAIN

| Item | Por que | Resolve |
|---|---|---|
| Execução assistida nas plataformas (preview → confirmação) | depende das APIs; experiência prevista (Action Preview), entrega condicional | descoberta técnica |
| Salvar / compartilhar visões do Explorer | compartilhar vale para dashboards (PD-070); visões do Explorer seguem sem salvar | adiado |
| Análise preditiva além da projeção do mês (intervalo de confiança, horizonte, probabilidade de atingir, campanhas com potencial) | PRD § 11 · § 23; no protótipo: projeção do mês nas metas cumulativas (PD-054) | descoberta com dado real |
| Custo por modelo, expiração do crédito comprado, forma de pagamento | PRD § 22 · § 39; custo por execução (PD-057) e preço (PD-059) decididos; o preço do crédito ainda sem custo de modelo medido; a estimativa do ADR-002 põe a resposta do Perguntar à IA no Opus 5 em cerca do dobro de 1 crédito | medir com a API no ar e revisar antes do lançamento (Q49 A · ADR-002); cobrança |
