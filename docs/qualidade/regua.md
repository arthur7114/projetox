# Régua de qualidade

O que "bom" quer dizer na The Growth, em regras que dá para checar olhando a tela. Cada regra tem id (R-xx) para a
lacuna citar. A régua resume o que já está decidido: quando divergir de `docs/product/decisions.md`, `DESIGN.md` ou do
contrato da tela, eles prevalecem e esta régua é corrigida.

Ordem de importância: Verdade › Jornada › Estados › Voz › Visual › Celular › Acessibilidade › Desempenho › Taste.
Uma falha de Verdade é quase sempre P0; uma de Taste quase nunca passa de P2.

## Verdade do dado

- **R-01** Todo número diz de onde vem: fonte, conta e período, visíveis ou a um passo (Regras transversais de `journeys.md`).
- **R-02** O mesmo número é igual em todas as telas: Início × Desempenho × Achado × Perguntar à IA × Relatório × Dashboard.
- **R-03** Fonte que falta mostra a lacuna (qual fonte, o que vai mostrar, "Ver em Integrações"), nunca zero nem exemplo (PD-095).
- **R-04** Conta nova em primeira sincronização não mostra número até o histórico chegar (PD-043).
- **R-05** Dado de exemplo só nas áreas Beta, com a faixa "Beta · dados de exemplo" (PD-087).
- **R-06** O resultado tem o nome da empresa: conversões e CPA para quem vende, leads e CPL para quem capta; receita e ROAS só para quem vende (PD-048).
- **R-07** Nenhuma tela mistura números de duas empresas; trocar de empresa troca tudo (PD-042).
- **R-08** Comparação diz contra o quê ("vs 7 dias anteriores") e o período tem só dias fechados quando o dado do dia é parcial.

## Jornada

- **R-10** A ação principal da tela aparece sem rolar, em 1440 px.
- **R-11** Da detecção ao nível que explica (campanha, conjunto, anúncio) em até 3 cliques (T3 de `jobs-to-be-done.md`).
- **R-12** Nenhum beco: todo fim de fluxo tem o próximo passo (ver, decidir, voltar).
- **R-13** Tela fora do menu mostra no topo o caminho de volta ao dono (Desempenho → Dashboards · Achados → Início).
- **R-14** O endereço guarda o estado que importa (aba, visão, filtro, item aberto): recarregar ou mandar o link abre igual.
- **R-15** Voltar do navegador volta para onde a pessoa estava, sem perder o que preencheu.
- **R-16** Perguntar à IA abre com a entidade da tela e responde sobre ela (PD-002 · PD-012).

## Estados

- **R-20** Carregando: esqueleto no formato do conteúdo, sem pulo quando o dado chega.
- **R-21** Vazio: diz por que está vazio e o que fazer, com o botão para isso.
- **R-22** Erro: diz o que falhou em português de gente e oferece "Tentar de novo"; a shell não troca a tela por aviso genérico.
- **R-23** Sem permissão (perfil): explica e diz a quem pedir, em vez de esconder ou quebrar.
- **R-24** Sem saldo de créditos: mostra o custo antes e não roda (PD-057).
- **R-25** Ação que grava confirma o que aconteceu (Status Note) e o que destrói pede confirmação.

## Voz (PD-023 · PD-046 · `DESIGN.md` › Voz)

- **R-30** Tudo em português, salvo as exceções do glossário (marcas de terceiro, The Growth, siglas do mercado, Dashboards e Marketing OS).
- **R-31** Sem travessão em frase; cadeia de "·" com no máximo 2 separadores.
- **R-32** Sem metacomentário de protótipo ("no protótipo", "entra com o backend") e sem eyebrow acima de título.
- **R-33** Números em pt-BR: R$ 1.234,56 · 12,3% · 19/10.
- **R-34** IA rotulada: DADO · INTERPRETAÇÃO · HIPÓTESE · RECOMENDAÇÃO (só as camadas necessárias), uma atribuição de IA por bloco.
- **R-35** Mensagem de erro diz o que fazer, não o código.

