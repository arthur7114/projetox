# ADR-003 — IA pelo OpenRouter: provedor do AI SDK dentro do Agent do Mastra, chave por espaço e anexos no banco

Status: Aceito
Data: 2026-10-16
Produto: PD-088 (IA pelo OpenRouter) · PD-089 (imagem nas conversas) · PD-057 e PD-059 (créditos e preço, sem mudança) · PD-084 (medição do custo)
Revê ADR-002 › Q49 no fornecedor e no modelo padrão ("medir antes de mexer em créditos" continua). Completa ADR-001 (os agentes no Mastra).

Decidido por Claude com a autorização do usuário ("tome todas as decisões, eu só reviso", 2026-10-15 à noite).

## Contexto

Até 2026-10-15 a IA chamava a Anthropic direto: `@ai-sdk/anthropic`, uma chave da plataforma (`ANTHROPIC_API_KEY`) e o Claude Opus 5.5 em tudo (PD-084). O custo de cada chamada era estimado pela tabela de preço (tokens × preço), e o pedido de "medir antes de mexer em créditos" (Q49) dependia dessa estimativa.

O pedido da noite: conectar o OpenRouter, conversar com o agente, mandar um print das campanhas e ele ler, construir um dashboard, e começar a usar no dia seguinte. Isso pede três coisas que a fase 4 não tinha:

- a chave pode ser da conta do cliente, ligada sem o time da The Growth cadastrar nada;
- o espaço escolhe o modelo;
- a conversa aceita imagem.

O que não muda: a chave nunca vai ao navegador; a chave secreta do banco só entra nas funções `fonte_*` e `ia_*`, depois de a sessão dizer quem é a pessoa (ADR-002); a função da Vercel tem até 300 s; tudo roda no teste de ponta a ponta sem rede.

## Decisão

```
Navegador ── POST /api/empresas/:id/perguntar · /agentes/:agente/conversar · /dashboards/compor   (UIMessage, AI SDK v7)
              partes: texto + { type: "file", mediaType, filename, url: "anexo:<id>" }
   │
API (Hono + Mastra)
   iaDaEmpresa(empresa) ──► ia_config_da_empresa ──► { modelo do espaço, chave cifrada }
                            decifra com CHAVE_DOS_TOKENS ──► IaPronta { chave, modelo, origem: espaco | plataforma }
                            sem chave do espaço ──► OPENROUTER_API_KEY (reserva) ──► sem nenhuma: 503 ia_sem_configuracao
   new Agent({ id, instructions, tools, model: criarModelo(ia) })        um agente por pergunta ou conversa (ADR-001)
   criarModelo = createOpenRouter({ apiKey, baseURL?, headers })(modelo, { usage: { include: true } })
   comAnexos(db, texto, parts) ──► anexo(id), com a sessão de quem enviou ──► { type: "image", image, mediaType }
   onFinish ──► somarUso(passo) ──► providerMetadata.openrouter.usage.cost ──► ia_registrar_uso (interno.uso_da_ia)
   │
OpenRouter ──► openai/gpt-6.1-sol (padrão) · anthropic/claude-opus-5.5 · anthropic/claude-sonnet-5.5
               · google/gemini-3.8-flash · anthropic/claude-haiku-5.5
```

1. **Provedor: `@openrouter/ai-sdk-provider` 3.x** (`createOpenRouter`), que devolve um modelo do AI SDK v7 passado ao `model` do `Agent` do Mastra (`server/ia/modelo.ts` › `criarModelo`). A mesma chamada serve para todos os fornecedores. Os cabeçalhos `HTTP-Referer` (o `APP_URL`) e `X-Title: The Growth` identificam o app no OpenRouter.
2. **Catálogo curto** em `server/ia/modelo.ts` (`MODELOS`): id, nome, fornecedor, se lê imagem, preço de referência e uma nota para a tela. O espaço escolhe (`espacos.modelo_ia`; nulo é o padrão da plataforma), só por quem gerencia o espaço (PD-078). A API recusa modelo fora do catálogo, e o banco também (`escolher_modelo_da_ia` com a lista de `MODELOS`, revisão de 2026-10-16, porque o PostgREST deixa pular a API): a lista muda junto com o catálogo, numa migration nova. Um modelo gravado fora do catálogo vale como o padrão (`configuracao.ts` › `montar`).

   ```
                        US$ por milhão de tokens       lê imagem   nota na tela
                        (entrada / saída, 2026-10-16)
   GPT-6.1 Sol          2 / 10                          sim         equilíbrio entre qualidade e custo · padrão
   Claude Opus 5.5      4 / 20                          sim         o mais cuidadoso nas análises, o dobro do custo
   Claude Sonnet 5.5    2 / 10                          sim         rápido e bom em texto de anúncio
   Gemini 3.8 Flash     0,825 / 4,125                   sim         mais barato, bom em ler imagem
   Claude Haiku 5.5     0,10 / 0,50                     sim         o mais barato, para perguntas simples
   ```
   O padrão é `openai/gpt-6.1-sol` e muda sem deploy de código por `IA_MODELO_PADRAO`.
