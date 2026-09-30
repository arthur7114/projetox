# Jornadas essenciais

Formato: Necessidade → Entrada → Análise → Decisão → Ação → Verificação. Produto modular: nenhuma jornada é obrigatória; entrada direta em Formações · Processos · Dashboards · Marketing OS · Relatórios · Serviços.
Cada jornada serve a um ou mais jobs (`jobs-to-be-done.md`). `⚠ Unn` = ponto de quebra registrado em `usability-review.md`.
Status: alinhado à navegação PD-001..070 (menu da revisão · PD-065; conectar em 3 passos · PD-043) · reescrito na análise de usabilidade de 2026-09-22 (antes: Academy/Library, sem Rotinas, Integrações nem acompanhamento).

## J1 — Rotina da manhã · T1 · PD-001 · PD-029

```
Início  (visão E-commerce | Marketing | Vendas | Demanda)
 │  frase executiva · hero da visão · 4 metas com status · "dados até 19 Set"
 ├─ Precisa de ação (top 3)  ──→ J2
 ├─ Em acompanhamento         ──→ Achado (critério + data)
 ├─ Oportunidades             ──→ entidade (campanha · produto)
 └─ O que mudou (IA)          ──→ Perguntar à IA "o que mudou esta semana?"
```
Pronto quando: em < 30 s sabe se está no ritmo e para onde ir. ✓
Resolvido: U14 — o orçamento "acima do ritmo" tem achado B1 no topo de Precisa de ação e a frase executiva cita o mais grave (PD-038).
🔔 no header (PD-037): o que chegou desde a última visita — leitura da rotina da manhã, achado novo, relatório pronto.

## J2 — Detectar → entender → decidir → verificar · T2 T3 T4 T5 · PD-004 · PD-008 · PD-016 · PD-031 · PD-034

```
Início › Precisa de ação  |  Achados  |  rail da campanha/produto  |  leitura de rotina  |  🔔 achado novo
 ↓
Achado      DETECÇÃO (regra · valor vs limite) → EVIDÊNCIA (dado · interpretação · hipótese) → RECOMENDAÇÃO
 ↓ uma primária por achado
 ├─ regra de custo ──→ Prévia (valor digitado → investimento exato + fechamento do mês + efeito estimado) ──┐
 ├─ hipótese de página/criativo ──→ Agente (com o achado de origem) → "Anexar ao achado" ─┤
 └─ Investigar ──→ Explorer / Produto (funil vs período anterior)                        │
                                                                                          ↓
                                       Status ▾ › Registrar decisão… (qualquer achado com recomendação)
                                                                                          ↓
Em acompanhamento   decisão · critério ("CPA de 7 dias em até R$ 52 · hoje R$ 58") · verificar em 26 set
 ↓ na data (regra relê a janela)
 ├─ dentro do limite → Resolvido
 └─ fora            → volta a Precisa de ação          |  Resolver agora · Reabrir a qualquer momento
```
Pronto quando: a decisão fica com texto, critério e data, e aparece em Início, Achados, rail e relatório. ✓
Quebras resolvidas nesta rodada: U4 (só ajuste de orçamento chegava a "decidido") · U5 (acompanhamento sem critério) · U6 (agente sem volta) · U7 (rail com severidade e status próprios) · U8 (funil contradizia o achado).
Aberto: a data de verificação (26 Set) não chega no protótipo — o seed para em 19 Set.

## J3 — Mídia × loja · T3 · PD-006 · PD-019

```
E-commerce  (produto com tráfego alto e conversão baixa)
 ↓
Produto     KPIs · rail · funil GA4 (cada etapa vs período anterior e vs loja) · campanhas que promovem
 ↓                                                   (sem rastreamento → "relação indisponível" + Agente Rastreamento)
Perguntar à IA  "onde está o gargalo?"  → resposta do produto em contexto (funil dele, campanhas dele)
 ↓
Agente Página de destino (etapa que perde)  →  Achado  |  Campanha que promove → ajuste
```
Pronto quando: a etapa destacada no funil é a mesma que o achado cita. ✓ (U8)

## J4 — Primeiro valor · T9 T10 · PD-019 · PD-043

