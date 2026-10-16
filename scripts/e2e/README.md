# Teste de ponta a ponta

`npm run e2e` sobe o que a Vercel e o Supabase fariam e percorre no Chromium os fluxos de quem usa a plataforma, com o
Supabase Auth de verdade, a API (`server/`) com as variáveis de produção, uma Meta e um OpenRouter de mentira e o build de
produção no `vite preview`. Fotos das telas em `$E2E_CACHE/fotos`.

## O que o roteiro cobre (`conta.e2e.mjs`, nesta ordem)

1. **Contas** (20 a 20.3 · PD-079): sem sessão leva a Entrar; erros de campo e de credencial; criar conta com a regra
   da senha e o aceite; Confirme seu e-mail; o e-mail em português; entrar antes de confirmar.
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
7. **Telas com o dado** (PD-083): Início (fonte, Precisa de ação, ritmo, Insights da IA), Desempenho (campanha →
   conjunto → anúncio, detalhe da campanha), Metas (criar meta), Comece por aqui com 3 de 5 feitos, Achados (a meta vira
   G2, adiar, a leitura da IA, registrar decisão, Em acompanhamento).
8. **Perguntar à IA com o dado** (PD-084 · PD-089): trocar o modelo do espaço; pergunta com dado (1 crédito) e fora das
   fontes (sem crédito); o modelo, a chave, o stream, o cache e o raciocínio; pergunta com o print comparado à Meta Ads;
   a conversa no banco com a imagem; rascunho e imagem guardados ao expandir e fechar. Créditos: saldo, consumo e
   Comprar créditos (o pedido por e-mail ao time).
9. **Marketing OS** (06 · 06.1 · PD-085 · PD-090): a conversa do print segue na barra; buscar o Analista de mídia paga
   sem acento; pedir a análise das campanhas (o agente lê a Meta Ads e mostra "Gerar plano · 8 créditos"; pedir não
   gasta); o título da IA na barra; Gerar: a entrega com as campanhas lidas, 8 créditos cobrados no servidor, a proposta
   de verba (a estimativa com o rótulo uma vez só) registrada; recarregar a página traz a conversa do banco; anexar o
   print depois da entrega (o agente lê a imagem, 1 crédito); renomear e fixar (gravados), Nova conversa pela barra e
   excluir com confirmação.
10. **Dashboards** (16 · PD-091 · PD-096): os predefinidos com os números da Meta Ads e o conector que falta; abrir o
    Marketing; Criar dashboard por prompt (a prévia com o dado real, 5 créditos quando chega, uma chamada ao modelo);
    salvar; compartilhar: o link abre sem login, só leitura, e revogar encerra o link; o pedido que depende da loja diz
    o conector que falta e não cobra.
11. **Relatórios** (08 · PD-092): Novo relatório em 3 passos pelo modelo Executivo semanal, com e-mail; Gerar agora (só
    no aplicativo); Enviar agora logo depois avisa o minuto de espera e não manda nada; passado o minuto, o lote do
    Resend (um e-mail por pessoa, com o link de sair da lista); Novo resumo da IA e Gerar agora (a resposta da IA, 1
    crédito); o Histórico com as três execuções; o saldo depois de tudo.
12. **Sino** (PD-093): o achado novo de Precisa de ação chega como não lido, leva ao achado e fica lido; marcar todas.
13. **Beta** (PD-065 · PD-087): Análise competitiva com a faixa "Beta · dados de exemplo".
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
                  envelhece as execuções de relatório (o "Gerar agora" vale uma vez por minuto)
meta-falsa.mjs ── login da Meta (Permitir · Cancelar) e a Graph API que a API lê; POST /meta/controle liga token
                  revogado e erro temporário; /teste/vencer adianta a fila, como a hora seguinte
                  ({ revisao: true } também vence a revisão de 28 dias)
openrouter-falsa.mjs  o login do OpenRouter (Permitir; Cancelar volta sem `state`, como o real; PKCE S256), a troca do
                  código pela chave, a conferência da chave colada ("invalida" é recusada) e as Chat Completions em SSE
                  e em JSON (raciocínio, ferramentas, uso com custo e cache). Responde pelas ferramentas do pedido: o
                  Copiloto (consulta a mídia e responde com o CPA lido e o que o print mostra; sem a Meta Ads, só pelo
                  print), os agentes do Marketing OS (antes da entrega, lê as campanhas e mostra o botão; na entrega,
                  lê, propõe a verba e entrega; depois, responde com dado), o título da conversa, o Criar dashboard
                  (montar, perguntar ou a fonte que falta), a leitura dos achados e os Insights. GET
                  /openrouter/registro devolve o que a API pediu (modelo, chave, ferramentas, imagens, cache)
API ───────────── server/ com as variáveis de produção
app ───────────── o build de produção no `vite preview` (portas 5173 e 4111: pare o `npm run dev` antes)
```

Cache, logs, e-mails (`correio.jsonl`) e fotos das telas ficam em `$E2E_CACHE` (padrão `/tmp/thegrowth-e2e`).
Chromium em `$E2E_CHROMIUM` (padrão `/opt/pw-browsers/chromium`). `subir.sh` e `parar.sh` sobem e derrubam o
ambiente sem rodar o roteiro, para testar à mão.
