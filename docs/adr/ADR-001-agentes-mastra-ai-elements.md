# ADR-001 — Agentes com Mastra; conversas com AI SDK + AI Elements; protótipo com transporte simulado

Status: Aceito
Data: 2026-09-23
Produto: PD-058 (Marketing OS como conversa com agentes) · contrato 05 (Perguntar à IA, o Copiloto de Growth do PRD)

## Contexto

O Marketing OS (PRD § 21) precisa de agentes especializados que consultam os dados da empresa, entregam artefatos (análise, plano, slides, peças) e propõem ações que só valem com confirmação humana. O produto ainda é **protótipo sem backend** (PD-021 · PD-036). Precisamos escolher agora o framework de agentes e o formato da conversa, para o mock não virar algo que o backend real terá de desfazer.

## Decisão

```
                 HOJE (protótipo)                         DEPOIS (backend)
Tela     React + AI Elements (src/components/ai-elements)   igual      Marketing OS · Perguntar à IA
Estado   useChat / Chat (@ai-sdk/react) · UIMessage          igual
Fio      ScriptedTransport (src/lib/scripted-stream)   →     DefaultChatTransport({ api: `${MASTRA}/chat/:agentId` })
Agente   respond() + tools.ts lendo o seed             →     new Agent({ id, instructions, model, tools, memory })   (@mastra/core)
         Copiloto: respondCopilot() + answerFor()      →     agente "copiloto-growth" (features/ask-ai/runtime/copilot.ts)
Tools    TOOLS[id].execute(seed)                        →     createTool({ id, inputSchema, outputSchema, execute })
Ação     tool "propor-redistribuicao" + approval        →     createTool({ …, requireApproval: true })
Memória  localStorage por empresa (PD-036 · PD-042)     →     Memory: thread = conversa · resource = empresa
Servidor —                                              →     Mastra (Hono) + chatRoute() do @mastra/ai-sdk
```

1. **Framework de agentes: Mastra** (TypeScript). Cada agente do catálogo (`src/mocks/agent-catalog.ts`) já tem o formato de um `Agent` do Mastra: `id`, `instructions`, `tools`. As ferramentas têm os ids que viram `createTool`.
2. **UI de conversa: AI Elements** (registry da Vercel sobre shadcn/ui), instalado em `src/components/ai-elements/` como o shadcn em `src/components/ui/`. Conversation · Message · MessageResponse · Reasoning · Tool · Sources · Suggestion · Confirmation · Artifact · PromptInput · Shimmer.
3. **Contrato entre os dois: o stream de `UIMessageChunk` do AI SDK** (texto, raciocínio, `tool-input-available` / `tool-output-available`, `tool-approval-request`, `source-url`, `data-*`). O `chatRoute()` do `@mastra/ai-sdk` emite esse formato; o mock também. Trocar o mock pelo servidor é trocar a classe do transporte.
4. **No protótipo, nada de Mastra rodando**: sem servidor, sem chave de modelo, sem custo. O `ScriptedTransport` (`src/lib/scripted-stream.ts`) toca um roteiro montado a partir do seed — todo número vem da empresa ativa, como no resto do mock. Cada conversa tem o seu roteiro: `features/agents/runtime/respond.ts` (Marketing OS) e `features/ask-ai/runtime/respond.ts` (Perguntar à IA).
5. **O Copiloto (Perguntar à IA) é um agente como os outros**: `copiloto-growth`, com as instruções do PRD § 20 e três ferramentas (`consultar-fontes` · `comparar-periodos` · `buscar-metas`). O status operacional do contrato 05 é a chamada dessas ferramentas; a resposta é a parte `data-answer` (o padrão de evidência de `mocks/ask.ts`, o mesmo das Rotinas).

Partes de dado próprias (`data-*`): no Marketing OS (`features/agents/runtime/types.ts`) `deliverable` (o entregável que a tela renderiza como Artifact), `suggestions` e `notice` (plano, saldo, fonte ausente); no Perguntar à IA (`features/ask-ai/runtime/types.ts`) `answer` (renderizada por `AnswerBlocks`) e `suggestions`.