```
Configuração inicial   Empresa → Contexto → Conectar (Mídia · E-commerce, pulável) → Metas
                                            ↓ por fonte: ① Autorizar → ② Escolher conta → ③ Sincronizar
                                              conta com histórico → Ativa · conta nova → primeira sincronização
 ↓
Início populado  (metas com status · primeiros achados)
Estados: sem conexão (PD-030) · em primeira sincronização (PD-043) · só Mídia / só E-commerce · sem meta ("sem meta · definir") · período sem dado (PD-033)
Depois: qualquer "Conectar X" de uma tela abre o mesmo diálogo (Integrações ?conectar=X); Trocar conta em Administração › Integrações
```
Pronto quando: o resumo diz o que ficou pronto e o que ficou pendente. ✓
~~Aberto: "Conectar" é instantâneo, sem escolher conta~~ → resolvido (U18 · PD-043).

## J5 — Produzir · T6 · PD-018 · PD-058

```
Achado · Campanha · Produto · documento de Processos     Marketing OS (entrada direta: cartão → Entrada/Processo/Saída)
 ↓ "Agente: …" (contexto fixado; do achado, também a origem)          ↓ Conversar com o agente
Conversa   pedido (grátis) → [o agente pergunta o que falta] → [Gerar … · N créditos] → fontes consultadas → entrega
 ↓
 ├─ Ação proposta (responde em qualquer mensagem) → levar → prévia do achado com a proposta do agente → registrar
 │     = histórico do achado; mover verba não muda o total e o achado segue aberto (PD-062)
 │     | recusar → nada muda, e o cartão mostra a alternativa | entrega mais nova → a proposta antiga fica substituída
 ├─ Perguntar sobre a entrega (1 crédito na resposta com dado · PD-063) · Gerar de novo (custo do agente, no botão · PD-061)
 ├─ Anexar ao achado  (resultado entra no histórico; o achado pede a decisão)
 ├─ Salvar → Marketing OS › Conversas recentes → Retomar (a mesma conversa)
 ├─ Exportar texto · Relatório · Duplicar
```
O custo aparece antes e no gesto ("Gerar plano · 8 créditos"); a entrega gasta, a pergunta do agente não, e depois da entrega só a resposta com dado custa 1 crédito, sem refazer o documento; agradecimento, pergunta sem dado e pedido de ajuste escrito não gastam (PD-061 · PD-063). Sem saldo, o agente diz isso na conversa e a nota leva a Comprar créditos (PD-057). Sem plano ou sem a fonte: o agente também diz na conversa e não executa.

## J6 — Prestar contas · T7 · PD-007

```
Campanha · Produto · Achado · Execução ──"Relatório"──→ assistente com nome, escopo, seções e a entidade de origem
Relatórios › Novo relatório (empresa toda)                           ↓
                                                  Visualização: Resumo · Indicadores vs meta · Precisa de ação (fila real)
                                                                · Próximas ações (decisões + critério + data)
 ↓
Gerar agora (histórico) · agenda · Editar · Duplicar        envio e PDF entram com o backend
```
Pronto quando: o relatório de uma campanha fala só dela e mostra o que foi decidido. ✓ (U12 · U13)

## J7 — Delegar a vigilância · T8 · PD-027

```
Inteligência › Relatórios › Novo resumo da IA  (instrução · quem escreve · frequência · entrega: aplicativo, e-mail, WhatsApp · PD-066)
 ↓ na frequência  |  Executar agora
Histórico · 🔔  → Abrir → leitura entregue (mesmo motor do Perguntar à IA: dado · interpretação · fontes)
 ↓
Achado citado · Explorer ("abrir no Explorador")
```
Pronto quando: a entrega pode ser aberta e lida. ✓ (U10)
Entrega "Notificação no aplicativo" acende o 🔔 e leva direto ao resultado (`/reports?resumo=` · PD-037 · PD-066).
Cada execução gasta o custo de quem executa; o diálogo mostra a conta do mês antes de criar (PD-057).

## J8 — Aprender e aplicar · T11 · PD-007 · PD-035 · PD-065 · PD-072

```
Formações (cards por categoria)                          Processos (galeria · categoria · busca)
 ↓ Continuar                                               ↓ Continuar / Abrir
Formação (módulos · aulas · próxima aula)                documento: Baixar (DOCX · XLSX · PDF) · Aplicar com agente
 ↓                                                         ↓ etapa: material · "Aplicar com agente" (?material=) · tela da etapa
 ↓
Aula no player → conclui no fim do vídeo ou "Marcar como concluída" → próxima aula
 ↓ todas as aulas
Certificado (visualizar · baixar · copiar link de validação)
```
Pronto quando: a aula existe, o progresso fica ao voltar (PD-036) e a formação termina em certificado. ✓ (U16 · PD-035)
No playbook: cada item marcado fica na empresa; o último item conclui o playbook, que sai de "Em andamento" (PD-050). O Perguntar à IA aponta o playbook ou a formação do assunto em "Para aprofundar" (PD-056).

