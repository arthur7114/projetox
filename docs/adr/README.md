# Registros de decisão de arquitetura (ADR)

Decisão **técnica** (framework, runtime, integração, formato de dado). Decisão de produto fica em `docs/product/decisions.md` (PD-NNN); quando uma decisão tem os dois lados, a PD cita o ADR e vice-versa.

Formato: Status · Data · Contexto · Decisão · Consequências · Alternativas. Nunca reescrever um `Aceito`: criar um novo e marcar o antigo `Substituído por ADR-NNN`.

| # | Título | Status |
|---|---|---|
| [ADR-001](ADR-001-agentes-mastra-ai-elements.md) | Agentes com Mastra; conversas com AI SDK + AI Elements; protótipo com transporte simulado | Aceito · 2026-09-23 · o transporte simulado saiu e os agentes rodam no servidor (nota de 2026-10-16) |
| [ADR-002](ADR-002-saida-dos-dados-de-exemplo.md) | Saída dos dados de exemplo: backend, login, primeira fonte e modelo de IA | Aceito · 2026-09-24 (Q46–Q49 · PD-060) · fases 1 a 4 e a saída completa dos exemplos implementadas, falta a configuração (2026-10-16) · Q49 revista pelo ADR-003 no fornecedor e no modelo |
| [ADR-003](ADR-003-ia-pelo-openrouter.md) | IA pelo OpenRouter: provedor do AI SDK dentro do Agent do Mastra, chave por espaço e anexos no banco | Aceito · 2026-10-16 (PD-088 · PD-089) |