## Consequências

- A tela não muda quando o backend chegar: o `ScriptedTransport` vira `DefaultChatTransport`, e `respond.ts` + `tools.ts` (Marketing OS) e `respondCopilot` + `copilot.ts` (Perguntar à IA) viram o servidor Mastra.
- `src/components/ai-elements/*` é código de registry: não editar à mão sem motivo. Edições feitas na instalação, todas para caber no stack (PD-021 · PD-023):
  - Base UI no lugar de Radix: estado aberto por `in-data-panel-open`, `TooltipTrigger render={…}`, `HoverCard` sem `openDelay` na raiz; o `@ts-expect-error` do AI SDK v6 sai (o SDK instalado é o v7).
  - Rótulos em pt-BR ("Concluído", "Pensando…", "N fontes consultadas", "Enviar").
  - `eslint.config.js` desliga para a pasta as regras do React Compiler, como já fazia para `ui/`.
- Dependências novas: `ai` · `@ai-sdk/react` · `streamdown` · `shiki` · `motion` · `use-stick-to-bottom` · `nanoid` · `@radix-ui/react-use-controllable-state`. Nada disso pesa no carregamento das telas: a conversa do Marketing OS é rota `lazy`, e o painel do Perguntar à IA carrega a conversa (AI Elements) e o `Chat` do AI SDK quando abre pela primeira vez. O Tool mostra a saída como lista, não como JSON (o `CodeBlock` com shiki fica sem uso na tela).
- Skills para o agente de código instaladas no repositório:
  - `.claude/skills/mastra`: `npx skills add mastra-ai/skills --skill mastra --agent claude-code`. Manda verificar a API na documentação atual antes de escrever código Mastra.
  - `.claude/skills/ai-elements`: `npx skills add vercel/ai-elements`.
  - `skills-lock.json` registra a versão de cada uma.
  - Alternativa para a doc do Mastra: o servidor MCP `@mastra/mcp-docs-server`. A própria doc do Mastra recomenda a skill.
- A resposta à proposta de ação é da tela (crítica de 2026-09-24, 25/40 · P0): o `addToolApprovalResponse` do AI SDK só altera a última mensagem, e "Levar para a prévia" e "Recusar" paravam de responder depois de qualquer pergunta. No protótipo a tela grava a resposta no próprio cartão (`setMessages`: `output-available` ao levar, `output-denied` ao recusar), em qualquer mensagem, e o modelo vê o resultado no histórico da volta seguinte; a proposta traz a alternativa para o caso de recusa (`ProposalInput.alternativa`). Com o backend a regra continua (a resposta é do cartão, em qualquer mensagem), e o mapeamento para a ferramenta do Mastra se confere na documentação da época.
- Créditos (PD-057), plano e aprovação humana (PD-058) são regras de produto. No protótipo o saldo é o `CreditsProvider` e a entrega do agente chama `gastar`; no backend, o saldo vem do servidor e o débito acontece lá.

## Alternativas consideradas

