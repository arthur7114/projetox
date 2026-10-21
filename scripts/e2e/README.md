# Teste de ponta a ponta

`npm run e2e` sobe o que a Vercel e o Supabase fariam e percorre no Chromium os fluxos de quem usa a plataforma, com o
Supabase Auth de verdade, a API (`server/`) com as variáveis de produção, uma Meta e um OpenRouter de mentira e o build de
produção no `vite preview`. Fotos das telas em `$E2E_CACHE/fotos`; toda foto de página espera os gráficos terminarem de
desenhar (nenhuma superfície com `data-desenhando`).

## O que o roteiro cobre (`conta.e2e.mjs`, nesta ordem)

1. **Contas** (20 a 20.3 · PD-079): sem sessão leva a Entrar; o gráfico do painel que vira a marca, com os quadros
   (`20-entrar-arte-*`) e sem repetir ao trocar de tela de conta (PD-182); erros de campo e de credencial; criar conta
   com a regra da senha e o aceite; Confirme seu e-mail; o e-mail em português; entrar antes de confirmar. Antes do
   convite da Helena, depois do Sair, entrar de novo: as barras no botão, a View Transition do painel para a barra lateral sem recarregar
   (`20-entrar-transicao-*`) e, com movimento reduzido, o quadro final direto e a entrada sem transição (PD-183).
2. **Primeiro acesso** (11 · PD-087): o link confirma e abre a Configuração inicial; criar a empresa leva a Comece por
   aqui (`/onboarding?passos=1`: 5 passos, todos A fazer, cada um com o botão do lugar onde se resolve); Ir para o
   Início mostra o Início sem dado com os 4 passos; Metas com a lacuna da fonte; Formações; Integrações sem fonte e as
   fontes sem conector Em breve (PD-095).
3. **IA do espaço** (14 · PD-088): Perguntar à IA desligado leva a Integrações › Inteligência artificial; chave colada
   recusada; login no OpenRouter com PKCE (cancelar e permitir); a chave cifrada no banco; o modelo padrão.
4. **IA sem a Meta Ads** (PD-089): o Perguntar à IA abre com o aviso; a pergunta vai com o print das campanhas, a IA
   responde pelo print (a imagem vai ao modelo) e a resposta com dado custa 1 crédito. No Marketing OS, o Analista de
   mídia paga diz que lê o print; com o print anexado, lê e mostra o botão da entrega, sem as ferramentas de mídia.
5. **Equipe** (12 · PD-078): convidar, o e-mail do convite pelo Resend, convite repetido, Plano e Espaço.
6. **Meta Ads de verdade** (14 · PD-043 · PD-060): autorizar (cancelar e permitir), escolher a conta, importar 13 meses
   em janelas de 30 dias, token cifrado; o job escreve a leitura dos achados e os Insights com a chave do espaço.
   **Miniaturas** (PD-107 · PD-160): a primeira sincronização copia a imagem e o quadro do vídeo para o Storage e anota o
   formato do carrossel sem imagem; depois o roteiro zera as miniaturas (o estado de 20/10) e a rodada de hora, sem
   esperar a revisão do dia, busca os criativos e copia de novo.
7. **Telas com o dado** (PD-083): Início (a cabine da PD-185: saudação, frase do mês como título, achados que pedem
   ação, fonte, minilinhas na média de 7 dias com a legenda (PD-193), a faixa da meta, Insights até três por coluna; os quadros da abertura em 1440 × 900,
   o gráfico que atualiza o número pelo mouse e pelas setas; a conversa cinema da PD-186 em quadros, com a cabine recolhida e a resposta junto da caixa (PD-194), vários turnos,
   Voltar ao painel sem os números rolarem de novo, Esc, Abrir no Perguntar à IA, o celular e o movimento reduzido;
   `E2E_ATE=inicio` para o roteiro logo depois desse passo), Desempenho (campanha →
   conjunto → anúncio, detalhe da campanha, os criativos e as fotos do ciclo de referência com o prefixo
   `E2E_FOTOS_DESEMPENHO`, `dd` por padrão; `E2E_ATE=desempenho` para logo depois), Metas (criar meta), Comece por aqui com 3 de 5 feitos, metas por conversa (a IA propõe, aceitar uma), o progresso das metas e sem as regras de detecção na tela, Achados (a meta vira
   G2, adiar, a leitura da IA, registrar decisão, Em acompanhamento).
   **Microfone e miniaturas em toda parte** (PD-160 · PD-161): o Início na coluna de leitura de 720 px, o ditado (um
   reconhecimento de fala de mentira põe a fala no campo, Esc para) e a resposta com os cartões dos criativos; as
   miniaturas nos cartões, na lista, na matriz e no detalhe do Desempenho, nos melhores criativos da conta, o quadro
   neutro com o formato no carrossel do Remarketing, o vídeo que toca ao passar o mouse, o pronto Criativos, a prévia do
   Criar dashboard, as respostas do Perguntar à IA e do agente e o link público; o microfone em cada caixa de conversa
   (Início, Perguntar à IA no painel e expandido, Agentes, Dashboards, Criar dashboard, link público, Relatórios, Metas e
   Contexto da empresa) e sem ele no navegador sem reconhecimento de fala. Fotos em 1440 e 390 px.
