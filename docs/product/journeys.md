# Jornadas essenciais

Formato: Necessidade → Entrada → Análise → Decisão → Ação → Verificação. Produto modular: nenhuma jornada é obrigatória; entrada direta em Formações · Processos · Dashboards · Marketing OS · Relatórios · Serviços.
Cada jornada serve a um ou mais jobs (`jobs-to-be-done.md`). `⚠ Unn` = ponto de quebra registrado em `usability-review.md`.
Status: 2026-10-16, reforma sem dados de exemplo (PD-087 a PD-096): todas as jornadas rodam sobre dado real (banco, Meta Ads, OpenRouter); a nova **J12 Primeiro dia real** é a porta de entrada. Antes: alinhado à navegação PD-001..070 (menu da revisão · PD-065; conectar em 3 passos · PD-043), reescrito na análise de usabilidade de 2026-09-22.
As decisões de 16/10 foram tomadas pelo Claude com a autorização do usuário ("tome todas as decisões, eu só reviso", 2026-10-15 à noite); o padrão de mercado de cada passo está citado na J12.

## J1 — Rotina da manhã · T1 · PD-001 · PD-029 · PD-083

```
Início  (painel da Meta Ads)
 │  frase do ritmo · resultado em destaque · 4 cartões com meta · "Meta Ads · atualizado há 12 min"
 ├─ cartão                    ──→ Desempenho na métrica (?visao= · ?metrica=)
 ├─ Precisa de ação (top 3)   ──→ J2
 ├─ Em acompanhamento         ──→ Achado (critério + data)
 └─ Insights (leitura da IA)  ──→ Achado · Perguntar à IA
```
Pronto quando: em < 30 s sabe se está no ritmo e para onde ir. ✓
Resolvido: U14, o orçamento "acima do ritmo" tem achado B1 no topo de Precisa de ação e a frase executiva cita o mais grave (PD-038).
🔔 no header (PD-037 · PD-093): o que chegou desde a última visita, do banco: achado novo, falha de conexão, relatório pronto, resumo da IA, saldo.

## J2 — Detectar → entender → decidir → verificar · T2 T3 T4 T5 · PD-004 · PD-008 · PD-016 · PD-031 · PD-034

```
Início › Precisa de ação  |  Achados  |  achados da campanha  |  resumo da IA  |  🔔 achado novo
 ↓
Achado      DETECÇÃO (regra · valor vs limite, no banco) → LEITURA DA IA (interpretação · hipótese) → RECOMENDAÇÃO
 ↓ uma primária por achado                                              (abrir marca como visto)
 ├─ Investigar ──→ Desempenho / Detalhe da campanha (conjuntos · anúncios · criativos)
 ├─ Pedir ao <agente> ──→ Marketing OS (?achado=) → entrega → ação proposta → decisão no achado ─┐
 └─ Perguntar sobre ele ──→ Perguntar à IA com o achado no contexto                             │
                                                                                                ↓
                                       Registrar decisão (texto · critério · data): nada é aplicado na Meta Ads (só leitura)
                                                                                                ↓
Em acompanhamento   decisão · critério ("CPA de 7 dias em até R$ 52 · hoje R$ 58") · verificar em 7 dias
 ↓ na data (a regra relê a janela no banco)
 ├─ dentro do limite → Resolvido
 └─ fora            → volta a Precisa de ação          |  Adiar 7 dias · Resolver · Reabrir, com Desfazer
```
Pronto quando: a decisão fica com texto, critério e data, e aparece em Início, Achados e relatório. ✓
Quebras resolvidas: U4 · U5 · U6 · U7 · U8 (rodada de 2026-09-22).

## J3 — Mídia × loja · T3 · PD-006 · PD-019 · PD-095

```
E-commerce  "Nenhuma loja conectada" (Shopify e Nuvemshop "Em breve")
 ↓ com loja e GA4 (LATER)
Produto     KPIs · funil GA4 (cada etapa vs período anterior e vs loja) · campanhas que promovem
 ↓
Perguntar à IA  "onde está o gargalo?"  → Agente Página de destino  →  Achado | Campanha → decisão
```
Hoje: espera os conectores de loja e de GA4 (PD-095). A tela diz o que vai mostrar e leva a Desempenho e a Integrações ?categoria=ecommerce; nenhum número de exemplo.

## J4 — Primeiro valor · T9 T10 · PD-019 · PD-043 · PD-087

Substituída na prática pela **J12** (o primeiro dia real, com Comece por aqui). O que continua valendo:

