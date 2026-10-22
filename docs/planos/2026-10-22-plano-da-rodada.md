# Plano da rodada de 22/10: controle sobre o que a IA monta

Pedido do Arthur em 22/10. Status: **plano para revisão, nada implementado.** Depois das respostas às perguntas do fim,
vira PDs, contratos e a ordem de execução.

A ideia que amarra quase tudo: hoje a IA monta (dashboard, relatório, meta) e a pessoa só pode pedir de novo. Falta
**controle**: editar o que já existe apontando para a peça, saber de onde vêm as métricas e configurar os parâmetros
num lugar só.

---

## 0. Pendências

### O que só você pode fazer

| # | O quê | Por quê |
|---|---|---|
| P1 | **Verificar a conta da DataForSEO** (e-mail e telefone) em app.dataforseo.com | Toda chamada à DataForSEO volta com o código 40104, "verifique a conta antes de usar a API". Nenhuma chamada passou até hoje. Por isso não funcionam o Monitor de GEO/AEO, Mercado › Tendências e a parte do Google em Concorrentes. Os anúncios dos concorrentes funcionam porque vêm da SearchAPI. |
| P2 | Texto dos termos de uso e da política de privacidade (L-013) | Texto jurídico. Eu escrevo o rascunho e você aprova. |
| P3 | Plano e preço para "Solicitar adicional" (L-014) | Envolve dinheiro. |
| P4 | Logs de produção: a Vercel Hobby guarda só 1 hora | Não dá para ver erro de ontem. O do link público eu achei pelo banco, não pelo log. As opções são o plano Pro (1 dia) ou um coletor de logs. Envolve custo. |

### O que eu deixei pela metade

| # | O quê | Estado |
|---|---|---|
| E1 | **Trabalho de 19/10 nunca publicado** (branch `claude/proxima-rodada`) | Período na URL (L-009), projeção só com dias fechados (L-008), decisão verificada na data (L-010), Sua conta (trocar senha e e-mail, sair de todos os aparelhos, excluir · L-012) e arquivar ou sair de empresa (L-016). O branch está 176 commits atrás de produção. Além disso, a `lacunas.md` marca L-005, L-006, L-007 e L-009 como resolvidas, mas o código não está em produção. Vou trazer para o código atual e corrigir o registro. |
| E2 | Lacunas abertas | L-003 (conta de venda sem valor de compra), L-004 (8 s para carregar), L-015 (roteiro de operação), L-017 a L-020 (jornadas nunca testadas), L-021 e L-022 (campanha que otimiza outra coisa; a seção 6 resolve). |

---

## 1. Correções (antes de tudo, rápidas)

### C1 · Chat do link público dá erro · causa encontrada
- **O que acontece:** a pessoa pergunta, a IA (Claude Haiku 5.5 do espaço) gasta os 1.200 tokens de saída permitidos
  pensando, a resposta volta vazia e a API devolve `ia_sem_resposta`. Na tela aparece "Não deu para responder agora".
- **Prova:** as duas perguntas feitas no link de 22/10 gastaram exatamente 1.200 tokens de saída (`interno.uso_da_ia`).
- **Bug junto:** a pergunta que falhou foi descontada do limite do link (2 de 20 gastas, nenhuma respondida).
- **Por que o teste não pegou:** o OpenRouter de mentira do e2e responde sem pensar.
- **Correção:**
  - teto de 4.000 tokens, como nas outras conversas;
  - a pergunta que falhar volta para o saldo do link;
  - o OpenRouter de mentira passa a simular o modelo que pensa;
  - revisar os outros tetos baixos (leitura do relatório: 2.000; metas: 3.000).

### C2 · Seta escura no botão Enviar
- **Causa:** uma regra global sem camada em `globals.css` (`[data-slot="button"][class*="bg-primary "]…:hover`) pinta o
  fundo de azul escuro no hover. Ela vence as classes do Tailwind. Com a caixa vazia, o texto fica `muted` e a seta fica
  escura sobre azul.
- **Correção:**
  - pôr a regra numa camada e fora do estado vazio;
  - varrer os hovers da interface: ícone dentro de botão, `aria-pressed`, `aria-expanded` e o menu do cabeçalho;
  - conferir no navegador.

