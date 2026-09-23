# ADR-001 — Agentes com Mastra; conversas com AI SDK + AI Elements; protótipo com transporte simulado

Status: Aceito
Data: 2026-09-23
Produto: PD-046 (Marketing OS como conversa com agentes)

## Contexto

O Marketing OS (PRD § 21) precisa de agentes especializados que consultam os dados da empresa, entregam artefatos (análise, plano, slides, peças) e propõem ações que só valem com confirmação humana. O produto ainda é **protótipo sem backend** (PD-021 · PD-036). Precisamos escolher agora o framework de agentes e o formato da conversa, para o mock não virar algo que o backend real terá de desfazer.

## Decisão

```
                 HOJE (protótipo)                         DEPOIS (backend)
Tela     React + AI Elements (src/components/ai-elements)   igual
Estado   useChat (@ai-sdk/react) · UIMessage                 igual
Fio      MockAgentTransport (ChatTransport do AI SDK)  →     DefaultChatTransport({ api: `${MASTRA}/chat/:agentId` })
Agente   respond() + tools.ts lendo o seed             →     new Agent({ id, instructions, model, tools, memory })   (@mastra/core)
Tools    TOOLS[id].execute(seed)                        →     createTool({ id, inputSchema, outputSchema, execute })
Ação     tool "propor-redistribuicao" + approval        →     createTool({ …, requireApproval: true })
Memória  localStorage por empresa (PD-036 · PD-042)     →     Memory: thread = conversa · resource = empresa
Servidor —                                              →     Mastra (Hono) + chatRoute() do @mastra/ai-sdk
```

1. **Framework de agentes: Mastra** (TypeScript). Cada agente do catálogo (`src/mocks/agent-catalog.ts`) já tem o formato de um `Agent` do Mastra: `id`, `instructions`, `tools`. As ferramentas têm os ids que viram `createTool`.
2. **UI de conversa: AI Elements** (registry da Vercel sobre shadcn/ui), instalado em `src/components/ai-elements/` como o shadcn em `src/components/ui/`. Conversation · Message · MessageResponse · Reasoning · Tool · Sources · Suggestion · Confirmation · Artifact · PromptInput · Shimmer.
3. **Contrato entre os dois: o stream de `UIMessageChunk` do AI SDK** (texto, raciocínio, `tool-input-available` / `tool-output-available`, `tool-approval-request`, `source-url`, `data-*`). O `chatRoute()` do `@mastra/ai-sdk` emite esse formato; o mock também. Trocar o mock pelo servidor é trocar a classe do transporte.
4. **No protótipo, nada de Mastra rodando**: sem servidor, sem chave de modelo, sem custo. `MockAgentTransport` (`src/features/agents/runtime/transport.ts`) roteiriza a resposta a partir do seed — todo número vem da empresa ativa, como no resto do mock.

Partes de dado próprias (`data-*`, em `runtime/types.ts`): `deliverable` (o entregável que a tela renderiza como Artifact), `suggestions` (próximos passos) e `notice` (plano, saldo, fonte ausente).

## Consequências

- A tela não muda quando o backend chegar; mudam `transport.ts`, `respond.ts` e `tools.ts` (que viram o servidor Mastra).
- `src/components/ai-elements/*` é código de registry: não editar à mão sem motivo. Edições feitas na instalação, todas para caber no stack (PD-021 · PD-023):
  - Base UI no lugar de Radix: estado aberto por `in-data-panel-open`, `TooltipTrigger render={…}`, `HoverCard` sem `openDelay` na raiz; o `@ts-expect-error` do AI SDK v6 sai (o SDK instalado é o v7).
  - Rótulos em pt-BR ("Concluído", "Pensando…", "N fontes consultadas", "Enviar").
  - `eslint.config.js` desliga para a pasta as regras do React Compiler, como já fazia para `ui/`.
- Dependências novas: `ai` · `@ai-sdk/react` · `streamdown` · `shiki` · `motion` · `use-stick-to-bottom` · `nanoid` · `@radix-ui/react-use-controllable-state`. O shiki só é usado pelo `CodeBlock` (o Tool mostra a saída como lista, não como JSON), e vale aplicar lazy-load se o bundle pesar.
- Skills para o agente de código instaladas no repositório:
  - `.claude/skills/mastra`: `npx skills add mastra-ai/skills --skill mastra --agent claude-code`. Manda verificar a API na documentação atual antes de escrever código Mastra.
  - `.claude/skills/ai-elements`: `npx skills add vercel/ai-elements`.
  - `skills-lock.json` registra a versão de cada uma.
  - Alternativa para a doc do Mastra: o servidor MCP `@mastra/mcp-docs-server`. A própria doc do Mastra recomenda a skill.
- Créditos, plano e aprovação humana são regras de produto (PD-046). No backend, o saldo vem do servidor e o débito acontece lá.

## Alternativas consideradas

- **Rodar Mastra de verdade já no protótipo** (`mastra dev` na porta 4111 + chave de modelo). Recusada por agora: exige backend, chave e custo, e o PRD ainda não fechou créditos e consumo. O ADR deixa o caminho pronto.
- **Componentes de chat do shadcn** (`message`, `bubble`, `message-scroller`). Eles suportam Base UI nativamente, mas não têm Tool · Reasoning · Confirmation · Artifact · Sources, que são o núcleo do Marketing OS. Seguimos no AI Elements e adaptamos os poucos pontos Radix (a issue vercel/ai-elements#383 acompanha a variante Base UI).
- **LangGraph / OpenAI Agents SDK**. Recusadas pela decisão do usuário (Mastra) e porque o stack é TypeScript de ponta a ponta.
