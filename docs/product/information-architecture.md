# Arquitetura de informação

Só experiência: navegação, módulos, hierarquia, relações. Sem backend.
Status: proposta derivada de PD-001..005 · itens ⚠ dependem de `open-questions.md` · 2026-09-18

## Contexto global

Toda tela opera sob `[Company ▾] [Período ▾]`. Conta e canal são filtros locais.

## Navegação primária (proposta)

```
┌────────────────────────────────────────────────────────────────┐
│ ◉ Home           Command Center + Intelligence         PD-001  │
│ ◉ Performance    Overview · Explorer · Campaigns       PD-003  │
│ ◉ Intelligence   Feed → Detail → Action                PD-004  │
│ ◉ Ask Your Data  página global (+ contextual em tudo)  PD-002  │
│ ◉ Agents         ~5 capacidades, experiência-base      PD-005  │
│ ◉ Goals          metas por company · conta · canal     PRD     │
│ ◉ Reports ⚠      gerar · agendar · enviar              Q2      │
├────────────────────────────────────────────────────────────────┤
│ ⚠ Academy · Library · Competitors · Services · Tools   Q2      │
├────────────────────────────────────────────────────────────────┤
│ ⚙ Settings       Workspace · Companies · Connections ·         │
│                  Users & Roles · Company Context · Billing     │
└────────────────────────────────────────────────────────────────┘
```

## Módulos e responsabilidades

| Módulo | Responde | Não faz |
|---|---|---|
| Home | "como estou, o que mudou, onde olhar agora" | análise profunda |
| Performance | "quanto, onde, comparado a quê" — métricas, campanhas, Explorer | interpretar sozinho (é Ask / Intelligence) |
| Intelligence | "o que precisa de atenção / onde há oportunidade" | virar lista genérica de notificações |
| Ask Your Data | "explique · aprofunde · compare" em qualquer contexto | substituir navegação |
| Agents | "produza / analise X para mim" (copy, criativo, plano, tracking) | agir sozinho nas plataformas |
| Goals | definir alvo | mostrar performance (usa Performance) |
| Reports ⚠ | empacotar e distribuir | análise nova |
| Settings | plataforma, conexões, contexto | — |

## Hierarquia de entidades (experiência)

```
Workspace
 └─ Company  (contexto · metas)
     ├─ Connections  (Meta · Google Ads · GA4 · ⚠ e-commerce)
     │    └─ Accounts / Properties
     ├─ Campaigns  (via connections)
     ├─ Goals
     ├─ Intelligence items  (alerta · insight · oportunidade)
     ├─ Agent runs
     └─ Reports ⚠
```

## Relações entre áreas

```
Home ──KPI──────────────→ Performance Overview
Home ──"needs attention"→ Intelligence Detail ──Investigate──→ Performance (filtrado) ──→ Ask (contexto)
Performance ──campanha──→ Campaign detail ──→ Ask "analisar esta campanha" · Agent
Intelligence Detail ──Action──→ Agent · Report · ajuste externo (preview → confirmação → registro)
Goals ──→ Home (● meta) · Performance (linha de meta) · Intelligence (regras)
Ask Your Data ──→ global · Performance · Intelligence Detail · Campaign · Dashboard/Report
```

## Ask Your Data — pontos de entrada (PD-002)

| Onde | Pergunta implícita |
|---|---|
| Página Ask | livre, sobre a company |
| Performance / Explorer | "sobre os dados desta visão" |
| Intelligence Detail | "explique / aprofunde este insight" |
| Campaign | "analise esta campanha" |
| Dashboard / Report | "interprete esta visualização" |

## Agents — organização (PD-005)

Experiência-base única:

```
escolher capacidade → inputs (+ contexto da company) → output → refinar → salvar / exportar
```

Taxonomia inicial proposta (Q5, pode mudar):

```
1 Copy & Communication        copy · e-mail · WhatsApp
2 Creative & Landing Analysis criativos · landing pages
3 Campaign & Media Planning   estrutura de campanha · plano de mídia
4 Content & Editorial         linha editorial · conteúdo · cadências
5 Tracking & UTM              UTMs · padronização
```