3. **Custo real.** `usage: { include: true }` faz o OpenRouter devolver o custo de cada chamada em `providerMetadata.openrouter.usage.cost` (US$). `somarUso` soma por execução; a tabela de preço só estima quando a resposta não traz o custo (cache lido a 10% da entrada). A execução vai para `interno.uso_da_ia` com a funcionalidade (`perguntar` · `leitura` · `insights` · `marketing-os` · `dashboards` · `resumos` · `relatorios`), e `interno.custo_da_ia` resume por mês, funcionalidade e modelo. O OpenRouter não informa a escrita de cache; quando falta, fica zero.
4. **Chave por espaço.**
   - **Conectar com o OpenRouter:** o OAuth com PKCE (S256) do próprio OpenRouter, sem app a cadastrar nem segredo de cliente. `POST /api/espacos/:id/ia/conectar` devolve o endereço do login (`https://openrouter.ai/auth?callback_url=<origem>/api/ia/openrouter/retorno&code_challenge=…&state=…`). O `state` leva espaço, pessoa, `code_verifier`, origem e validade de 10 min, cifrado com AES-256-GCM (`CHAVE_DOS_TOKENS`): o OpenRouter devolve como recebeu e só a API lê. Na volta, a API troca o código por uma chave em `POST /api/v1/auth/keys` e guarda.
   - **Colar a chave:** conferida em `GET /api/v1/key` antes de guardar (401 ou 403 viram `chave_invalida`).
   - **Guarda:** cifrada com AES-256-GCM pela mesma `CHAVE_DOS_TOKENS` dos tokens da Meta (`server/fontes/cofre.ts`), em `interno.chaves_da_ia` (uma por espaço; origem `oauth` ou `colada`; quem conectou e quando). Quem é da empresa recebe da função só o texto cifrado, que não abre sem a chave da API. A chave nunca volta ao navegador: a tela vê a origem, a data e quem conectou.
   - **Presa ao espaço** (revisão de 2026-10-16): o cifrado leva `ia:<espaço>` como dado autenticado do AES-GCM (AAD) e o formato `v2` (`cofre.cifrar(chave, contexto)` · `contextoDaChaveDaIa`). A API decifra com o espaço que o banco devolve junto (`ia_config_*` › `espaco`), então um cifrado copiado de outro espaço, que um Membro consegue ler pela função, não abre no espaço dele e a IA cai na chave da plataforma. Token da Meta e estado do login seguem em `v1`, sem contexto. Chave guardada antes, em `v1`, deixa de abrir: a linha mostra Erro e pede para conectar de novo.
   - **Reserva:** sem chave do espaço, vale a da plataforma (`OPENROUTER_API_KEY`, opcional). Sem nenhuma, a IA fica desligada: a API responde 503 `ia_sem_configuracao` e a tela leva a Integrações › Inteligência artificial.
   - **Recusa do OpenRouter** (revisão de 2026-10-16): 401 (chave revogada ou inválida), 402 (conta sem saldo) e 404 ou 400 sobre o modelo viram `ia_chave_recusada`, `ia_sem_saldo_openrouter` e `ia_modelo_indisponivel` (`motivoDoOpenRouter`, do erro lançado ou do chunk `error` do stream). Perguntar à IA, Marketing OS, Criar dashboard e Resumo da IA dizem o motivo e levam a Integrações › Inteligência artificial, sem cobrar; o resto (rede, 403 da moderação, 429, 5xx) segue "tente de novo".
   - **Desconectar** apaga a chave do espaço e não a revoga no OpenRouter; quem quiser revoga na conta do OpenRouter.
   - **O que roda sozinho** (leitura do achado e Insights, no job) usa a IA do espaço de cada empresa, lida uma vez por execução (`cacheDaIa`); sem IA, aquela empresa espera a próxima rodada.
