# Escopo V1

Atualizado 2026-10-16 · base: PRD Demand Intelligence (vigente) + PD-001..096 (reforma de 16/10: fim dos dados de exemplo, PD-087 a PD-096)

As PD-087 a PD-096 foram decididas pelo Claude com a autorização do usuário ("tome todas as decisões, eu só reviso", mensagem de 2026-10-15 à noite), seguindo padrões de mercado citados em cada linha; o usuário revisa. Regra que vale para todo o IN: nenhuma tela mostra número, nome, pessoa, data ou item inventado; onde a fonte ainda não existe, a tela diz isso e não mostra zero nem exemplo (PD-087 · PD-095). Exceção: as duas áreas Beta.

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
| Auth · Espaço de trabalho › Empresa › Pessoas e perfis | PRD · PD-053 · PD-078 · PD-079 · PD-087 | login obrigatório por e-mail e senha no Supabase Auth, sem Google na V1 (PD-079): criar conta, confirmar o e-mail, entrar, recuperar senha, aceitar convite; sem modo protótipo nem empresas de exemplo (PD-087); o espaço de trabalho é de quem o criou (PD-078); perfis Administrador e Membro, convites (convidar · reenviar · cancelar · remover) e limite de pessoas do plano, no banco; trocar senha logado, sair de todos os aparelhos e excluir conta ficam para um contrato de Configurações |
| Primeiro acesso e Comece por aqui | PD-019 · PD-087 | sem empresa, a shell leva a `/onboarding` (criar a primeira: nome, segmento, vendas ou leads); depois, Comece por aqui (`/onboarding?passos=1`): Meta Ads, IA, contexto, metas e equipe, com o estado lido do banco, sem bloquear; cada passo leva ao lugar que o resolve ou diz a quem pedir; volta pelo botão em Configurações; o Início sem dado mostra a mesma lista |
| Plano (plano · assinatura · limites) | PRD · PD-053 | plano Performance com os limites de hipótese do PRD (3 empresas · 5 pessoas · 300 créditos de IA), só leitura; preço e cobrança indefinidos |
| Créditos de IA (saldo · franquia · consumo · histórico · recarga · avisos) | PRD § 22 · PD-057 · PD-084 · PD-090 · PD-091 · PD-092 | saldo do espaço, no banco, debitado sempre no servidor; gastam: resposta com dado do Perguntar à IA (1), entrega de agente (custo do agente) e depois a resposta com dado (1), dashboard por prompt (5, quando a prévia fica pronta), resumo da IA (1 por execução); pedir, a pergunta do agente, a leitura dos achados, os Insights, relatórios e dashboards salvos não gastam; custo à vista antes, sem saldo não roda; saldo baixo e esgotado na tela e no sino (PD-093); recarga pedida ao time (PD-084), nos pacotes da PD-059; o preço é o mesmo em qualquer modelo (PD-088) |
| IA do espaço pelo OpenRouter | PD-088 · ADR-003 | Integrações › Inteligência artificial: Conectar com o OpenRouter (OAuth com PKCE) ou colar a chave, trocar e desconectar; a chave da plataforma como reserva; o espaço escolhe o modelo numa lista curta (GPT-6.1 Sol padrão · Claude Opus 5.5 · Claude Sonnet 5.5 · Gemini 3.8 Flash · Claude Haiku 5.5); custo real medido pelo OpenRouter; só quem gerencia o espaço (PD-078) muda, Administrador e Membro veem; sem chave, as telas de IA levam a conectar ou dizem a quem pedir |
| Imagens nas conversas | PD-089 | até 4 imagens por mensagem (PNG · JPG · WEBP · GIF) pelo clipe, colando ou arrastando; reduzidas no navegador e guardadas no banco de quem enviou; a IA diz quando o número veio do print e compara com a Meta Ads; mesmo custo; no Perguntar à IA, no Marketing OS e no Criar dashboard |
| Conexão Meta Ads (real) | PRD · PD-043 · PD-055 · PD-060 · PD-081 · PD-082 | autorizar (só `ads_read`) → escolher a conta → importar 13 meses; sincroniza de hora em hora; uma conta por empresa; trocar conta; estado e último sync; falha explicada (autorização expirada · erro) com Reconectar ou Tentar agora; conta sem histórico fica em primeira sincronização, sem número; padrão Supermetrics/Windsor (conectar = autorizar e escolher a conta) |
| Fontes sem conector como "Em breve" | PD-074 · PD-095 | Integrações em grupos (Mídia · Análise do site · E-commerce e CRM, adicionais · Inteligência artificial, `?categoria=`); Google Ads, GA4, Shopify, Nuvemshop, RD Station CRM, HubSpot e Pipedrive aparecem como "Em breve", sem botão; tela ou peça que depende delas mostra o conector que falta; padrão Supermetrics/Windsor (catálogo de conectores por categoria, com o que ainda não existe marcado) |
| Contexto da empresa | PRD · PD-069 | o Administrador edita numa gravação só: nome, resultado da mídia (vendas ou leads), segmento, site, descrição, público, ofertas, canais e objetivos; o Membro lê; trocar o vocabulário refaz os achados; os agentes do Marketing OS leem tudo, o Perguntar à IA usa nome, segmento e resultado; MQL "Em breve" (precisa de CRM ou formulário · PD-095) |
| Início | PD-001 · PD-068 · PD-083 · PD-087 | painel da Meta Ads: frase do ritmo, resultado em destaque com o custo (e a receita atribuída para quem vende), quatro cartões que abrem o Desempenho na métrica, Insights, Precisa de ação e Em acompanhamento; sem dado, Comece por aqui; falha com "Tentar de novo" |
| Menu da revisão (Início · Inteligência › Dashboards · Relatórios · Metas · Análise competitiva · Monitor de GEO · Marketing OS · Formações · Processos · Serviços · Administração › Integrações · Configurações) | PD-065 · PD-087 | Análise competitiva e Monitor de GEO em Beta; E-commerce e CRM viram conector e dashboard |
| Dashboards: predefinidos, criar por prompt, link público | PRD (2.1 · § 16 · § 19) · PD-003 · PD-049 · PD-070 · PD-091 · PD-096 | predefinidos com "para quem" calculados da Meta Ads (Marketing · Mídia paga · Geração de demanda · Campanhas que vendem ou convertem · Criativos); os que dependem de outra fonte (Meta Ads vs Google Ads · Pago vs orgânico · E-commerce · Produtos que mais vendem · Vendas) mostram o conector que falta, sem número; criar por prompt com a IA a partir de peças prontas (5 créditos, cobrados quando a prévia fica pronta; pergunta e fonte que falta não gastam; até 4 imagens); salvo no banco e visível para a empresa; Pedir mudança grava nova versão; compartilhar por link público com token revogável, que mostra o dashboard vivo no período móvel escolhido, com "dados até", sem login e sem indexar; sem arrastar e soltar; padrão HubSpot/Databox (criar por prompt) e Looker Studio/Databox (link público vivo) |
| Desempenho (dashboard Marketing) + detalhe da campanha | PRD (dashboards) → PD-003 · PD-049 · PD-083 | fora do menu; visões Visão geral · Mídia · Aquisição (`?visao=`), `?metrica=` abre o gráfico, colunas por visão, filtro de status; campanha → conjunto → anúncio, lidos ao abrir; detalhe com anúncios e criativos, Perguntar à IA, Pedir ao agente e Criar relatório; alcance e frequência ainda não sincronizados |
| E-commerce sem loja | PD-065 · PD-075 · PD-095 | fora do menu; enquanto não há conector de loja, todas as abas e o detalhe do produto mostram "Nenhuma loja conectada", o que a área vai mostrar e Shopify e Nuvemshop "Em breve" |
| Metas | PRD · PD-054 · PD-071 · PD-083 · PD-087 | metas do mês sobre a Meta Ads, no vocabulário da empresa (PD-048); projeção nas cumulativas; sugestão pelo mês passado (5% melhor; orçamento igual), sem benchmark de segmento inventado; regras de detecção ligáveis |
| Inteligência: detecção por regra + leitura da IA | PRD (alertas) → PD-004 · PD-008 · PD-011 · PD-044 · PD-083 · PD-084 | regras rodando no banco a cada sincronização; Achados (fora do menu) com triagem (adiar · resolver · reabrir, com Desfazer) e decisão registrada; abrir marca como visto; leitura da IA em Precisa de ação; Pedir ao agente |
| Notificações | PRD · PD-037 · PD-093 | sino do banco por pessoa: achado novo em Precisa de ação, falha de conexão, saldo baixo ou esgotado, convite aceito, relatório pronto, resumo da IA, certificado e andamento de pedido de serviço; preferência por tipo em Configurações › Notificações; e-mail das notificações "Em breve" |
| Perguntar à IA: painel contextual + expandido; conversas por pessoa | PRD (copilotos) → PD-002 · PD-012 · PD-056 · PD-084 · PD-088 · PD-089 | fora da nav; conversa sobre AI Elements; o Copiloto responde pelo OpenRouter com o modelo do espaço, consultando a Meta Ads com a sessão da pessoa; conversas no banco, de quem pergunta; até 4 imagens; 1 crédito por resposta com dado; útil / não útil; sem a Meta Ads com dado, responde sobre o que a pessoa mandou e diz que a conta não está conectada |
| Marketing OS: 21 agentes no servidor (17 entregam com o dado da Meta Ads) · barra de conversas · ação só com confirmação | PRD § 21–22 → PD-058 · PD-085 · PD-090 · ADR-001 | os agentes da PD-085 rodam no servidor pelo OpenRouter, com o dado da Meta Ads e o contexto da empresa; barra lateral de conversas (Nova conversa, busca, grupos Hoje · Ontem · 7 dias · 30 dias · Antes, renomear, fixar, excluir, título gerado pela IA); o catálogo é a tela de nova conversa; chamada contextual por `?campanha=`, `?achado=` e `?material=`; Analista de funil e Especialista em rastreamento dizem "precisa de GA4", Analista de e-commerce "precisa de loja", Gestor de CRM entrega o modelo sem número; sem créditos (PD-131); a Meta Ads só tem leitura, então ação proposta vira decisão registrada no achado; padrão ChatGPT/Claude.ai (histórico em barra lateral) |
| Relatórios: sob demanda · agendado · no aplicativo · e-mail | PRD · PD-007 · PD-052 · PD-066 · PD-092 | relatório gerado do dado no servidor e guardado como retrato (execução no histórico); agenda no banco (pg_cron a cada 15 minutos); entrega no aplicativo sempre e por e-mail (Resend) quando configurado; "Enviar teste para mim"; Criar relatório a partir da campanha ou do achado; WhatsApp "Em breve"; PDF, link e marca do cliente fora (C28); padrão Reportei/DashThis (relatório agendado por e-mail) |
| Resumo da IA (antigas rotinas): instrução agendada | PRD v2 · PD-027 · PD-066 · PD-092 | dentro de Relatórios; roda o Copiloto e gasta 1 crédito por execução, de quem criou; entrega no aplicativo e por e-mail; não altera campanhas |
| Formações: catálogo do banco · formação · aula · anotações · progresso · certificado · edição pela equipe | PRD · PD-007 · PD-035 · PD-044 · PD-094 | item próprio do menu; catálogo começa vazio (sem curso inventado); a equipe da The Growth edita em Formações › Editar catálogo (`/learn/editar`): formação, aulas, ordem, publicar; vídeo por URL (YouTube · Vimeo · Panda, ou arquivo .mp4/.webm); progresso, posição do vídeo, anotações e certificado por pessoa, no banco; validação pública em `/certificados/:codigo`, sem e-mail |
| Processos: galeria de documentos para baixar (playbooks · modelos · planilhas · ferramentas · cargos) | PD-072 · PD-094 | documentos reais em `public/materiais` (DOCX · XLSX · PDF), catálogo em `src/content/materiais.ts`; "baixado" por pessoa no banco |
| Serviços: catálogo de agência e consultoria com Solicitar | PD-073 · PD-094 | catálogo em `src/content/servicos.ts`, "Sob proposta"; Solicitar grava o pedido da empresa no banco (um em análise por serviço) e avisa o time por e-mail; andamento (Em análise · Proposta enviada · Fechado · Cancelado) em "Seus pedidos" e no sino |
| Beta: Análise competitiva e Monitor de GEO | PD-065 · PD-087 | dados de exemplo rotulados ("Beta · dados de exemplo"), com "Sua marca" e concorrentes "Marca A/B/C"; nada vai para a IA nem gasta crédito; selo beta no menu e na paleta |
| Integrações e Configurações em Administração | PRD · PD-028 · PD-044 | Configurações: Espaço de trabalho (empresas e modelo de IA) · Contexto da empresa · Usuários e perfis · Notificações · Plano · Créditos de IA |
| Perfis Administrador e Membro, sem perfil só leitura | PD-053 · PD-078 · PD-096 | quem só olha recebe o link público do dashboard (PD-091) ou o relatório por e-mail (PD-092), sem conta e sem ocupar vaga; padrão Notion/Linear (poucos papéis; quem só olha entra por link compartilhado) |
| Rastreabilidade: fonte · conta · período · métrica em toda análise | PRD | regra transversal |
| Regras de detecção V1: determinísticas (meta · variação · orçamento · qualidade do dado) | PRD (alertas) · PD-008 · PD-020 · PD-083 | `detection-rules.md`; rodam no banco (`interno.detectar`); valores = PROVISIONAL DEFAULTS; usuário só metas + on/off; as de loja esperam o conector |
| Multiempresa: seletor com resumo por empresa · estado da empresa separado · Formações da pessoa | PRD v2 § 9 · PD-041 · PD-042 · PD-087 | o seletor lista só as empresas da pessoa; criar empresa em Configurações › Espaço de trabalho (até 3 do plano); trocar recarrega no mesmo módulo; tudo é da empresa aberta; Formações, materiais baixados e preferências são da pessoa |
| Empresa que capta (lead) | PD-040 · PD-048 | resultado = leads e CPL (quem vende: conversões e CPA); receita e ROAS só para quem vende |

