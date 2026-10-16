# Teste de ponta a ponta do login e da empresa real

`npm run e2e` sobe o que a Vercel e o Supabase fariam e percorre o fluxo no Chromium (contas 20 a 20.3, primeiro
acesso direto na empresa da pessoa, sem exemplos · PD-078 · PD-079 · PD-087; pessoas e convites), a IA do espaço pelo
OpenRouter contra um OpenRouter de mentira (Integrações › Inteligência artificial: login com PKCE, chave colada, modelo ·
PD-088), a Meta Ads de verdade contra uma Meta de mentira (14 · fase 2 do ADR-002), as telas lendo esse dado (fase 3) e a
IA de verdade (Perguntar à IA com imagem, leitura do achado, Insights e créditos · PD-084 · PD-089).

```
Postgres local ── migrations do Supabase Auth + supabase/migrations
Supabase Auth ─── compilado do código (preparar-auth.sh, uma vez, ~5 min, precisa do Go)
gateway.mjs ───── /auth/v1 → Auth · /rest/v1/rpc → função no Postgres com o papel e as claims do JWT (o PostgREST,
                  só para rpc, que é o que a API usa) · SMTP e um Resend de mentira gravam os e-mails
meta-falsa.mjs ── login da Meta (Permitir · Cancelar) e a Graph API que a API lê; POST /meta/controle liga token
                  revogado e erro temporário; /teste/vencer adianta a fila, como a hora seguinte
                  ({ revisao: true } também vence a revisão de 28 dias)
openrouter-falsa.mjs  o login do OpenRouter (Permitir; Cancelar volta sem `state`, como o real; PKCE S256), a troca do código pela chave, a
                  conferência da chave colada ("invalida" é recusada) e as Chat Completions em SSE (raciocínio,
                  ferramentas, uso com custo e cache): o Copiloto consulta a mídia e responde com o CPA lido (e o que o
                  print mostra); leitura e Insights pelas ferramentas deles; GET /openrouter/registro devolve o que a API
                  pediu (modelo, chave, imagens, cache, sem ferramenta forçada); /teste/uso, a medição
API ───────────── server/ com as variáveis de produção
app ───────────── o build de produção no `vite preview` (portas 5173 e 4111: pare o `npm run dev` antes)
```

Cache, logs, e-mails (`correio.jsonl`) e fotos das telas ficam em `$E2E_CACHE` (padrão `/tmp/thegrowth-e2e`).
Chromium em `$E2E_CHROMIUM` (padrão `/opt/pw-browsers/chromium`). `subir.sh` e `parar.sh` sobem e derrubam o
ambiente sem rodar o roteiro, para testar à mão.