```
Comece por aqui (/onboarding?passos=1)   Meta Ads · IA · contexto · metas · equipe, com o estado de cada passo
                                          ↓ Meta Ads: ① Autorizar → ② Escolher conta → ③ Importar 13 meses
                                            conta com histórico → Ativa · conta nova → primeira sincronização (sem número)
 ↓
Início com dado  (metas com status · primeiros achados)
Estados: sem conexão · importando o histórico · em falha ou pedindo nova autorização · sem meta ("Definir meta") · falha de leitura ("Tentar de novo")
Depois: Integrações (Trocar conta · Reconectar · Tentar agora); fontes sem conector ficam "Em breve" (PD-095)
```
Pronto quando: a lista diz o que ficou pronto e o que ficou pendente. ✓

## J5 — Produzir · T6 · PD-018 · PD-058 · PD-085 · PD-090

```
Achado · Campanha · documento de Processos               Marketing OS › Nova conversa (catálogo de agentes)
 ↓ "Pedir ao <agente>" (?achado= · ?campanha= · ?material=)          ↓ escolhe o agente
Conversa   pedido + até 4 imagens (grátis) → [o agente pergunta o que falta] → [Gerar … · N créditos] → raciocínio → fontes → entrega
 ↓
 ├─ Ação proposta → Registrar decisão → no achado (no de orçamento, anotada no histórico) ou na conversa | Recusar → nada muda
 ├─ Perguntar sobre a entrega (1 crédito na resposta com dado) · Gerar de novo (custo do agente)
 ├─ Exportar texto · Anexar ao achado (quando veio de um) · útil / não útil
 └─ a conversa fica na barra (título gerado pela IA) → retomar depois (?conversa=) · renomear · fixar · excluir
```
O custo aparece antes e no gesto ("Gerar plano · 8 créditos"); a entrega gasta, o pedido e a pergunta do agente não, e depois da entrega só a resposta com dado custa 1 crédito (PD-085 · PD-090). Sem saldo, a nota leva a pedir recarga. Agente que precisa de GA4 ou de loja diz isso e não cobra; o Gestor de CRM entrega o modelo sem número; sem a Meta Ads, os agentes que leem campanhas trabalham com o print (PD-089). Nada é aplicado na Meta Ads: a conexão só lê.

## J6 — Prestar contas · T7 · PD-007 · PD-092

```
Campanha · Achado ──"Criar relatório"──→ assistente com nome, escopo, seções e a entidade de origem
Relatórios › Novo relatório (empresa toda)                           ↓
                                                  Visualização: Resumo · Indicadores vs meta · Precisa de ação (fila real)
                                                                · Próximas ações (decisões + critério + data)
 ↓
Gerar agora (só no aplicativo, retrato no histórico) · Enviar agora (confirma os e-mails; quem criou ou Administrador)
agenda (frequência e e-mails), Enviar teste para mim, Editar ou Duplicar
 ↓ na agenda (a cada 15 min o banco confere o que vence)
execução guardada como retrato → no aplicativo (🔔 relatório pronto) e por e-mail · WhatsApp "Em breve"
```
Pronto quando: o relatório de uma campanha fala só dela, mostra o que foi decidido e chega por e-mail na data. ✓ (U12 · U13)

## J7 — Delegar a vigilância · T8 · PD-027 · PD-066 · PD-092

```
Inteligência › Relatórios › Novo resumo da IA  (instrução · frequência · entrega: aplicativo, e-mail; WhatsApp em breve)
 ↓ na frequência (agenda no banco)  |  Gerar agora
o Copiloto lê a Meta Ads → resultado no histórico · 🔔 · e-mail → Abrir → leitura (dado · interpretação · fontes)
 ↓
Achado citado · Desempenho
```
Pronto quando: a entrega pode ser aberta e lida. ✓ (U10)
Cada execução gasta 1 crédito do espaço só quando a resposta traz dado (reservado ao abrir, devolvido nos outros casos), em nome de quem criou na agenda e de quem pediu no Gerar agora. Sem saldo, a da agenda fica "Sem créditos" no histórico, e o Gerar agora é recusado com a nota de créditos. Na agenda, o aviso no sino vai para quem criou.

## J8 — Aprender e aplicar · T11 · PD-007 · PD-035 · PD-065 · PD-072 · PD-094

```
Formações (catálogo do banco, por categoria)             Processos (galeria · categoria · busca)
 ↓ Continuar                                               ↓ Abrir
Formação (módulos · aulas · próxima aula)                documento: Baixar (DOCX · XLSX · PDF) · Aplicar com agente (?material=)
 ↓
Aula no player do provedor (YouTube · Vimeo · Panda) → retoma de onde parou → conclui no fim ou "Marcar como concluída"
 ↓ todas as aulas (sem nome no perfil: "Seu nome no certificado")
Certificado → Copiar link → /certificados/:codigo (público, sem e-mail) · Imprimir ou salvar em PDF
```
Pronto quando: a aula existe, o progresso fica no banco e a formação termina em certificado válido. ✓ (U16 · PD-035)
O catálogo começa vazio: a equipe da The Growth publica em Formações › Editar catálogo (`/learn/editar`).

