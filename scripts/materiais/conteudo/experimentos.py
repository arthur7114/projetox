from conteudo.comum import BRISA, BRISA_CONTEXTO, momentos

DOC = {
    "id": "experimentos",
    "arquivo": "playbook-experimentos.pdf",
    "tipo": "Playbook",
    "area": "Growth",
    "titulo": "Construção de experimentos",
    "pergunta": "Como testar uma mudança e decidir pelo resultado, não pela opinião?",
    "meta": [("Tempo", "Duas a quatro semanas por teste"), ("Para quem", "Quem decide o que muda na mídia ou na página"), ("No fim você tem", "Uma decisão tomada pelo número e registrada")],
    "resumo": "Experimento é o jeito de trocar o \"eu acho\" por um número. Você muda uma coisa só, deixa as duas versões rodarem ao mesmo tempo até ter volume e decide pela métrica que escolheu antes de começar.",
    "porque": [
        "Toda empresa que anuncia conhece esta reunião: alguém acha que o vídeo novo é melhor, outra pessoa jura que o problema é o preço, e a sócia gosta mais da página azul. Ganha quem fala mais alto, a mudança vai para a conta inteira e, um mês depois, ninguém sabe dizer se ela ajudou ou atrapalhou, porque no mesmo mês teve feriado, verba nova e concorrente em promoção.",
        "Este playbook dá ao time um rito simples: uma fila de ideias com nota, uma hipótese escrita, uma variável por vez, volume combinado e leitura na data marcada. Não precisa de estatística avançada. Precisa de disciplina para não mexer no meio e de honestidade para aceitar quando a ideia preferida perde. Em três meses, o time tem um registro do que funciona com o seu cliente.",
    ],
    "fluxo": ["Priorizar pelo ICE", "Escrever a hipótese", "Escolher as métricas", "Desenhar o teste", "Rodar sem mexer", "Decidir e registrar"],
    "momento": {
        "titulo": "Toda conta testa, o volume decide o tipo de teste",
        "texto": "Serve para qualquer empresa com uma decisão a tomar. O que muda com o tamanho é o volume, e o volume decide que teste dá para ler em poucas semanas.",
        "estagios": momentos(
            {
                "comecando": "Um teste por mês, no que mais pesa: o criativo principal ou o título da página. Com pouco volume, teste diferenças grandes, nunca detalhe.",
                "crescendo": "É onde mais rende: volume para ler um teste em duas ou três semanas e muitas ideias disputando a vez. A nota ICE organiza a fila.",
                "estruturado": "Uma pessoa cuida da fila e do registro. Cada frente roda os seus testes com a mesma régua, e o que vence numa vira teste nas outras.",
            },
            destaque=("crescendo",),
        ),
        "sinais": [
            "A mesma discussão volta toda semana e ninguém tem um número para encerrá-la.",
            "Mudanças vão para a conta inteira sem comparação com o que existia antes.",
            "Ninguém lembra o que foi testado no trimestre passado, nem o resultado.",
            "Um teste foi declarado vencedor depois de três dias e meia dúzia de vendas.",
        ],
    },
    "secoes_antes_passos": [
        {
            "eyebrow": "Antes de começar",
            "titulo": "O que é, e o que não é, um teste",
            "intro": "Teste é comparar versões **ao mesmo tempo**, para o **mesmo público**, com uma única diferença entre elas. Só assim a diferença no resultado pode ser atribuída à mudança, e não ao calendário.",
            "min_mm": 70,
            "blocos": [
                {
                    "tipo": "estagios",
                    "estagios": [
                        {"tag": "Comece por aqui", "nome": "Teste A/B", "sinal": "Duas versões no ar ao mesmo tempo, metade do público para cada. A atual (A) contra a nova (B).", "uso": "É o formato padrão: o mais rápido de ler e o mais difícil de ler errado.", "destaque": True},
                        {"etapa": "Com volume", "nome": "Teste A/B/C", "sinal": "Três versões, um terço do público cada. Compara duas ideias contra a atual de uma vez.", "uso": "Cada versão recebe menos gente, então o teste leva cerca de 50% mais tempo para o mesmo volume."},
                        {"etapa": "Não é teste", "nome": "Antes e depois", "sinal": "Comparar o mês passado com este, depois de mudar alguma coisa.", "uso": "Mistura a mudança com tudo o que mudou junto: data, verba, concorrente. Serve para levantar hipótese, não para decidir."},
                    ],
                },
            ],
        }
    ],
    "passos_titulo": "Seis etapas, do palpite à decisão",
    "passos_intro": "Faça na ordem. As três primeiras acontecem antes de qualquer peça ir ao ar, e é nelas que a maior parte dos testes se perde.",
    "passos": [
        {
            "titulo": "Priorizar a fila pelo ICE",
            "oque": "Ideia de teste não falta, falta ordem. Junte as ideias numa lista única e dê três notas de 1 a 10 a cada uma. A fila decide o próximo teste, não quem pediu por último.",
            "como": [
                "Liste as ideias do time, dos avisos do Início e das reclamações de clientes, uma por linha.",
                "Dê a nota de **impacto** (quanto mexe na meta se der certo), de **confiança** (quanta evidência você já tem) e de **facilidade** (quanto custa pôr no ar).",
                "Calcule a média das três e ordene. No empate, a mais fácil roda primeiro.",
            ],
            "pronto": "existe uma lista ordenada e o primeiro item tem um dono.",
            "dica": "Use uma régua para ninguém dar 8 à própria ideia. Impacto 8 a 10: mexe direto na meta do mês. Confiança 8 a 10: já funcionou nesta conta ou há dado claro; palpite fica em 3. Facilidade 8 a 10: uma pessoa põe no ar em um dia, sem desenvolvedor. Dê as notas em dupla, sem conversar, e discuta onde a diferença passar de 3 pontos.",
            "plataforma": "o agente Planejador de Growth, em Agentes, lê as metas e os avisos abertos e devolve a lista de hipóteses com a nota ICE de cada uma.",
        },
        {
            "titulo": "Escrever a hipótese",
            "oque": "A hipótese é uma frase com três partes: **se mudarmos X, Y acontece, porque Z**. O X é a mudança, o Y é a métrica com o tamanho esperado e o Z é o motivo. Sem o porquê, o resultado não ensina nada, ganhando ou perdendo.",
            "como": [
                "Escreva um X concreto: \"trocar o carrossel de estúdio por vídeo de provador\", e não \"melhorar o criativo\".",
                "Diga quanto espera no Y: \"o custo por compra cai de R$ 56 para perto de R$ 45\". Ter um número obriga a pensar se o esforço vale.",
                "No Z, ponha o que você sabe do cliente: uma reclamação frequente, um dado do funil, uma pergunta que chega todo dia no WhatsApp.",
            ],
            "pronto": "a hipótese cabe em uma frase e qualquer pessoa do time entende o que vai mudar e por quê.",
            "atencao": "\"Testar se o vídeo funciona\" não é hipótese. Sem o número esperado, qualquer resultado parece bom e o teste nunca termina.",
        },
        {
            "titulo": "Escolher as métricas",
            "oque": "Duas métricas, escolhidas antes de o teste começar. A de **sucesso** decide quem ganha. A de **proteção** é o que não pode piorar, quase sempre um limite de CPA. Um cupom de 20% sobe a conversão e pode afundar a margem: a métrica de proteção pega isso a tempo.",
            "como": [
                "Escolha como métrica de sucesso a mais perto da mudança: taxa de conversão para teste de página, custo por compra (ou por lead) para teste de criativo.",
                "Defina o limite de proteção em número: CPA até R$ 62, ticket médio acima de R$ 170. Se a de sucesso já é o CPA, proteja o que vem depois da venda: ticket, devolução ou qualidade do lead.",
            ],
            "pronto": "as duas métricas e o limite estão escritos e ninguém pode trocá-los depois do resultado.",
        },
        {
            "titulo": "Desenhar o teste",
            "oque": "Mude uma coisa só e rode as versões ao mesmo tempo, para o mesmo público, com a verba dividida igual. Se o vídeo e o texto mudam juntos, você não sabe qual dos dois funcionou. Se A roda em março e B em abril, o feriado, o salário e o concorrente entram na conta.",
            "como": [
                "Mantenha oferta, público, verba e página iguais nas versões. Só muda o que a hipótese pede.",
                "Na Meta Ads, use o Teste A/B do Gerenciador; no Google Ads, os Experimentos; na página, uma ferramenta de teste ou duas páginas com a verba dividida igual.",
                "Fique no A/B. Use A/B/C só quando a conta tiver volume para três versões.",
                "Calcule a duração com a regra de volume da seção 4 e marque na agenda a data da leitura.",
            ],
            "pronto": "o teste tem uma variável, as versões sobem juntas, a verba está dividida e a data de leitura está marcada.",
            "plataforma": "o dashboard Desempenho, em Inteligência › Dashboards, mostra quantas conversões por semana a campanha faz, o número que define a duração.",
        },
        {
            "titulo": "Rodar sem mexer",
            "oque": "Durante o teste, a regra é não tocar: nem verba, nem público, nem texto. Cada edição reinicia o aprendizado da plataforma e mistura o efeito da mudança com o efeito da edição.",
            "como": [
                "Olhe uma vez por semana, só para ver se as duas versões entregam. Interrompa antes da data apenas se a proteção estourar (por exemplo, CPA 30% acima do limite por três dias).",
                "Anote no registro tudo o que aconteceu de fora: promoção do concorrente, site fora do ar, data comercial.",
            ],
            "pronto": "o teste chegou ao volume e à data combinados sem nenhuma edição no meio.",
            "atencao": "Nos primeiros dias a diferença sobe e desce muito. Quem para no dia em que a versão preferida está na frente decide pela sorte e chama isso de dado.",
        },
        {
            "titulo": "Decidir e registrar",
            "oque": "Na data marcada, compare as versões na métrica de sucesso, confira a de proteção e escreva a decisão. Teste sem decisão escrita é teste perdido: daqui a três meses alguém vai propor a mesma ideia.",
            "como": [
                "Leia a diferença com a régua da seção 4: abaixo de 10% é empate, acima de 20% é decisão.",
                "Com a proteção dentro do limite, a vencedora vira o padrão. No empate, fique com a versão mais barata de manter.",
                "Registre o resultado, a decisão e o que o teste ensinou sobre o cliente, mesmo quando a hipótese perdeu.",
            ],
            "pronto": "a vencedora está aplicada (ou o empate declarado) e o registro tem a lição em uma frase.",
            "plataforma": "leve o resultado para a reunião de resultados da semana; o relatório semanal de Inteligência › Relatórios mostra as duas versões lado a lado.",
        },
    ],
    "secoes_depois_passos": [
        {
            "eyebrow": "Volume mínimo",
            "titulo": "Quanto tempo o teste precisa rodar",
            "intro": "A regra prática: **pelo menos 100 conversões por versão e pelo menos duas semanas inteiras**. O que vier por último encerra o teste. Não é estatística avançada, é o mínimo para a sorte não decidir por você.",
            "min_mm": 60,
            "blocos": [
                {
                    "tipo": "colunas",
                    "colunas": [
                        {"titulo": "Por que 100 conversões", "texto": "Com 20 vendas de cada lado, cinco a mais parecem 25% de melhora e podem ser só um dia bom. Com 100 de cada lado, a sorte ainda mexe, mas pouco: acima de 20% a diferença já diz alguma coisa."},
                        {"titulo": "Por que semanas inteiras", "texto": "Segunda não compra como sábado, e o dia do salário não se parece com o dia 20. Semanas inteiras põem as versões nos mesmos dias, e duas delas diluem uma semana atípica."},
                    ],
                },
                {
                    "tipo": "tabela",
                    "titulo": "Quanto tempo o seu teste leva",
                    "cabecalho": ["Conversões por semana na campanha", "Versões", "Por versão, por semana", "Semanas até 100", "Duração do teste"],
                    "linhas": [
                        ["400", "A/B", "200", "0,5", "2 semanas (o mínimo)"],
                        ["120", "A/B", "60", "1,7", "2 semanas"],
                        ["120", "A/B/C", "40", "2,5", "3 semanas"],
                        ["60", "A/B", "30", "3,3", "4 semanas"],
                        ["20", "A/B", "10", "10", "Longo demais: veja a nota"],
                    ],
                    "larguras": [2.2, 1, 1.5, 1.4, 2.4],
                    "numericas": (0, 2, 3),
                },
                {
                    "tipo": "tabela",
                    "titulo": "Como ler a diferença, com o volume mínimo",
                    "cabecalho": ["Diferença na métrica de sucesso", "Leitura", "O que fazer"],
                    "linhas": [
                        ["Menos de 10%", "Empate", "Fique com a versão mais barata de manter e passe para o próximo teste da fila."],
                        ["De 10% a 20%", "Sinal fraco", "Estenda uma semana inteira. Se continuar no meio, trate como empate."],
                        ["Mais de 20%", "Decisão", "Com a proteção dentro do limite, a vencedora vira o padrão."],
                    ],
                    "larguras": [1.8, 1.1, 4.4],
                },
                {"tipo": "nota", "titulo": "Pouco volume?", "texto": "Se 100 conversões por versão levariam mais de quatro semanas, mude o teste, não a regra: meça uma etapa mais perto do clique (carrinho, clique no WhatsApp, início do formulário) ou teste uma mudança grande, como oferta, ângulo do criativo ou página nova. A cor do botão fica para quando houver volume.", "tom": "atencao"},
            ],
        },
    ],
    "exemplo": {
        "titulo": "O vídeo de provador da Loja Brisa",
        "empresa": BRISA,
        "contexto": BRISA_CONTEXTO,
        "historia": [
            "Em setembro, a Brisa tinha cinco ideias na mesa e uma discussão de um mês: a sócia queria baixar o frete grátis de R$ 299 para R$ 199, a analista de mídia queria trocar as fotos de estúdio por vídeos de clientes provando as peças. A meta: vender mais no público frio da Meta sem subir o custo por compra, de R$ 56.",
            "Com as notas ICE na mesa, o vídeo de provador ficou em primeiro: impacto alto, confiança apoiada nos comentários (\"como fica em quem não é modelo?\") e facilidade alta, porque três clientes já tinham mandado vídeos. A hipótese: **se trocarmos o carrossel de estúdio por um vídeo de provador, o custo por compra no público frio cai de R$ 56 para perto de R$ 45, porque a cliente vê o caimento num corpo parecido com o dela.** Proteção: ticket médio acima de R$ 170.",
            "O público frio faz cerca de 55 compras por semana. Divididas em duas versões, são menos de 30 por semana para cada uma: o teste precisava de quatro semanas, com R$ 200 por dia para cada versão. No terceiro dia, o carrossel estava na frente (15 compras a R$ 40 contra 9 a R$ 67) e a sócia quis encerrar. O teste seguiu até o dia 28, como combinado.",
        ],
        "tabelas": [
            {
                "titulo": "A fila de ideias, com a nota ICE",
                "cabecalho": ["Ideia", "Impacto", "Confiança", "Facilidade", "ICE"],
                "linhas": [
                    ["Vídeo de provador no lugar da foto de estúdio", "8", "7", "8", "7,7"],
                    ["Tabela de medidas acima do botão de compra", "6", "6", "9", "7,0"],
                    ["Frete grátis a partir de R$ 199 (hoje R$ 299)", "9", "6", "4", "6,3"],
                    ["Cupom de 10% na primeira compra", "6", "5", "7", "6,0"],
                    ["Checkout em uma página só", "8", "5", "2", "5,0"],
                ],
                "larguras": [4, 1, 1.1, 1.1, 0.8],
                "numericas": (1, 2, 3, 4),
                "nota": "ICE = média das três notas. O frete grátis tinha o maior impacto, mas pedia aprovação e mexia na margem: ficou para depois.",
            },
            {
                "titulo": "Resultado depois de 28 dias, público frio na Meta",
                "cabecalho": ["Versão", "Investimento (R$)", "Compras", "Custo por compra (R$)", "Ticket médio (R$)", "ROAS"],
                "linhas": [
                    ["A · Carrossel de estúdio", "5.600", "100", "56,00", "186", "3,3"],
                    ["B · Vídeo de provador", "5.600", "126", "44,44", "179", "4,0"],
                    ["Diferença de B", "igual", "+26%", "-21%", "-4%", "+21%"],
                ],
                "larguras": [2.6, 1.5, 1, 1.6, 1.5, 0.8],
                "numericas": (1, 2, 3, 4, 5),
                "total": True,
                "nota": "As duas versões chegaram a 100 compras e ficaram quatro semanas inteiras no ar. A diferença no custo passou de 20% e o ticket ficou acima do limite de R$ 170: decisão, não empate.",
            },
        ],
        "numeros": [("-21%", "no custo por compra do público frio"), ("+26%", "compras com a mesma verba"), ("28 dias", "até as duas versões chegarem a 100 compras")],
        "desfecho": "O vídeo de provador virou o padrão do público frio e o carrossel saiu no dia 29. A tabela de medidas, segunda da fila, entrou no ar no dia seguinte. No registro ficou também a lição (\"a cliente quer ver a peça num corpo real\") e uma dúvida para um teste futuro: se o vídeo também ganha no remarketing.",
    },
    "checklist_intro": "Use em cada teste. Item em branco antes de subir é motivo para segurar o teste mais um dia.",
    "checklist": [
        {"titulo": "Antes de subir", "itens": ["Ideia escolhida pela nota ICE", "Hipótese em uma frase, com o número esperado", "Métrica de sucesso e limite de proteção escritos"]},
        {"titulo": "Desenho", "itens": ["Uma variável só entre as versões", "Versões no ar ao mesmo tempo, verba dividida igual", "Volume mínimo e data de leitura na agenda"]},
        {"titulo": "Durante", "itens": ["Nenhuma edição de verba, público ou texto", "Proteção conferida uma vez por semana", "Acontecimentos de fora anotados no registro"]},
        {"titulo": "Depois", "itens": ["Resultado lido na data combinada", "Vencedora aplicada ou empate declarado", "Lição registrada em uma frase", "Próximo teste da fila com dono"]},
    ],
    "erros": [
        {"erro": "Mudar várias coisas ao mesmo tempo", "porque": "A versão nova ganha e ninguém sabe se foi o vídeo, o texto ou a oferta. O aprendizado não se repete.", "faca": "Uma variável por teste. Se a mudança é grande (página nova), aceite que o teste diz se ela ganha, não o porquê."},
        {"erro": "Encerrar o teste no terceiro dia", "porque": "No começo a diferença oscila muito. Parar quando a preferida está na frente é escolher pela sorte.", "faca": "Combine a data e o volume antes de subir e leia o resultado só nessa data."},
        {"erro": "Escolher a métrica depois do resultado", "porque": "Sempre existe alguma métrica em que a versão preferida ganha.", "faca": "Escreva a métrica de sucesso e o limite de proteção antes de subir as versões."},
        {"erro": "Testar detalhe com pouco volume", "porque": "A cor do botão numa página com 30 vendas por semana leva meses para mostrar alguma diferença.", "faca": "Com pouco volume, teste mudanças grandes ou meça uma etapa mais perto do clique."},
        {"erro": "Não registrar o teste que perdeu", "porque": "Seis meses depois alguém propõe a mesma ideia, e o time paga de novo para aprender a mesma coisa.", "faca": "Registre todo teste com a lição em uma frase e consulte o registro antes de montar a fila."},
    ],
    "secoes_fim": [
        {
            "eyebrow": "Modelo para copiar",
            "titulo": "Registro de experimento",
            "intro": "Uma ficha por teste, guardada num lugar só (uma pasta, uma planilha, um documento compartilhado). Preencha a parte de cima antes de subir as versões e a de baixo na data da leitura.",
            "min_mm": 100,
            "blocos": [
                {
                    "tipo": "copiar",
                    "titulo": "Copie para o seu documento",
                    "linhas": [
                        "**Experimento nº:** ____    **Dono:** ____________    **Início:** __/__    **Leitura:** __/__",
                        "**Ideia e nota ICE:** ______________________ (impacto __, confiança __, facilidade __)",
                        "**Hipótese:** se mudarmos ______________, ______________ acontece, porque ______________.",
                        "",
                        "**Versão A (atual):** ______________________    **Versão B (nova):** ______________________",
                        "**Onde roda:** campanha, conjunto ou página, e o público ____________________",
                        "**Métrica de sucesso e resultado esperado:** ____________________",
                        "**Métrica de proteção e limite:** ____________________",
                        "**Volume mínimo:** ____ conversões por versão e ____ semanas inteiras",
                        "",
                        "**O que aconteceu de fora durante o teste:** ____________________",
                        "**Resultado:** A ________    B ________    Diferença ______%    **Proteção no limite?** ______",
                        "**Decisão** (aplicar B, manter A ou estender): ____________________",
                        "**O que aprendemos sobre o cliente, em uma frase:** ____________________",
                        "**Próximo teste que esta lição sugere:** ____________________",
                    ],
                },
            ],
        }
    ],
    "plataforma": [
        {"onde": "Agentes", "oque": "O Planejador de Growth monta a fila com a nota ICE e detalha o primeiro teste. O Gerador de variações criativas varia o anúncio vencedor uma variável por vez. O Analista de funil sugere o que testar na página e roda com o GA4 conectado."},
        {"onde": "Inteligência › Dashboards", "oque": "O dashboard Desempenho compara as versões por campanha ou anúncio, com investimento, conversões, custo e ROAS, e mostra quantas conversões por semana a conta faz."},
        {"onde": "Inteligência › Metas", "oque": "A meta fora do ritmo diz onde o teste pesa mais: ideia que mexe nela ganha nota alta de impacto. Crie as metas conversando com a IA ou aceitando as recomendações."},
        {"onde": "Inteligência › Relatórios", "oque": "Peça à IA o relatório semanal com as versões em teste lado a lado e receba por e-mail na véspera da reunião de resultados."},
    ],
    "plataforma_fecho": "Com a Meta Ads conectada em Administração › Integrações, o resultado de cada versão aparece no Desempenho todo dia, sem exportar planilha.",
    "relacionados": ["a3", "a4", "revisao-funil", "analise-performance", "reuniao-resultados"],
}