5. **Anexos de imagem no banco.**
   - O navegador aceita PNG, JPEG, WEBP e GIF até 15 MB, reduz (lado maior até 1.600 px, JPEG 0,9, fundo branco para PNG transparente) e manda até 4 por mensagem (`src/lib/conta/anexos.ts`).
   - `POST /api/empresas/:id/anexos` grava pela sessão (`guardar_anexo`) em `public.anexos`: `bytea` até 4 MB, de quem enviou, por empresa. `GET /api/anexos/:id` devolve a imagem só a quem enviou (cache privado de 1 dia).
   - **Teto de abuso** (revisão de 2026-10-16, no banco, porque o PostgREST deixa pular a API): até 100 imagens por pessoa em 24 horas, em qualquer empresa, e até 500 MB guardados por empresa. Passou disso, `guardar_anexo` recusa com `limite_de_anexos` (429 na API) e a tela diz "O limite de imagens foi atingido. Envie a mensagem sem imagem.". Uma trava por pessoa (`pg_advisory_xact_lock`) faz envios em paralelo esperarem a vez. Os números são teto de abuso, não de uso: um print reduzido fica entre 200 KB e 1 MB.
   - A mensagem guarda só a parte `file` com `url: "anexo:<id>"`, e a conversa no banco fica leve.
   - O servidor lê os bytes (`anexo` com a sessão; `ia_anexo` com a chave secreta, para o que roda sem a pessoa) e manda ao modelo como parte `image` (`server/ia/anexos.ts` › `comAnexos`). Anexo inexistente ou de outra pessoa é ignorado.
6. **Créditos** no mesmo saldo do espaço (PD-057): `public.cobrar(empresa, funcionalidade, quantidade 1..20, título)` com a sessão (`perguntar` · `marketing-os` · `dashboards`). O resumo da IA não passa por ele: reserva 1 crédito ao abrir a execução (`relatorio_iniciar` › `interno.reservar_credito`, de quem clicou ou, na agenda, de quem criou), e `relatorio_concluir` confirma só com resposta com dado; qualquer outro fim devolve (PD-092). `public.ia_cobrar` (chave secreta) e o valor `resumos` em `cobrar` ficaram da fundação e nenhum caminho os chama. O preço não muda e é o mesmo em qualquer modelo.

### Por que os anexos ficam no banco e não no Supabase Storage

- O gateway do teste de ponta a ponta (`scripts/e2e/gateway.mjs`) faz o papel do Kong só para `/auth/v1` e `/rest/v1/rpc`. Storage pediria subir e simular mais um serviço.
- Storage pede bucket, políticas em `storage.objects` com regra de pasta por empresa e pessoa, e URLs assinadas. O banco já tem RLS, função `security definer`, código de erro e evento, no padrão do resto da API.
- Um print reduzido fica entre 200 KB e 1 MB. Com até 4 MB por imagem, uma linha `bytea` não pesa no Postgres na fase de piloto.
- A referência `anexo:<id>` não diz onde o arquivo mora: mudar para o Storage depois (volume, backup, anexo que não é imagem) não muda a mensagem nem a tela.

### Por que o provedor do OpenRouter e não o roteador de modelos do Mastra

- O `@mastra/core` aceita `openrouter/<id>` como texto. Na leitura do código da 1.71, porém, com `url` (o caso do teste) o roteador passa a um provedor genérico compatível com a OpenAI, e as opções do OpenRouter (`usage.include`, cache da Anthropic, raciocínio) e o custo em `providerMetadata.openrouter` deixam de ser garantidos.
- O provedor oficial tipa as opções e o custo e se comporta igual em produção e no teste: só muda o `baseURL`.

## Nota de 2026-10-20 (PD-130 · PD-131 · PD-132)

O OpenRouter deixa de ser o único caminho: o espaço também cola a chave da Anthropic ou da OpenAI, e a API chama o
fornecedor direto (`@ai-sdk/anthropic` · `@ai-sdk/openai`) quando o modelo escolhido é dele (`direto` em `MODELOS`). A
ordem e a reserva da plataforma (com limite por espaço no mês, medido em `interno.uso_da_ia.origem`) estão em
`server/ia/configuracao.ts`. Os créditos saíram do produto; a medição segue, com o custo estimado pela tabela quando a
chave é direta (só o OpenRouter devolve o custo real). A assinatura do Claude ou do ChatGPT da pessoa não entra na
plataforma: ela usa a The Growth no app da própria IA, pelo conector MCP (`server/rotas/mcp.ts`), com o OAuth 2.1 do
Supabase Auth.

