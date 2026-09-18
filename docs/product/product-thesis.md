# Tese de produto

Status: derivada do PRD · ICP decidido (PD-006) · 2026-09-18

## Problema

PMEs com operação digital têm dados espalhados (mídia, analytics, loja, planilhas) e nenhuma camada que os transforme em decisão. Falta tempo, time analítico, conhecimento e capacidade especializada.

O problema não é falta de dados. É transformar dados fragmentados em decisões e ação.

## ICP

```
Prioritário   PMEs com aquisição digital + loja online: e-commerce / varejo digital,
              marcas D2C, SaaS e B2B que investem em mídia paga
              dados: Growth (Meta · Google Ads · GA4) + Commerce (Shopify · Nuvemshop)   PD-006
Secundário    agências, consultorias, gestores multi-empresa / multi-conta
Futuro        PMEs industriais (ERP · estoque · demanda) — vertical / extensão, não orienta a base
```

UX prioriza simplicidade PME; arquitetura suporta múltiplas empresas, usuários e contas.

## Proposta de valor

```
Conhecimento + Dados + IA + Ferramentas + Especialistas
→ entender o que a mídia trouxe, o que a loja converteu, o que mudou, onde agir — e agir
```

Diferencial é a combinação, não uma feature isolada. Não é "plataforma de cursos", "dashboard", "ferramenta de tráfego" nem "conjunto de agentes".

## Princípios

1. **Modular** — sem jornada única obrigatória; entrada direta em Academy, Library, Performance, Agent, Report; módulos funcionam sozinhos e se conectam quando faz sentido.
2. **Simplicidade PME** — poucas telas, linguagem de negócio, visões prontas, onboarding progressivo.
3. **IA como apoio à decisão** — padrão DADO · INTERPRETAÇÃO · HIPÓTESE · RECOMENDAÇÃO em toda leitura (PD-016). Nunca hipótese como causa confirmada.
4. **Detecção determinística, interpretação por IA** — regras detectam; IA explica e recomenda com evidência (PD-008).
5. **Rastreabilidade** — toda análise mostra fonte, conta, período, métrica.
6. **Nada executa sozinho** — recomendação → preview → confirmação → execução → registro.
7. **IA em contexto** — a pergunta é feita onde ela surge; Ask AI é ação global, não destino (PD-002 · PD-012).
8. **Opera acima dos sistemas** — não substitui ads, analytics, loja, ERP.

## Modelo mental

```
                 Company  (contexto · metas · conexões Growth + Commerce)
                          ↓ dados
   ┌──────────────────────────────────────────────────┐
   │  Home = Command Center + Intelligence   (PD-001)  │
   └──────────────────────────────────────────────────┘
      ↓ ver                 ↓ atenção              ↓ agir
   Performance · Commerce → Intelligence  ──→  Action (Agents · ajuste com preview · Report)
        ↑                        ↑
        └──── Ask AI (transversal) ─┘   em qualquer tela, com o contexto da tela (PD-002 · PD-012)

   Entradas diretas   Academy · Library · Agents · Reports        (PD-007)
   Secundário         Competitors · Services · Tools              (fora da nav primária)
```

Uma frase: **command center de growth e loja que mostra o que mudou e ajuda a agir.**
