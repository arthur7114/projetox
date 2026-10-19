# Jobs to be done

Status: derivado de PRODUCT.md (personas) + produto implementado · análise de usabilidade 2026-09-22
Formato: **Quando** situação · **quero** motivação · **para** resultado. **Pronto quando** = como a pessoa sabe que o job foi feito — é o critério que as jornadas (`journeys.md`) e a análise (`usability-review.md`) usam.

## Personas

```
G  Gestor(a) de growth      primária · uso diário · Início → investiga → decide → produz        PRODUCT.md
D  Dono(a) · diretoria      secundária · lê Início e Relatórios, cobra resultado               PD-006
A  Agência · multiempresa   secundária · troca de empresa, relatório por cliente               PD-006
```

## Jobs funcionais

| # | Job | Persona | Pronto quando | Onde | Hoje |
|---|---|---|---|---|---|
| T1 | **Saber como estou.** Quando abro o produto de manhã, quero saber em segundos se estou no ritmo das metas e o que mudou, para decidir onde pôr a atenção. | G · D | responde em < 30 s sem clicar; número e status batem com Metas e com os achados | Início (visões) | ✓ (U14 · PD-038) |
| T2 | **Saber o que precisa de mim.** Quando algo sai do esperado, quero ser avisado com a evidência, para agir antes que custe dinheiro. | G | o aviso chega sem eu procurar e diz regra · número · fonte | Início › Insights · Achados · Relatórios (resumo da IA) · 🔔 | ✓ (U11 · PD-037) |
| T3 | **Entender por quê.** Quando uma métrica mexe, quero achar onde (campanha · conjunto · produto · etapa do funil) e uma explicação provável, para escolher a correção certa. | G | da detecção ao nível que explica em ≤ 3 cliques; a IA fala da entidade que estou vendo | Achado · Explorers · detalhes · Perguntar à IA | ✓ (U1 · U8 resolvidos) |
| T4 | **Decidir com segurança.** Quando sei o que mudar, quero deixar registrado o que fiz e como saber se funcionou, para não errar caro e poder justificar. | G | decisão com texto, data e critério; na data, a regra confere o critério e o achado volta ou se resolve (PD-098: sem prévia de impacto na V1) | Achado › Registrar decisão · Em acompanhamento | ✓ verificação na data no banco (L-010) |
| T5 | **Saber se funcionou.** Depois de decidir, quero saber o que vai contar como sucesso e quando, para manter, rever ou escalar. | G · D | cada decisão mostra critério e data até ser resolvida | Em acompanhamento (Início · Achados · Achado) | ✓ critério · guardado no navegador (PD-036) · ⚠ a data não chega no protótipo |
| T6 | **Produzir o que falta.** Quando a correção pede um artefato (criativo · texto · análise de página · UTM), quero que saia com meus dados, para não começar do zero. | G | o agente abre com a entidade e o motivo; o resultado volta ao achado | Marketing OS · execução | ✓ (U6) |
| T7 | **Prestar contas.** Quando preciso reportar, quero um relatório com números, o que mudou e o que decidimos, para não montar slide. | G · D · A | cita a fila real e as decisões; sai no escopo de onde nasceu | Relatórios | ✓ (U12 · U13) · envio/PDF com o backend |
| T8 | **Delegar a vigilância.** Quero que a IA leia os dados numa frequência e me entregue a leitura, para não depender de lembrar de perguntar. | G · D | a entrega abre e diz o que leu, em que fonte e período | Relatórios › resumo da IA (PD-066) | ✓ (U10) |
| T9 | **Definir o que é sucesso.** Quero dizer quais números importam e onde está o limite, para o produto julgar como eu julgaria. | G | meta criada muda Início, faixas e regras na hora | Metas | ✓ |
| T10 | **Confiar nos dados.** Quero saber se as fontes estão atualizadas, para não decidir sobre número velho. | G · A | fonte fora do ar ou em primeira sincronização aparece onde o número aparece — e só lá; conectar escolhe a conta certa | Integrações · lacunas nas telas | ✓ (U9 · U18 · PD-043) |
| T11 | **Aprender aplicando.** Quando esbarro num problema que não domino, quero o conteúdo e o modelo certo, para resolver e aprender. | G | do problema ao playbook e ao agente sem sair do contexto | Formações · Processos → Agente | ✓ formação → aula → certificado (U16 · PD-035) · documentos para baixar (PD-072) |
| T12 | **Gerir vários clientes.** Quero trocar de empresa sem perder contexto, para atender cada cliente. | A | trocar a empresa troca todos os números | seletor Empresa com resumo → mesmo módulo | ✓ duas empresas, uma sem loja (U17 · PD-040..042) |
| T13 | **Controlar o gasto com IA.** Quero saber quanto crédito sobra, quem gastou e quanto custa antes de executar, para não ficar sem IA no meio do mês. | A · G | o custo aparece antes de cada execução; saldo baixo avisa na tela e no sino; sem saldo, a compra está a um clique | Configurações › Créditos de IA · notas de saldo · 🔔 | ✓ saldo da conta, consumo, histórico e compra (PD-057) |

## Jobs emocionais e sociais

```
Controle        "nada muda na plataforma sem eu saber"       → prévia honesta · registro sem execução (PD-031 · PD-034)
Não ser enganado "a IA não inventa, e diz quando é hipótese"  → DADO · INTERPRETAÇÃO · HIPÓTESE (PD-016) · resposta da entidade certa
Parecer competente "chego na reunião com o que decidimos"    → relatório com decisões e próximas ações
Tranquilidade    "o que eu decidi não se perde"               → Em acompanhamento · guardado no navegador (PD-036)
```

## Job → jornada → telas

```
T1 ─────────────── J1 Rotina da manhã        Início
T2 T3 T4 T5 ────── J2 Detectar → decidir → verificar   Início · Achados · Achado · prévia · Acompanhamento
T3 ─────────────── J3 Mídia × loja           E-commerce · Produto · Campanha · Perguntar à IA
T9 T10 ─────────── J4 Primeiro valor         Configuração inicial · Integrações · Metas
T6 ─────────────── J5 Produzir               Achado · Campanha · Produto → Agente → Achado
T7 ─────────────── J6 Prestar contas         Campanha · Produto · Achado → Relatórios
T8 ─────────────── J7 Delegar a vigilância   Relatórios › resumo da IA → resultado
T11 ────────────── J8 Aprender e aplicar     Formações → Formação → Aula · Processos → Agente
T12 ────────────── J9 Gerir vários clientes  [Empresa ▾] com resumo → mesmo módulo na outra empresa
T13 ────────────── J10 Consumo de créditos   Marketing OS · Plano · 🔔 → Configurações › Créditos de IA
```