## Consequências

- `@ai-sdk/anthropic` sai do `package.json` e `ANTHROPIC_API_KEY` deixa de ser lida (pode sair da Vercel).
- Variáveis (`.env.example`):
  - `OPENROUTER_API_KEY`: opcional, a reserva da plataforma.
  - `IA_MODELO_PADRAO`: opcional, o modelo de quem não escolheu.
  - `OPENROUTER_BASE_URL` e `OPENROUTER_AUTH_URL`: só no teste, apontam para o OpenRouter de mentira.
  - A chave do espaço depende só de `CHAVE_DOS_TOKENS` (já da fase 2): conectar e guardar rodam com a sessão de quem gerencia o espaço, e usar com a de quem pede. Sem `SUPABASE_SECRET_KEY`, a IA responde do mesmo jeito; ficam de fora só a medição de uso (`interno.uso_da_ia`), a leitura dos achados e os Insights (que rodam na sincronização) e os relatórios e resumos da IA (gerar agora e a agenda abrem a execução com ela). Trocar `CHAVE_DOS_TOKENS` depois de conectar deixa ilegíveis as chaves da IA e os tokens das fontes: a linha mostra Erro e pede para conectar de novo.
- Teste de ponta a ponta: `scripts/e2e/openrouter-falsa.mjs` no lugar de `anthropic-falsa.mjs`. Simula o login com PKCE (Permitir e Cancelar), a troca do código, a conferência da chave colada e as respostas em streaming (ferramentas, raciocínio assinado, uso com custo e cache), e guarda o que a API pediu, para o teste conferir que a imagem chegou ao modelo. `subir.sh` sobe sem a chave da plataforma: a IA liga pelo espaço. Passou inteiro em 2026-10-16, na frente de IA (154 verificações).
- Teste de banco: `scripts/db-test/fundacao_8_openrouter.test.sql` (modelo e chave por espaço, permissões, anexos de quem enviou e o teto, `cobrar` e `ia_cobrar`).
- Opções por chamada vazias (`OPCOES`): o raciocínio fica no padrão de cada modelo. O system prompt pede cache da Anthropic (`comCache`); OpenAI e Google cacheiam sozinhos. O raciocínio assinado só volta dentro da mesma resposta, e o provedor descarta o que vem sem assinatura.
- Custo com a chave do espaço: o modelo é pago na conta do OpenRouter do cliente, e o crédito segue valendo como hoje (PD-088). A medição grava as duas origens; a revisão de créditos e preço continua esperando o número medido (Q49).
- LGPD: OpenRouter e fornecedor do modelo rodam fora do Brasil. A política de privacidade cita os dois (nota de Região do ADR-002); com a chave do espaço, os dados passam pela conta do OpenRouter do cliente.
- Imagens que subiram e cuja mensagem não saiu ficam em `anexos` até existir uma limpeza no banco.
- Modelo que não lê imagem desliga o clipe na tela; hoje todos os do catálogo leem.

## Alternativas consideradas

- **Anthropic direto, como na fase 4.** Um fornecedor, sem escolha de modelo, só com a chave da plataforma, e custo estimado por tabela. Recusada: o pedido é conectar a conta do cliente e escolher o modelo.
- **Um provedor do AI SDK por fornecedor** (`@ai-sdk/openai`, `@ai-sdk/anthropic`, `@ai-sdk/google`). Três chaves, três faturas, três telas de conectar e custo por tabela. Recusada.
- **Vercel AI Gateway.** Vários fornecedores numa chave, mas a chave e a cobrança ficam na conta da Vercel da The Growth, sem um login para cada espaço trazer a sua. Recusada.
- **Proxy próprio (LiteLLM).** Mais um serviço para hospedar e manter, sem o login do cliente. Recusada.
- **Roteador de modelos do Mastra** (`openrouter/<id>`). Ver acima.
- **Imagem no Supabase Storage.** Ver acima.
- **Imagem em base64 dentro da conversa.** A conversa ficaria pesada e seria reenviada inteira a cada volta. Recusada.