8. **Perguntar à IA com o dado** (PD-084 · PD-089): trocar o modelo do espaço; pergunta com dado (1 crédito) e fora das
   fontes (sem crédito); o modelo, a chave, o stream, o cache e o raciocínio; pergunta com o print comparado à Meta Ads;
   a conversa no banco com a imagem; rascunho e imagem guardados ao expandir e fechar. Créditos: saldo, consumo e
   Comprar créditos (o pedido por e-mail ao time).
9. **Marketing OS** (06 · 06.1 · PD-085 · PD-090): a conversa do print segue na barra; buscar o Analista de mídia paga
   sem acento; pedir a análise das campanhas (o agente lê a Meta Ads e mostra "Gerar plano · 8 créditos"; pedir não
   gasta); o título da IA na barra; Gerar: a entrega com as campanhas lidas, 8 créditos cobrados no servidor, a proposta
   de verba (a estimativa com o rótulo uma vez só) registrada; recarregar a página traz a conversa do banco; anexar o
   print depois da entrega (o agente lê a imagem, 1 crédito); renomear e fixar (gravados), Nova conversa pela barra e
   excluir com confirmação. Fotos do encaminhamento e da conversa em 1440 e 390 px; `E2E_ATE=agentes` para o roteiro
   logo depois desse passo.
10. **Dashboards** (16 · PD-091 · PD-096 · PD-145 · PD-146 · PD-151): os modelos prontos em cartões (mais de 25), com os
    números da Meta Ads e o conector que falta; enquanto escreve em "O que você quer saber?", os prontos que respondem;
    favoritar (fica depois de recarregar); abrir o Marketing (a caixa "Pergunte sobre este dashboard" no pé e os gráficos
    por dia que terminam desenhados, também depois de trocar a visão; fotos em 1440 e 390 px); o filtro por tipo de campanha; os modelos Funil do
    e-commerce (as etapas das ações), Públicos (cartões com a avaliação e a dispersão) e Variação por dia (dias da
    semana); Criar dashboard por prompt (a prévia com o dado real, medida e sem crédito); salvar; compartilhar com acesso
    à IA: o link abre sem login, com a leitura do período, e quem recebe pergunta à IA do dono (o limite conta); revogar
    encerra o link; o pedido que depende da loja diz o conector que falta; a taxonomia das campanhas sugerida pela IA e
    salva aparece no dashboard. As fotos do ciclo de referência (`ciclo-dashboards-*`: a primeira dobra em 1440 × 900,
    a página inteira em 1440 e em 390) e `E2E_ATE=dashboards` para o roteiro logo depois desse passo.
11. **Relatórios** (08 · PD-092 · PD-147 · PD-148): Novo relatório em 3 passos pelo modelo Executivo semanal, com e-mail;
    Gerar agora (só no aplicativo); Enviar agora logo depois e de novo no mesmo minuto (o aviso, sem e-mail); passado o
    minuto, o lote do Resend; Novo resumo da IA sem custo na tela e Gerar agora; o Histórico; a linha abre a última versão
    ("Versões · 2", os gráficos do retrato e o antes e depois); criar conversando (a IA pergunta para quem é e monta o
    rascunho; a execução abre com a leitura para quem lê); gerar de novo no mesmo minuto abre a última versão; "Do zero"
    sai só com a seção escolhida. Fotos do relatório aberto em 1440 × 900 (a dobra e o diálogo inteiro) e 390 (`08c-*`).
    `E2E_SO=relatorios` roda só este passo, logo depois da Meta Ads e do job; `E2E_ATE=relatorios` para depois dele.