### C3 · DataForSEO: o erro certo na tela
- Hoje, conta não verificada, senha errada ou banco sem a função aparecem como "Fonte sem saldo" ou "A fonte não
  respondeu". O Monitor de GEO só diz "sem respostas".
- **Correção:**
  - o código 40104 vira `fornecedor_nao_verificado`;
  - cada falha diz o motivo real;
  - a equipe da The Growth recebe um aviso no sino;
  - o cliente lê "A coleta não rodou. A equipe da The Growth já foi avisada.";
  - corrigir o Monitor que fica em branco quando a coleta não deu erro mas veio vazia.

---

## 2. Perguntar à IA vira o botão flutuante (transversal)

**História:** como gestor, quero chamar a IA de qualquer tela sem perder o que estou vendo, para perguntar no lugar onde a
dúvida surgiu.

```
Qualquer tela                                    Clicou na bolinha
┌──────────────────────────────────────┐        ┌──────────────────────────────────────┐
│ Empresa ▾              período ▾  🔔 │        │ Empresa ▾              período ▾  🔔 │
├──────────────────────────────────────┤        ├──────────────────────────────────────┤
│                                      │        │                 ┌──────────────────┐ │
│   (a tela)                           │        │   (a tela,      │ Perguntar à IA ⤢✕│ │
│                                      │        │    continua     │ Dashboard Mkt ·  │ │
│                                      │        │    clicável)    │ Este mês      ✕  │ │
│                                      │        │                 │ ...conversa...   │ │
│                                 (≡)  │        │                 │ [Pergunte…   📎↑]│ │
└──────────────────────────────────────┘        └─────────────────┴──────────────────┴─┘
  (≡) = bolinha com as três barras da marca, 56 px, canto inferior direito
```

- **Sai** o botão "Perguntar à IA" do cabeçalho. Ficam o sino e o atalho `/`.
- **Bolinha:** canto inferior direito, com as barras da marca. Trabalhando, as barras se mexem (PD-163). Fica escondida no
  Início, onde a conversa já está na tela (PD-135).
- **Painel flutuante:** uns 400 × 640 px, por cima da tela, sem empurrar o conteúdo. Leva os chips de contexto da tela de
  trás. ⤢ expande para a conversa grande, como o expandido de hoje.
- **No celular:** a bolinha abre a conversa em tela cheia.
- **Na edição** de dashboard e relatório (seções 4 e 5), a mesma conversa **encaixa à direita como bandeja**, porque a
  peça e a conversa precisam ficar lado a lado.
- **Somem as caixas soltas no pé das telas** ("Pergunte sobre este dashboard"). A bolinha já abre com o contexto daquela
  tela.
- **No link público**, a mesma bolinha, com a IA limitada ao dashboard (PD-146).
- **Impacto:** PD-012 e contrato 05 (um estado novo, "flutuante"), `app-header.tsx`, `ask-context.tsx`,
  `ask-panel-empresa-real.tsx`, e2e que clica no botão do cabeçalho.

## 3. Uma caixa de conversa só, igual em todo lugar (transversal)

**História:** quero poder mandar um print em qualquer conversa, e arrastar o arquivo para a janela sem procurar o clipe.

- **Anexo (imagem) ligado em todas as conversas com IA:**
  - Agentes (primeira tela);
  - Dashboards (lista);
  - Relatórios;
  - Metas;
  - Contexto da empresa;
  - bolinha.

  Hoje só o Início, a conversa do agente, o Criar dashboard e o painel têm. Preciso conferir se a rota que escolhe o
  agente (`/agentes/encaminhar`) repassa a imagem.
- **Arrastar para a janela:** a tela inteira escurece de leve e mostra "Solte o arquivo para anexar na conversa". Com a
  bolinha aberta, o arquivo vai para ela. Hoje o arquivo solto entra sem nenhum aviso, e não existe esse overlay.
- **Minha decisão:** só imagem por enquanto (PNG, JPG, WebP e GIF; até 4 de 15 MB, como hoje). PDF e planilha ficam para
  depois, porque o servidor ainda não lê esses arquivos. Arquivo recusado mostra "Por enquanto, só imagens".