## J9 — Gerir vários clientes · T12 · PD-040 · PD-041 · PD-042

```
Início da Empresa A
 ↓ [Empresa A ▾]   Empresa A   3 precisam de ação · 1 meta fora
                   Empresa B   2 precisam de ação · 2 metas fora      ← por onde começar
 ↓ Empresa B (recarrega no mesmo módulo · detalhe volta à lista)
Início da Empresa B (leads e CPL, se capta) → Precisa de ação → Achado → Agente
 ↓
Relatório da Empresa B (agendado para o cliente) · dashboard com link para o cliente → volta ao [▾] → Empresa A, intacta
```
Pronto quando: trocar a empresa troca todos os números, e o que não existe na outra (receita, ROAS) sai da tela em vez de virar zero. ✓ (U17)
Cada empresa tem a própria conta da Meta Ads; o login da Meta é da pessoa, que escolhe a conta da empresa aberta.

## J10 — Acompanhar o consumo de créditos · PRD § 37 (12) · PD-057 · PD-084

```
nota de saldo nas telas que gastam · Plano · 🔔 Saldo baixo ──→ Configurações › Créditos de IA
 ↓
Saldo e franquia do espaço · Consumo (funcionalidade · pessoa · empresa) · Histórico · Quanto custa
 ↓ saldo baixo ou esgotado
Pedir recarga ao time (pacotes da PD-059) → crédito lançado pelo time → a pergunta, o agente, o dashboard e o resumo voltam a rodar
```
Pronto quando: quem gerencia o espaço sabe quanto sobra, quem gastou e quanto custa antes de executar.

## J11 — Entrar, criar a empresa e trazer a equipe · PRD § 8 · § 10 · PD-078 · PD-079 · PD-087

```
Criar conta (nome · e-mail · senha · termos) → "Confirme seu e-mail" → link do e-mail → /onboarding: criar a empresa
 ↓ cria o espaço de trabalho e a empresa, com a pessoa como Administrador (quem criou gerencia o espaço · PD-078)
Comece por aqui (J12) · o seletor lista só as empresas da pessoa
 ↓ Configurações › Usuários e perfis › Convidar pessoa (e-mail + perfil, dentro do limite do plano)
e-mail do convite → /convite/:token → Criar conta (e-mail do convite) ou Entrar → Aceitar convite → a empresa, com o perfil
Depois: Entrar (e-mail e senha) volta à tela onde a sessão acabou · Esqueci a senha → link → Nova senha → Início
```
Pronto quando: quem criou a conta tem a própria empresa, sem número inventado, e a equipe entra pelo convite com o perfil certo. Quem só olha recebe o link de um dashboard ou o relatório por e-mail (PD-096), sem conta.

## J12 — Primeiro dia real · T1 T6 T7 T9 T10 · PD-087 a PD-096

Quem faz: a pessoa que cria o espaço (gerencia o espaço e é Administrador da empresa · PD-078). Nenhum passo bloqueia o seguinte; Comece por aqui mostra o estado de cada um.