## Visual (`DESIGN.md` · PD-076 · PD-086)

- **R-40** Só tokens de `src/styles/globals.css`; nenhum hex solto.
- **R-41** Botão 32/36 px, raio 5,2 px, primário azul; ícone em botão só com estado ou função; nunca ✨ em ação de IA.
- **R-42** Poppins só no h1 e no valor de KPI; o resto em Geist.
- **R-43** Pílula só na exceção; tracejado só para lacuna de dado.
- **R-44** Componente genérico vem do shadcn; nada de primitive paralelo (CLAUDE.md › UI).

## Celular (390 px)

- **R-50** A página não rola para o lado.
- **R-51** Diálogo cabe na tela: conteúdo longo rola por dentro e a ação fica sempre visível (L-001).
- **R-52** Alvo de toque com pelo menos 40 px.
- **R-53** Tabela vira lista ou rola dentro do próprio cartão, com a primeira coluna legível.

## Acessibilidade

- **R-60** Tudo alcançável pelo teclado, com foco visível; diálogo prende o foco e o Esc fecha.
- **R-61** Campo com rótulo; ícone sozinho com nome acessível.
- **R-62** Contraste de texto AA; cor nunca é a única forma de dizer estado (subiu, caiu, falhou).
- **R-63** Gráfico tem o número ao alcance sem passar o mouse (tabela, legenda ou rótulo).

## Desempenho

- **R-70** A tela mostra algo útil em até 2 s numa conexão normal.
- **R-71** Nada pula de lugar depois de aparecer.
- **R-72** Conversa de IA começa a responder (stream) em poucos segundos e mostra que está trabalhando.

## Taste

O que separa "funciona" de "dá vontade de usar". Cada lacuna de taste cita uma referência em `referencias/` ou uma regra
daqui, nunca só "achei feio".

- **R-80** Hierarquia: a coisa mais importante da tela é a maior e a primeira que o olho acha.
- **R-81** Densidade de ferramenta de trabalho: muita informação útil por tela, sem espaço vazio decorativo nem cartão dentro de cartão.
- **R-82** Nada decorativo sem função (ícone, cor, gradiente, ilustração).
- **R-83** A tela responde a pergunta do job em segundos (T1: "estou no ritmo?" em menos de 30 s).
- **R-84** Comparada com a melhor referência do mesmo tema em `referencias/`, a tela não fica atrás no essencial.

## Lições

O que o Arthur corrigiu ou uma rodada ensinou. A `retrospectiva` escreve aqui; quando uma lição vira regra estável, ela
sobe para a seção certa acima com um id novo.

- **2026-10-19** Diálogo com lista longa estourava a tela e escondia o botão (conectar Meta Ads, 70 contas). Virou R-51.
- **2026-10-19** O Arthur alterna entre muitas sessões: relatório de rodada em prosa curta, resultado primeiro, sem bloco com rótulos.
- **2026-10-19** Bater número entre telas não basta: Início, Desempenho e Metas concordavam (1 conversão) e as três estavam erradas para uma conta de WhatsApp (L-002). Virou o passo 3 da `auditar-tela`.
- **2026-10-19** No Chrome do Arthur, clique em item de menu às vezes não pega (pela coordenada ou pela ref): depois de clicar, confira o rótulo do botão ou a tela antes de concluir que a ação "não funciona". A janela também não encolhe para 390 px.
- **2026-10-19** Trocar o resultado da conta mudou os números na hora, mas os Insights da IA continuaram falando do resultado antigo: depois de mudar o que uma métrica conta, confira também o texto que a IA já escreveu (Insights, leitura do achado, resumos).
- **2026-10-22** Um script de documentação (inserir um bloco depois de um cabeçalho) cortou o `screen-contracts.md` do cabeçalho até o fim: 9 contratos e o inventário sumiram e o corte foi no commit da F2. Editar documento grande por script: depois de gravar, compare o número de linhas e de cabeçalhos com o de antes (`grep -c "^## SCREEN"`); só aumentar é o esperado.