## 4. Dashboards: editar de verdade

**Histórias:**
- Como gestor, quero apontar para um número do dashboard e pedir a mudança só nele.
- Como gestor de agência, quero pegar um pronto, duplicar e adaptar para um cliente.

### O que muda
- **"Pedir mudança" vira "Editar".** Abre o modo de edição na própria tela, sem ir para outra página.
- **Predefinido:** "Editar" cria uma cópia em Seus dashboards ("Marketing (cópia)") e edita a cópia. O pronto fica
  intacto.
- **⋯ Duplicar** em qualquer dashboard.
- **Criar dashboard** usa o mesmo editor: a página começa vazia no meio e a conversa fica na bandeja.
- **Taxonomia** sai da lista de Dashboards e vai para Dados da empresa (seção 6). O filtro "Tipo de campanha" ganha o link
  "Ajustar a taxonomia".

```
Dashboards › Marketing (cópia) · Editando                      [Desfazer] [Cancelar] [Salvar]
┌───────────────────────────────────────────────────────┬─────────────────────────────────┐
│ ┌ Resumo do período ───────────────── [↑][↓][▭][🗑] ┐ │ Editar com a IA              ✕ │
│ │ Investimento   Conversas   ▌Custo/conversa▐       │ │ ┌─────────────────────────────┐ │
│ │ R$ 12,4 mil    1.290       R$ 9,61  ← clicado     │ │ │ Resumo › Custo por conversa ✕│ │
│ └───────────────────────────────────────────────────┘ │ └─────────────────────────────┘ │
│ ┌ Investimento por dia ┐ ┌ Conversas por dia ┐        │ Você: troca por custo por      │
│ │ ╭──╮                 │ │   ╭─╮              │        │ lead e compara com o ano       │
│ └──────────────────────┘ └────────────────────┘        │ passado                        │
│ ┌ Campanhas ────────────────────────────────────────┐ │ IA: troquei e mudei a          │
│ └───────────────────────────────────────────────────┘ │ comparação dessa peça. [Ver]   │
│                 [+ Adicionar peça]                     │ [O que muda?            📎 ↑]  │
└───────────────────────────────────────────────────────┴─────────────────────────────────┘
```

- **Clicar numa peça, ou num número dentro dela,** põe um chip de contexto na conversa. Shift soma mais peças. O pedido
  vale só para o que está no chip.
- **Ajustes diretos, sem IA:**
  - subir e descer a peça;
  - largura (⅓, ½ ou inteira);
  - remover;
  - renomear o título.

  Tudo que é rápido de fazer à mão não precisa esperar a IA. Isso troca a regra "sem construtor livre" da PD-070 por
  "a IA monta, a mão ajusta"; arrastar e soltar livre continua fora.
- **Rascunho:** nada grava até "Salvar". "Desfazer" volta o último passo. "Cancelar" descarta.
- **Servidor:**
  - a peça passa a ter id fixo (hoje é renumerada a cada montagem e nem vai para a IA);
  - ferramenta nova `alterar_pecas`, que muda só as peças pedidas em vez de remontar tudo;
  - versões guardadas (as 10 últimas) para "Restaurar versão" no ⋯.

  Hoje salvar a mudança sobrescreve sem histórico.
- **Fora do editor:** a leitura continua como está. A caixa do pé sai, porque a bolinha abre com o dashboard como
  contexto. Se a resposta sugerir mudança, aparece "Editar o dashboard com isso".
- **Impacto:**
  - PD-070, PD-091 e PD-145;
  - contratos 16, 16.1 e 16.2 (16.2 vira o editor);
  - migration para o id fixo e as versões (os dashboards salvos ganham id na hora);
  - `server/ia/dashboards.ts` e `components/pecas.tsx`.

## 5. Relatórios: montar conversando e publicar

**Histórias:**
- Como gestor, quero conversar com a IA, ver o relatório se formando e publicar quando estiver bom.
- Como dono da agência, quero que ele chegue toda segunda ao cliente com a leitura da semana reescrita.

**Hoje:** "Novo relatório" é um formulário de 3 passos com 8 seções fixas. O corpo é um molde por seção, e a IA só
escreve a leitura do topo. "Criar conversando" só preenche o formulário. O "Resumo da IA" é outro tipo, só texto.