Stack (PD-021): React · TypeScript · Vite · React Router · shadcn/ui (Vega · Base UI · Lucide · CSS variables); referência visual Geist (PD-076). API Hono na Vercel, Supabase (banco, login, agenda), IA pelo OpenRouter (ADR-002 · ADR-003).

## OUT (V1)

- Dashboard builder livre (arrastar e soltar, editar peça por peça) · PD-003 · PD-070 (a IA monta a partir das peças prontas · PD-091)
- Dado de exemplo fora das áreas Beta · PD-087 (nenhum seed, empresa de exemplo, modo protótipo ou "Restaurar dados de exemplo")
- Montar blocos do Início e blocos "recentes" · PD-051 · PD-067
- Aplicar mudança na Meta Ads pelo produto · PD-090 (a conexão só tem `ads_read`; ação proposta vira decisão registrada)
- Atribuição cross-channel proprietária
- Execução autônoma / ação sem confirmação
- Motor avançado de anomaly detection · PD-008
- Marketplace aberto · gestão de projetos · CRM próprio · BI enterprise · orquestração multiagente complexa
- ERP / MRP / MES / WMS / PCP próprios

## LATER

- Google Ads e GA4 (fase 5 · PD-060), hoje "Em breve" em Integrações (PD-095); com eles voltam as visões do Início (PD-067), os predefinidos Meta Ads vs Google Ads e Pago vs orgânico, o funil da página de destino e os agentes de funil e rastreamento
- Loja (Shopify · Nuvemshop) e CRM (RD Station CRM · HubSpot · Pipedrive), hoje "Em breve" (PD-074 · PD-095); com eles: E-commerce com dado, relação mídia × loja (PD-019), Vendas e MQL (PD-069)
- WhatsApp na entrega de relatórios e resumos (PD-092: "Em breve", sem provedor)
- E-mail das notificações do sino (PD-093: preferência guardada, envio "Em breve")
- Perfil Leitor (convidado só leitura) · PD-096: por enquanto o link público do dashboard atende quem só olha
- Dado real em Análise competitiva e Monitor de GEO (hoje Beta com exemplos · PD-087)
- IA externa (API · MCP · tools com permissões) · PRD: saiu de Configurações na reforma de 16/10; volta com contrato
- Vertical Indústria: Bling · Omie · estoque · demanda · forecast · PD-006 (extensão futura)
- PRD V2: data lake / camada semântica · inteligência proativa avançada · workshop tools