12. **Sino** (PD-093): o achado novo de Precisa de ação chega como não lido, leva ao achado e fica lido; marcar todas.
13. **Mercado** (PD-110 a PD-116): Concorrentes sem projeto; o projeto pelo site até a etapa 4 sem a DataForSEO
    ("Configuração pendente"), com um concorrente digitado e uma palavra; o painel e o detalhe do concorrente; as abas
    abrem; Tendências com um termo. Em 390 px, sem rolagem lateral.
    **Contas que anunciam** (17.2 · PD-190 a PD-192), com a SearchAPI de mentira: sem conta da Meta, a busca pergunta; a
    provável no topo com a evidência do domínio (a página certa tem outro nome), a de nome parecido como "pode ser", as
    fracas recolhidas (a estrangeira de mesmo nome, sem anúncio no Brasil), as categorias em português; o Google que
    falha e volta no Tentar de novo; confirmar com um clique (a primeira coleta começa); colar o link de um anúncio (o que
    fazer), do Instagram da conta já confirmada e o da Biblioteca com a prévia; buscar de novo refaz nas 3 plataformas.
    O detalhe aberto de novo, sem a DataForSEO: o Google na faixa da Configuração pendente e o dossiê com a ação
    (PD-203), em 1440 e 390 px (`17-concorrente-detalhe-*`).
    **Monitor de GEO/AEO** (17G · PD-117 · PD-118): sem a DataForSEO, Configuração pendente e nenhum exemplo; a pergunta
    própria entra e conta no limite; Rodar agora bloqueado com o motivo.
14. **Agenda e falhas** (PD-082): o job só com o `CRON_SECRET`; a rodada de hora (3 dias) e a revisão (28 dias); token
    revogado (Autorização expirada, Reconectar sem escolher conta); erro temporário e Tentar agora.
15. **Membro** (20.3): aceitar o convite criando a conta; o que o Membro vê e não pode mudar (pessoas, empresa, Meta Ads,
    IA e modelo).
16. **Senha** (20.2): recuperar; a senha nova pelo link do e-mail num navegador sem empresa guardada; o link usado não
    vale de novo; a mesma resposta para e-mail sem conta.
17. **Desconectar**: o OpenRouter (a IA para no espaço), trocar a conta da Meta (os dados da anterior saem) e
    desconectar a Meta (o token sai, os dados ficam). Criar conta no celular (390) sem rolagem lateral.

## Como sobe

```
Postgres local ── migrations do Supabase Auth + supabase/migrations
Supabase Auth ─── compilado do código (preparar-auth.sh, uma vez, ~5 min, precisa do Go)
gateway.mjs ───── /auth/v1 → Auth · /rest/v1/rpc → função no Postgres com o papel e as claims do JWT (o PostgREST,
                  só para rpc, que é o que a API usa) · SMTP e um Resend de mentira (/emails e o lote /emails/batch dos
                  relatórios) gravam os e-mails · /teste/uso lê a medição da IA por funcionalidade; /teste/passar-um-minuto
                  envelhece as execuções de relatório (o "Gerar agora" vale uma vez por minuto) · /storage/v1 guarda
                  em memória a miniatura que a sincronização sobe e a serve pelo endereço público · também em TLS na
                  54322, com o certificado de teste gerado pelo subir.sh (`$E2E_CACHE/tls`): a API fala com ele, para a
                  miniatura e a imagem da Meta serem https como em produção · /teste/sem-miniaturas zera as miniaturas
searchapi-falsa.mjs  as bibliotecas de anúncios (Meta, Google, LinkedIn) com o cenário do concorrente do roteiro;
                  GET /searchapi/registro devolve as chamadas. A DataForSEO segue desligada
meta-falsa.mjs ── login da Meta (Permitir · Cancelar) e a Graph API que a API lê; POST /meta/controle liga token
                  revogado e erro temporário; /teste/vencer adianta a fila, como a hora seguinte
                  ({ revisao: true } também vence a revisão de 28 dias); os criativos com imagem de verdade (PNGs
                  gerados, em https), o vídeo da Prospecção com o endereço do vídeo e o carrossel sem imagem
openrouter-falsa.mjs  o login do OpenRouter (Permitir; Cancelar volta sem `state`, como o real; PKCE S256), a troca do
                  código pela chave, a conferência da chave colada ("invalida" é recusada) e as Chat Completions em SSE
                  e em JSON (raciocínio, ferramentas, uso com custo e cache). Responde pelas ferramentas do pedido: o
                  Copiloto (consulta a mídia e responde com o CPA lido e o que o print mostra; sem a Meta Ads, só pelo
                  print), os agentes do Marketing OS (antes da entrega, lê as campanhas e mostra o botão; na entrega,
                  lê, propõe a verba e entrega; depois, responde com dado), o título da conversa, o Criar dashboard
                  (montar, perguntar ou a fonte que falta), a leitura dos achados e os Insights. GET
                  /openrouter/registro devolve o que a API pediu (modelo, chave, ferramentas, imagens, cache)
API ───────────── server/ com as variáveis de produção
app ───────────── o build de produção no `vite preview` (portas $E2E_PORTA_WEB e $E2E_PORTA_API, padrão 5173 e 4111)
```