### O relatório vira um documento com blocos
- **Blocos possíveis:**
  - título;
  - texto;
  - peças de dado da biblioteca de widgets (números, série, tabela, funil);
  - destaque;
  - recomendações.
- **Mesmo editor do dashboard:** o documento no meio, numa coluna de leitura, e a conversa na bandeja. Também dá para
  clicar no bloco e pedir a mudança.
- **Bloco de texto:** cada um é **fixo** (o que você escreveu) ou **escrito pela IA a cada envio** (com a instrução
  visível, por exemplo "explique o que puxou o resultado da semana"). Assim o relatório agendado não repete o texto da
  semana passada.
- **Publicar:**
  - agenda e e-mail (já existem);
  - link público vivo, como o do dashboard;
  - PDF.
- **"Enviar como relatório"**, no dashboard, cria o relatório com as peças dele e um bloco de leitura. Hoje só pré-preenche
  o nome e esquece o dashboard.
- **O "Resumo da IA" deixa de ser outra coisa:** vira um modelo de relatório que é um bloco só de texto da IA. É um
  conceito a menos para entender.
- **Os relatórios que já existem** viram blocos (cada seção vira um bloco) e continuam rodando na agenda.
- **Impacto:**
  - PD-092, PD-147, PD-148 e PD-149;
  - contrato 08;
  - `server/relatorios/corpo.ts` passa de molde para blocos;
  - migration do corpo, com compatibilidade.

## 6. Nova camada: Dados da empresa (configuração e parâmetros)

**Histórias:**
- Como gestor, quero dizer o que conta como resultado, que métricas existem e como cada campanha se classifica. Tudo uma
  vez, num lugar só, e valendo em todas as telas.
- Como agência, quero aplicar o padrão de nomes que já uso nas campanhas.

```
Administração › Dados da empresa                                   Fortbolsas ▾
[Resultado e conversões] [Métricas] [Taxonomia das campanhas] [Padrão de nomes]
┌──────────────────────────────────────────────────────────────────────────────┐
│ Métricas                                                  [+ Nova métrica]    │
│ Nome                   Como calcula                  Melhor   Usada em        │
│ Conversas              conversa iniciada (Meta)      maior    Início · 2 metas│
│ Custo por conversa     investimento ÷ conversas      menor    Início · 1 meta │
│ Leads de implante  ✦   leads · campanhas tipo        maior    1 dashboard     │
│                        "Captação" com "implante"                              │
│ ✦ personalizada                                                               │
└──────────────────────────────────────────────────────────────────────────────┘
```

| Aba | O que tem | Hoje |
|---|---|---|
| **Resultado e conversões** | Qual evento da Meta conta como resultado: automático pela otimização, ou compra, lead, conversa, cadastro ou evento personalizado. **Resultado por tipo de campanha** (vendas conta compra, captação conta lead). Valor da compra. | Um campo "Resultado da mídia" perdido em Contexto da empresa. O resultado por tipo resolve a L-022. |
| **Métricas** | O catálogo da empresa: as padrão, com nome editável, e as **personalizadas** por fórmula simples (a ÷ b, a − b) com filtro pela taxonomia. Mostra onde cada uma é usada, e quem está em uso não se exclui, só se arquiva. | Não existe. São 12 métricas fixas no código e 6 aceitas em meta. |
| **Taxonomia das campanhas** | A tabela inteira, não mais um modal: nome normalizado, tipo, produto ou linha e etapa do funil. Sugerir com a IA. Valendo em Desempenho, Metas, Relatórios, Insights e Agentes. | Um modal em Dashboards que só os dashboards leem. |
| **Padrão de nomes** | O padrão que a agência já usa (`[OBJETIVO]_[PRODUTO]_[PÚBLICO]`) lê o nome e classifica sozinha a campanha nova da sincronização. Dá para copiar o padrão de outra empresa do espaço. | Não existe. |