## UNCERTAIN

| Item | Por que | Resolve |
|---|---|---|
| Execução assistida nas plataformas (preview → confirmação) | a conexão da Meta Ads só lê (`ads_read`); a prévia registra a decisão, sem aplicar | descoberta técnica e pedido de escopo de escrita à Meta |
| Salvar / compartilhar visões do Desempenho | compartilhar vale para dashboards (PD-091); as colunas escolhidas por visão não ficam salvas | adiado |
| Análise preditiva além da projeção do mês (intervalo de confiança, horizonte, probabilidade de atingir, campanhas com potencial) | PRD § 11 · § 23; hoje a projeção do mês nas metas cumulativas (PD-054) | descoberta com dado real |
| Preço do crédito × custo real do modelo | PRD § 22 · § 39; o espaço escolhe o modelo (PD-088) e o preço em créditos é o mesmo em qualquer um; o custo real chega do OpenRouter (`interno.custo_da_ia`), e o Opus 5.5 custa o dobro do padrão; com a chave do espaço, quem paga o modelo é o cliente | medir com uso real e revisar o preço antes do lançamento (Q49 A · ADR-002 · ADR-003) |
| Expiração do crédito comprado, forma de pagamento | a recarga hoje é um pedido ao time (PD-084) | cobrança |
| Limpeza de imagens abandonadas | imagem que subiu e não virou mensagem fica no banco | job de limpeza, quando o volume pedir |
