# Conta de demonstração (PD-231)

Uma empresa de e-commerce inventada, a **Brisa Home** (casa e decoração), com 13 meses de dado que terminam hoje, para
gravar o produto. Em produção ela fica no espaço The Growth OS da conta `contato@revstack.com.br` (desde 05/11, para usar a IA
que já está conectada lá), ao lado das empresas de verdade, e só quem é membro dela a vê: o dono e as 3 pessoas inventadas
da equipe (`brisa.demo+ana`, `+lucas` e `+marina`, `@thegrowthco.com.br`). A empresa tem `empresas.demonstracao = true`:
- a sincronização, a agenda dos relatórios e a coleta do GEO não mexem nela;
- o "Tentar agora" não faz nada;
- Integrações não mostra os cartões "Em breve".

## O que tem

| Área | O que a semente monta |
|---|---|
| Meta Ads | 7 campanhas, 2 conjuntos em cada, 34 anúncios com foto (Unsplash, licença de uso comercial livre), 13 meses por dia, público por idade e gênero nos últimos 90 dias. ROAS sobe de 2,4 para 3,7 no ano |
| Outras fontes | Google Ads, GA4, Shopify, Search Console e HubSpot (vendas corporativas), coerentes com a Meta |
| Achados | Saem da detecção de verdade sobre o dado: CPA subindo na Prospecção por interesses, CPA acima da meta, Remarketing em alta, orçamento abaixo do ritmo. Cada um com a leitura escrita e uma decisão do mês passado que deu certo |
| IA, conversas e relatórios | Metas do mês e do anterior, Insights, 3 conversas no Perguntar à IA e 3 nos Agentes, 2 dashboards próprios com link público, 3 relatórios com agenda (sem e-mail) e o histórico, avisos no sino |
| Mercado | 4 concorrentes inventados (Ninho Móveis, Moradia Nórdica, Vila Madeira Móveis, Estúdio Linho), com dossiê, contas na Meta, no Google e no LinkedIn, 48 anúncios, blogs, Instagram, auditoria do site, as palavras da marca e 5 termos de Tendências. Tráfego, palavras, backlinks, sites semelhantes, ideias e Google Trends saem de `server/mercado/demonstracao.ts`, que responde no lugar da DataForSEO só para esta empresa, para qualquer domínio ou termo que se busque |
| GEO | 20 perguntas, 4 IAs e 4 coletas inventadas, com a Brisa Home subindo de cerca de 19% para 46% de presença |

Nada do Mercado é coletado de verdade: as contas e os acompanhamentos ficam com a próxima coleta em 2100.

## Rodar

Variáveis no `.env.local`:

```
DEMO_EMAIL=...        o dono da empresa (em produção, contato@revstack.com.br)
DEMO_DONO=existente   o dono é uma conta de verdade: o login dele nunca é criado, trocado nem apagado
DEMO_EQUIPE_EMAIL=... a base da equipe (+ana, +lucas, +marina; nenhum e-mail sai)
DEMO_SENHA=...        só quando o dono é uma conta da demonstração
DEMO_DB_URL=...       a conexão do Postgres (Supabase › Connect › Session pooler); sem ela, use o execute_sql
SUPABASE_URL, SUPABASE_SECRET_KEY   já estão lá (o Auth)
```

```bash
npm run demo:criar
```

O `criar` cria ou recria tudo e grava a senha. Rodar de novo apaga os dados da empresa e recria com o mesmo id.

```bash
npm run demo:atualizar
```

Rodar na **manhã da gravação**: o dado passa a terminar no novo hoje. Não troca a senha, então a sessão aberta continua.

```bash
npm run demo:apagar
```

O `apagar` tira a empresa, o espaço e as 4 pessoas.

**Em produção, sem `DEMO_DB_URL` (como foi feito em 05/11):**
- As 4 pessoas foram criadas direto em `auth.users`, com a senha cifrada em bcrypt na máquina; só o hash foi ao banco.
  Com a `SUPABASE_SECRET_KEY` no `.env.local`, o caminho é `node --env-file=.env.local --import tsx scripts/demo/demo.ts pessoas`.
- A semente fica guardada no banco, em `demo_carga.partes`, um esquema sem acesso pela API. Para atualizar na manhã da
  gravação, basta rodar `select demo_carga.rodar();` no SQL Editor do Supabase (ou pelo `execute_sql`).
- Mudou a `semente.sql`? Gere de novo com `demo.ts sql` e troque as partes em `demo_carga.partes`. Senão, o banco continua
  rodando a versão antiga.

No banco local do e2e (`scripts/e2e/subir.sh`), exporte as variáveis apontando para ele (gateway `http://127.0.0.1:54321`,
Postgres `postgresql://postgres@127.0.0.1:54329/postgres`) e rode `node --import tsx scripts/demo/demo.ts criar`. **Não use
`npm run demo:*` no local:** o `.env.local` aponta para produção.

## Antes de gravar

1. `npm run demo:atualizar` de manhã.
2. Abrir a Brisa Home na conta contato@revstack (a IA do espaço já está conectada). Numa conta sem IA: conectar em Integrações › Inteligência artificial (a chave do OpenRouter, da
   Anthropic ou da OpenAI). Sem ela, a reserva da plataforma cobre US$ 3 no mês.

## O que não clicar na gravação

| Botão | Por quê |
|---|---|
| "Trocar conta" e "Desconectar" em Integrações | Abre o login da fonte de verdade, ou desliga a fonte |
| "Rodar agora" no Monitor de GEO/AEO | A coleta fica parada como pedida, porque a demonstração não coleta |
| "Gerar agora" num relatório | Monta um relatório novo com a IA. Funciona, mas gasta |
| "Conferir posições" em Concorrentes | Troca as posições inventadas da marca pelas de verdade, que não existem |

Editar uma meta na gravação pode: os achados vêm do dado e continuam.