- **Lugar:** Administração › Dados da empresa, uma página com abas, por empresa (pergunta Q5). Só Administrador edita; Membro vê.
- **Outras telas apontam para cá:**
  - Metas: "Gerenciar métricas";
  - Dashboards: "Ajustar a taxonomia";
  - Início: "12 campanhas sem tipo. Classificar";
  - o aviso de mudar o resultado.
- **Casos difíceis (estresse):**
  - **Trocar o evento de resultado muda o histórico** (todos os meses, todas as telas). Aviso antes de salvar, e os
    Insights novos rodam na próxima sincronização (como a PD-097).
  - **Campanha nova que não casa com o padrão** fica "Sem tipo" e entra na contagem do aviso, nunca num tipo inventado.
  - **Métrica personalizada usada em meta, dashboard ou relatório** não some: arquivar mantém o histórico.
  - **Fórmula que divide por zero** mostra "—" e "sem dado no período", nunca 0.
  - **Agência com 7 empresas:** cada empresa tem a sua configuração, e dá para copiar a de outra.
  - **Métrica que depende de CRM** (lead qualificado, venda fechada) aparece como "Precisa do CRM" (PD-095), sem fórmula
    falsa.

## 7. Metas: ter controle

**História:** como gestor, quero escolher qualquer métrica que importa para o negócio, definir a meta de um recorte e
entender por que cada gráfico está ali.

- **Nova meta:**
  - Mês (atual ou próximo);
  - Métrica, do catálogo da seção 6, agrupada em Resultado, Custo e Mídia, com o link "Gerenciar métricas";
  - **Recorte:** conta toda ou um tipo de campanha da taxonomia (pergunta Q6);
  - Alvo.
- **Os gráficos saem das metas, não o contrário:**
  - uma meta é a **Principal** (estrela) e só ela puxa a cascata;
  - cada meta tem o próprio cartão com o ritmo por dia;
  - sem meta, não aparece gráfico solto.

  Hoje a cascata escolhe "leads" sozinha e a pessoa não sabe por quê.
- **⋯ em cada cartão:** Editar, Tornar principal, Ver no Desempenho e Excluir.
- **Banco:** a tabela `metas` tem as 6 métricas travadas por um CHECK. Ela passa a aceitar as do catálogo e o recorte, e
  a detecção de achados (`interno.detectar`) passa a ler o recorte.
- **Impacto:** PD-205, PD-206 e PD-054 (o "indicador personalizado" recusado volta, limitado à fórmula simples); contrato
  07; migration de metas e detecção.

## 8. Mercado

- **Antes de tudo, a P1** (verificar a DataForSEO). Sem ela não dá para testar Tendências nem o Monitor.
- **Concorrentes:** auditar com a skill `auditar-tela` (1440 e 390 px):
  - hierarquia;
  - textos de erro, com o motivo real (C3);
  - o "Ver os sugeridos", que leva a uma etapa vazia quando a busca do Google não está ligada;
  - cópia dos estados vazios.
- **Tendências:**
  - depois da P1, testar de ponta a ponta;
  - "Configuração pendente" que diz o que falta de verdade;
  - tela em branco sem empresa aberta.
- **Monitor de GEO/AEO** (o "monitor de UI"):
  - **O que você precisa para funcionar:** a P1, as perguntas ligadas em Perguntas e marcas (a Grand Design já tem 10) e
    "Rodar agora". A coleta leva até 1 hora.
  - **O que eu corrijo:** o motivo da falha na tela (C3) e a tela em branco.

## 9. Administração › Empresas

**Hoje:** uma lista com o botão "Trocar para {nome da empresa}". O botão cresce com o nome, e com 7 empresas vira uma fila
de botões de tamanhos diferentes.

```
Empresas · 7 de 10 do plano                         [Buscar empresa…] [+ Adicionar]
Empresa            Resultado    Meta Ads             Seu perfil
● Grand Design     Conversas    sincronizada 14:05   Administrador   Aberta agora
  Fortbolsas       Vendas       sincronizada 14:02   Administrador   [Abrir]  ⋯
  Burger Dellas    Conversas    sem conta            Membro          [Abrir]  ⋯
```