## J9 — Gerir vários clientes · T12 · PD-040 · PD-041 · PD-042

```
Início da Norte
 ↓ [Norte ▾]   Norte           6 precisam de ação · 4 metas fora
               Clínica Aurora  2 precisam de ação · 2 metas fora      ← por onde começar
 ↓ Clínica Aurora (recarrega no mesmo módulo · detalhe volta à lista)
Início da clínica (Geração de demanda) → Precisa de ação: CPL +40% · CPL +38%
 ↓                                              ↓
Implante: depois do clique (formulário)      Alinhadores: antes do clique (CTR)
→ Página de destino (GA4) → Agente            → Agente Criativo
 ↓
Relatório da clínica (Leads · CPL · fila dela) → volta ao [▾] → Norte, com as decisões dela intactas
```
Pronto quando: trocar a empresa troca todos os números — e o que não existe na outra empresa (loja, ROAS) sai da tela em vez de virar zero; o que foi decidido numa não aparece na outra. ✓ (U17)

## Regras transversais

- Toda análise / achado / resposta carrega fonte · conta · período · métrica.
- Perguntar à IA é ação global; abre com o contexto e **a entidade** da tela (PD-002 · PD-012) e responde sobre ela.
- Nada executa em plataforma externa: prévia → registro → acompanhamento (PD-031 · PD-034).
- Detecção é regra; interpretação e recomendação são IA rotulada (PD-008 · PD-016).
- A mesma fila de triagem alimenta Início, Achados, rails, Perguntar à IA, Relatórios e o 🔔; ordem = severidade × recência.
- O que a pessoa faz fica guardado neste navegador; "Restaurar dados de exemplo" volta ao seed (PD-036).
- Tudo é da empresa ativa; Formações, materiais baixados e preferências são da pessoa (PD-042). O progresso de um playbook é da empresa (PD-050). Nenhuma tela mistura números de duas empresas.
- Cada empresa fala o próprio resultado: conversões e CPA na Norte, leads e CPL na Clínica Aurora (PD-048).
- O menu é o da revisão de 24/09 (PD-065). Tela fora do menu (Desempenho · E-commerce · Dashboard · Achados) mostra no topo o caminho de volta ao dono (Dashboards · Início).
- Fonte conectada agora com conta nova fica em primeira sincronização: nenhuma tela mostra número dela até o histórico chegar (PD-043).
- Com login (PD-079 · PD-080), a empresa da pessoa sem fonte mostra a lacuna de fonte no lugar das telas de dado; as empresas de exemplo seguem com o seed. Sem banco no deploy, o app é o protótipo sem login.

## J10 — Acompanhar o consumo de créditos · PRD § 37 (12) · PD-057

```
Marketing OS "205 créditos de IA" · Plano "saldo 205" · 🔔 Saldo baixo ──→ Configurações › Créditos de IA
 ↓
Saldo e franquia · Consumo (funcionalidade · pessoa · empresa) · Histórico · Quanto custa
 ↓ saldo baixo ou esgotado (nota nas telas que gastam)
Comprar créditos (100 por R$ 50 · 300 por R$ 135 · 500 por R$ 200 · PD-059) → recarga no histórico com o valor pago → a pergunta, o agente e a rotina voltam a rodar
```
Pronto quando: quem administra sabe quanto sobra, quem gastou e quanto custa antes de executar.

## J11 — Entrar, criar a empresa e trazer a equipe · PRD § 8 · § 10 · PD-078 · PD-079 · PD-080

```
Criar conta (nome · e-mail · senha · termos) → "Confirme seu e-mail" → link do e-mail → Configuração inicial: Empresa
 ↓ cria o espaço de trabalho e a empresa, com a pessoa como Administrador (quem criou gerencia o espaço · PD-078)
Início da empresa: lacuna de fonte até a primeira sincronização · Exemplos (Norte · Clínica Aurora) no seletor
 ↓ Configurações › Usuários e perfis › Convidar pessoa (e-mail + perfil, dentro do limite do plano)
e-mail do convite → /convite/:token → Criar conta (e-mail do convite) ou Entrar → Aceitar convite → a empresa, com o perfil
Depois: Entrar (e-mail e senha) volta à tela onde a sessão acabou · Esqueci a senha → link → Nova senha → Início
```
Pronto quando: quem criou a conta tem a própria empresa, sem número inventado, e a equipe entra pelo convite com o perfil certo.