Cache, logs, e-mails (`correio.jsonl`) e fotos das telas ficam em `$E2E_CACHE` (padrão `/tmp/thegrowth-e2e`).
Chromium em `$E2E_CHROMIUM` (padrão `/opt/pw-browsers/chromium`). `subir.sh` e `parar.sh` sobem e derrubam o
ambiente sem rodar o roteiro, para testar à mão.

Portas: Postgres 54329, Supabase Auth 9999, gateway 54321 (e 54322 em TLS) e SMTP 2525 fixas; o app e a API em `E2E_PORTA_WEB` e
`E2E_PORTA_API` (padrão 5173 e 4111, as do `npm run dev`). Um e2e por máquina de cada vez: o `rodar.sh` pega a trava
`/tmp/thegrowth-e2e.trava` (no Windows, `%TEMP%\thegrowth-e2e.trava`; o mesmo caminho para todas as worktrees, seja qual
for o `E2E_CACHE`) e, se outro e2e estiver rodando (ou as portas fixas ocupadas), espera até 30 min em vez de falhar. O
`parar.sh` da rodada só derruba o ambiente que o `subir.sh` dela levantou, nunca o de outra worktree. Trava de processo
que já morreu (sessão encerrada à força, sem o trap) é retomada, e o ambiente que ele deixou de pé é derrubado antes.

**Node 24**, o da produção (Vercel), também no Mac e no Linux: o `rodar.sh` recusa outro. No Node 22 (undici 6),
quando o coletor de lixo recolhe o clone do Request que o Mastra lê antes das rotas (`c.req.raw.clone().json()`), o
corpo do original se perde e a API responde 500 "Body is unusable" num POST qualquer: o roteiro caía ao acaso em
Relatórios, Comprar créditos, Agentes ou Dashboards. Com `gc()` forçado: 597 de 600 POSTs falham no Node 22.17, nenhum no
24. Vale também para o `npm run dev:api` local.

Diagnóstico: `lento.mjs` entra com `--import` no gateway, na API e no `vite preview` e registra a requisição que passa de
3 s (no log de cada um) e cada acesso (`logs/<processo>-acessos.log`). Quando o roteiro para, diz se o app e a API ainda
respondem e quais chamadas à API ficaram sem resposta.

## Windows (Git Bash ou PowerShell, sem administrador)

Uma vez por máquina, em `C:\Users\kbrit\tools\`, só dos sites oficiais e sem instalador:

- `node24`: o zip do Node 24 para `win-x64` do nodejs.org/dist/latest-v24.x (conferir o SHASUMS256), a pasta de dentro
  do zip;
- `postgres17`: o zip de binários do Postgres 17 da EnterpriseDB (enterprisedb.com/download-postgresql-binaries), a
  pasta `pgsql` do zip;
- `go`: o zip do Go para `windows-amd64` do go.dev/dl.

O navegador é o Chrome da máquina (ou o Edge, se não houver Chrome); `E2E_CHROMIUM` troca. O primeiro `npm run e2e`
compila o Supabase Auth (`gotrue.exe`, uns 5 min) em `%TEMP%\thegrowth-e2e`.

Antes do `npm run e2e`, no mesmo terminal (Git Bash):

```bash
export PATH="/c/Users/kbrit/tools/node24:/c/Users/kbrit/tools/postgres17/bin:/c/Users/kbrit/tools/go/bin:$PATH"
export npm_config_script_shell="C:/Program Files/Git/bin/bash.exe"
export E2E_PORTA_WEB=5299 E2E_PORTA_API=4299
```

No PowerShell:

```powershell
$env:PATH = "C:\Users\kbrit\tools\node24;C:\Users\kbrit\tools\postgres17\bin;C:\Users\kbrit\tools\go\bin;$env:PATH"
$env:npm_config_script_shell = "C:/Program Files/Git/bin/bash.exe"
$env:E2E_PORTA_WEB = "5299"; $env:E2E_PORTA_API = "4299"
```

- `npm_config_script_shell`: sem ela, o npm roda o script no `cmd.exe`, e o `bash` de lá é o atalho do WSL.
- `E2E_PORTA_*`: a coordenação deixa o `npm run dev` em 5173 e 4111. Qualquer par livre serve.
- O que muda no Windows (`comum.sh`): caminhos `C:/…` para os programas nativos, Postgres só em TCP e com locale `C`,
  o gotrue compilado sem `SO_REUSEPORT` (o Windows não tem) e o `parar.sh` derruba quem escuta nas portas do ambiente
  (`netstat` e `taskkill`), porque o PID do Git Bash não é o do processo nativo.
- Os `.sh` precisam de LF (`.gitattributes` na raiz). Erro `$'\r': command not found` é um `.sh` com CRLF de um
  checkout antigo: apague o arquivo e rode `git checkout -- scripts/`.