- **Rodar Mastra de verdade já no protótipo** (`mastra dev` na porta 4111 + chave de modelo). Recusada por agora: exige backend, chave e custo, e o PRD ainda não fechou créditos e consumo. O ADR deixa o caminho pronto.
- **Componentes de chat do shadcn** (`message`, `bubble`, `message-scroller`). Eles suportam Base UI nativamente, mas não têm Tool · Reasoning · Confirmation · Artifact · Sources, que são o núcleo do Marketing OS. Seguimos no AI Elements e adaptamos os poucos pontos Radix (a issue vercel/ai-elements#383 acompanha a variante Base UI).
- **LangGraph / OpenAI Agents SDK**. Recusadas pela decisão do usuário (Mastra) e porque o stack é TypeScript de ponta a ponta.

## Nota de implementação · 2026-10-01 · fase 4 (PD-084)

O Copiloto (Perguntar à IA) roda de verdade na empresa real; os exemplos seguem no `ScriptedTransport`.

```
Tela     AskConversation (AI Elements) igual · ask-panel-empresa-real.tsx
Fio      DefaultChatTransport → POST /api/empresas/:id/perguntar (stream de UIMessage, v7)
Agente   new Agent({ id: "copiloto-growth", instructions, model: anthropic("claude-opus-5-5"), tools }) por pergunta
Tools    consultar_midia · detalhar_midia · buscar_metas · buscar_achados (leem o banco com a sessão da pessoa)
         + responder (a resposta no padrão de evidência; a API a converte em data-answer)
Stream   toAISdkStream(stream, { version: "v7" }) filtrado: sem texto solto nem raciocínio; a saída de cada consulta
         chega à tela como o resumo dela
Memória  sem a memória do Mastra: a conversa fica em public.conversas (de quem pergunta · Q88 A) e o histórico vai ao
         modelo em texto, sem raciocínio de outra resposta (o raciocínio assinado só volta dentro da mesma resposta)
```

- O agente não fica registrado no servidor do Mastra: as rotas `/api/agents/*` dele não cobrariam crédito nem guardariam a conversa.
- `stopWhen` para na ferramenta `responder` (sem uma chamada a mais ao modelo); esforço `medium` explícito; cache no system prompt; sem temperatura nem ferramenta forçada (o Opus 5.5 recusa as duas).
- A leitura do achado e os Insights (`server/ia/leituras.ts`) são agentes de uma ferramenta só, no job, com o contexto pronto do banco.
- Os agentes do Marketing OS seguem no roteiro dos exemplos até a fase 4b.

## Nota de implementação · 2026-10-16 · sem transporte simulado (PD-087 · PD-088 · PD-090 · ADR-003)

Com o fim dos dados de exemplo (PD-087), o transporte simulado sai: toda conversa fala com o servidor, e os agentes rodam no `Agent` do Mastra com o provedor do OpenRouter.

```
Tela     AI Elements igual: Perguntar à IA · conversa do Marketing OS · Criar dashboard
Fio      DefaultChatTransport → POST /api/empresas/:id/perguntar · /api/empresas/:id/agentes/:agente/conversar
         · /api/empresas/:id/dashboards/compor   (stream de UIMessage, v7)
Agente   new Agent({ id, instructions, tools, model: criarModelo(ia) }), um por pergunta ou conversa, fora do registro
         do Mastra (como na fase 4); criarModelo = createOpenRouter(...)(modelo do espaço) (@openrouter/ai-sdk-provider)
Catálogo os agentes do Marketing OS no servidor (`server/ia/agentes/*`), lidos pela tela em GET /api/agentes
Tools    as do Copiloto, compartilhadas com os agentes (`server/ia/ferramentas.ts`), lendo o banco com a sessão
Memória  public.conversas, de quem conversou; no Marketing OS, a barra lateral de conversas (PD-090)
Imagem   parte `file` com `anexo:<id>`; o servidor manda os bytes ao modelo (ADR-003)
Sai      ScriptedTransport (`src/lib/scripted-stream.ts`), os roteiros (`features/agents/runtime/*`,
         `features/ask-ai/runtime/*`, `features/dashboards/runtime/*`) e `mocks/agent-catalog.ts` como fonte do catálogo
```

- O modelo e a chave vêm do espaço de trabalho (`iaDaEmpresa`), não mais do Claude Opus 5.5 fixo pela Anthropic (ADR-003). Sem IA configurada, a rota responde 503 `ia_sem_configuracao` e a tela leva a Integrações › Inteligência artificial.
- A consequência prevista no início deste ADR se confirmou: os componentes da conversa (AI Elements) e o formato do stream ficaram; trocou o transporte, e o roteiro virou servidor. A tela do Marketing OS mudou pela barra de conversas (PD-090), não pela troca de transporte.
- A resposta à proposta de ação continua sendo do cartão. Confirmar registra a decisão no achado (PD-085 · PD-090), e nada é aplicado na Meta Ads.