- Uma linha por empresa, com o nome cortado com reticências e o nome inteiro na dica.
- O botão "Abrir" tem largura fixa.
- O ⋯ tem Renomear, Dados da empresa e Arquivar (o arquivar vem da E1).
- A busca aparece acima de 5 empresas. O seletor `Empresa ▾` do cabeçalho também ganha a busca.

---

## Ordem de execução proposta

```
F0 hoje        C1 link público · C2 hover · C3 erros da DataForSEO · E1 trabalho de 19/10 · 9 Empresas
F1             2 botão flutuante · 3 caixa única com anexo e arrastar
F2             4 editor de dashboard (base do editor de relatório)
F3             6 Dados da empresa → 7 Metas
F4             5 Relatórios como documento
F5             8 Mercado (depois da sua P1) · auditoria com as skills de qualidade
```

- **Cada fase** sai com PD e contrato atualizados, typecheck, lint, build, `db:test` (quando mexe no banco) e `e2e`, e com
  conferência no navegador.
- **Paralelo:** F0 e o Mercado podem rodar ao mesmo tempo, em sessões separadas, porque não tocam os mesmos arquivos.

## O que pode quebrar (auditoria de impacto)

| Mudança | Risco | Cuidado |
|---|---|---|
| Regra global do botão (C2) | Todo botão primário muda de hover | Conferir os primários, os destrutivos e os desabilitados no navegador |
| Botão do cabeçalho sai (2) | e2e e atalhos que clicam nele; PD-135 no Início | Atualizar o e2e; manter o `/` |
| Id fixo de peça (4) | Dashboards e links salvos com `p1..pN` | Migration que fixa os ids que já existem; o link guarda as leituras |
| Taxonomia em todas as telas (6) | Nome normalizado diferente do nome da Meta no Desempenho | Mostrar os dois (normalizado e, embaixo, o original) |
| Trocar o evento de resultado (6) | Números de meses passados mudam | Aviso, evento registrado e Insights refeitos |
| Metas fora do CHECK (7) | Achados e e-mails de meta | Testes de banco novos para o recorte e a métrica personalizada |
| Corpo do relatório em blocos (5) | Relatórios agendados que já existem | Converter antes da troca; testar a agenda (L-018) |
| Pergunta que volta ao saldo (C1) | Abuso: perguntar e abortar | Devolver só quando a IA falha, nunca quando quem pergunta cancela |

---

## Perguntas (as que mudam o que vai ser feito)

**Q1. Como a conversa abre pela bolinha?**
- **A** (recomendo): painel flutuante no canto. Na edição de dashboard ou relatório, ele encaixa à direita como bandeja.
- **B**: sempre uma bandeja lateral de altura total, que empurra a tela.
- **C**: sempre flutuante, até na edição.

**Q2. Editar dashboard: quanto é à mão?**
- **A** (recomendo): a IA muda o conteúdo; subir, descer, largura, remover e renomear são à mão, sem IA.
- **B**: tudo pela IA, como hoje.
- **C**: construtor livre, de arrastar e soltar.

**Q3. Relatório publicado vai como?**
- **A** (recomendo): e-mail agendado, link público vivo e PDF.
- **B**: e-mail e PDF.
- **C**: só e-mail, como hoje.

**Q4. O texto do relatório agendado:**
- **A** (recomendo): cada bloco escolhe se é fixo ou se a IA reescreve a cada envio.
- **B**: a IA reescreve tudo a cada envio.
- **C**: o texto é fixo e só os números mudam.

**Q5. Onde mora a camada de dados?**
- **A** (recomendo): página nova, Administração › Dados da empresa, com abas. Mexe no menu.
- **B**: aba nova em Configurações.
- **C**: dentro de Integrações.

**Q6. Métrica personalizada e meta vão até onde nesta rodada?**
- **A** (recomendo): fórmula simples com filtro pela taxonomia, resultado por tipo de campanha e meta da conta ou de um
  tipo de campanha.
- **B**: só renomear, escolher o evento e meta da conta.
- **C**: A, mais métricas digitadas à mão ou vindas de planilha e meta por campanha individual.

As minhas decisões, para você revisar:
- só imagem como anexo por enquanto;
- predefinido editado vira cópia;
- 10 versões guardadas por dashboard;
- Resumo da IA vira um modelo de relatório;
- a bolinha some no Início.