```
 1 Criar conta       /criar-conta: nome · e-mail · senha · termos → "Confirme seu e-mail" → link → entra
        ↓
 2 Empresa           /onboarding: nome · segmento · resultado da mídia (vendas ou leads · PD-048) → cria o espaço e a empresa
        ↓
 3 Comece por aqui   /onboarding?passos=1                                         0 de 5 feitos ░░░░░
        │            ○ Conectar a Meta Ads   ○ Ligar a IA   ○ Contar sobre a empresa   ○ Definir as metas do mês   ○ Convidar alguém
        ↓
 4 Meta Ads          Integrações ?categoria=midia → login da Meta (ads_read) → escolher a conta → importar 13 meses
        │            "Importando o histórico · já até 12 mar ▓▓▓▓░░" → depois, de hora em hora (PD-081 · PD-082)
        ↓
 5 OpenRouter        Integrações ?categoria=ia → [Conectar com o OpenRouter] → login (PKCE) → volta: IA ligada
        │            ou colar a chave · Modelo [GPT-6.1 Sol ▾] · "O custo em créditos é o mesmo em qualquer modelo" (PD-088)
        ↓
 6 Contexto          Configurações ?secao=context: público · ofertas · canais · objetivos → [Salvar alterações]
        │            os agentes do Marketing OS leem antes de cada entrega
        ↓
 7 Metas             Metas: "CTR 1,2% em outubro, sugestão 1,3% pelo seu histórico" [Usar] · [Nova meta] → as regras rodam
        ↓
 8 Início            frase do ritmo · resultado em destaque · 4 cartões → Desempenho · Insights · Precisa de ação
        ↓
 9 Perguntar à IA    [Perguntar à IA] → cola o print do Gerenciador de Anúncios → "o que este print diz?"
        │            → "No print: investimento R$ 1.234 … Na Meta Ads: CPA R$ …" (diz o que veio do print e compara · PD-089) · 1 crédito
        ↓
10 Marketing OS      Nova conversa → Analista de mídia paga → "analise as campanhas do mês" (+ print)
        │            → o agente pergunta o que falta (grátis) → [Gerar análise · N créditos] → entrega com fontes
        │            → a conversa fica na barra com o título gerado pela IA (PD-090) · ação proposta → decisão no achado
        ↓
11 Dashboard         Dashboards › [Criar dashboard] → "conversões e CPA por campanha, com a evolução por dia"
        │            → prévia com o dado real (5 créditos) → nome → [Salvar dashboard] → [Compartilhar]
        │            → link com período móvel ("Últimos 30 dias"), revogável → o cliente abre sem login (PD-091 · PD-096)
        ↓
12 Relatório         Relatórios › Novo relatório → seções · frequência (ex.: toda segunda) · e-mails → Criar relatório
                     → Enviar teste para mim → na data, a agenda gera o retrato e entrega no aplicativo e por e-mail (PD-092)
```

Padrões de mercado seguidos: passo 4, Supermetrics e Windsor (conectar = autorizar e escolher a conta; o que não existe aparece "Em breve"); passos 9 e 10, ChatGPT e Claude.ai (imagem colada na conversa, histórico em barra lateral); passo 11, HubSpot e Databox (dashboard por prompt) e Looker Studio e Databox (link público vivo); passo 12, Reportei e DashThis (relatório agendado por e-mail, com envio de teste); papéis e convite, Notion e Linear.

Estados que a jornada precisa aguentar:
- **Meta Ads importando:** Início, Dashboards e Marketing OS dizem "importando o histórico"; a IA responde sobre o print e diz que a conta ainda não tem dado (passo 9 funciona antes do 4 terminar).
- **IA sem chave:** as telas de IA levam ao passo 5; quem não gerencia o espaço vê a quem pedir.
- **Sem saldo:** a nota mostra o custo e leva a pedir recarga (J10); nada roda pela metade.
- **Membro:** passos 4 e 6 dizem a quem pedir (o Administrador), sem botão; o passo 5 é só de quem gerencia o espaço, e os outros veem o nome dele; 7 a 12 funcionam.
- **Falha de leitura:** cada tela diz o que não carregou, com "Tentar de novo".

Pronto quando: no fim do primeiro dia a empresa tem a Meta Ads importada, a IA ligada, contexto e metas, uma conversa com um agente na barra, um dashboard salvo com link e um relatório agendado, e nenhum número na tela foi inventado.

## Regras transversais

- Toda análise / achado / resposta carrega fonte · conta · período · métrica.
- Perguntar à IA é ação global; abre com o contexto e **a entidade** da tela (PD-002 · PD-012) e responde sobre ela, também sobre um print (PD-089).
- Nada executa em plataforma externa: a Meta Ads só tem leitura; prévia → decisão registrada → acompanhamento (PD-031 · PD-034 · PD-090).
- Detecção é regra, no banco; interpretação e recomendação são IA rotulada (PD-008 · PD-016).
- A mesma fila de triagem alimenta Início, Achados, Perguntar à IA, Relatórios e o 🔔; ordem = severidade × recência.
- Tudo o que a pessoa faz fica no banco; o navegador guarda só preferência de interface (PD-087).
- Tudo é da empresa aberta; conversas do Perguntar à IA, Formações, documentos baixados, notificações e preferências são da pessoa (PD-042). Nenhuma tela mistura números de duas empresas.
- Cada empresa fala o próprio resultado: conversões e CPA para quem vende, leads e CPL para quem capta (PD-048).
- O menu é o da revisão de 24/09 (PD-065). Tela fora do menu (Desempenho · E-commerce · Dashboard · Achados) mostra no topo o caminho de volta ao dono (Dashboards · Início).
- Fonte conectada agora com conta nova fica em primeira sincronização: nenhuma tela mostra número dela até o histórico chegar (PD-043). Fonte sem conector aparece "Em breve" e a tela diz o que falta (PD-095).
- Nenhuma tela mostra dado de exemplo, salvo Análise competitiva e Monitor de GEO, em Beta, com a faixa "Beta · dados de exemplo" (PD-087).
