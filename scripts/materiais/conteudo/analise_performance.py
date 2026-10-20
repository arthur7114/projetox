"""Análise de performance: ler a semana com o mesmo critério e sair com uma decisão para cada campanha fora da meta."""

from conteudo.comum import VITTA, VITTA_CONTEXTO, momentos

DOC = {
    "id": "analise-performance",
    "arquivo": "playbook-analise-performance.pdf",
    "tipo": "Playbook",
    "area": "Análise",
    "titulo": "Análise de performance",
    "pergunta": "Como ler a semana e decidir o que fazer com cada campanha?",
    "meta": [("Tempo", "Duas horas por semana, antes da reunião"), ("Para quem", "Quem opera a mídia e quem leva os números à reunião"), ("No fim você tem", "Uma decisão escrita para cada campanha fora da meta")],
    "resumo": "Analisar a semana é responder, campanha por campanha, o que fazer até a próxima leitura. Quem lê sem um critério fixo reage ao número mais assustador do dia e mexe justamente no que estava funcionando.",
    "porque": [
        "Segunda, nove da manhã: o CPA da conta subiu 25% na semana. O impulso é pausar a campanha mais cara, trocar todos os criativos e cortar a verba. Duas semanas depois ninguém sabe qual dessas mudanças ajudou, a melhor campanha voltou para o aprendizado e a que foi pausada era a única trazendo cliente novo.",
        "Este playbook dá à leitura um roteiro fixo: confirmar que o dado está certo, comparar com a meta pelo ritmo, descobrir se o problema está antes ou depois do clique, seguir a árvore do CPA até a causa provável e escrever uma decisão por campanha. Leva duas horas e faz a reunião de resultados terminar com decisões, não com opiniões.",
    ],
    "momento": {
        "titulo": "Toda semana, no mesmo dia",
        "texto": "A análise é um ritual, não uma reação. Faça sempre no mesmo dia, com a semana fechada, e use o mesmo roteiro quando um achado de custo aparecer no Início no meio da semana.",
        "estagios": momentos(
            {
                "comecando": "Meia hora por semana basta: as três ou quatro campanhas da conta, a meta do mês e uma decisão para cada uma.",
                "crescendo": "Aqui o método mais rende: muitas campanhas, verba que já dói errar e um time que precisa ler tudo com a mesma régua.",
                "estruturado": "Cada frente faz a sua leitura com este roteiro, e a gerência junta as decisões na reunião de resultados.",
            },
            destaque=("crescendo",),
        ),
        "sinais": [
            "A reunião de resultados termina sem decisão, ou com decisões que ninguém anota.",
            "Campanhas são pausadas e reativadas na mesma semana.",
            "Cada pessoa do time traz um número diferente para a mesma campanha.",
            "O CPA sobe e a primeira reação é sempre trocar o criativo.",
        ],
    },
    "passos_titulo": "Seis etapas, em duas horas",
    "passos_intro": "As três primeiras dizem se existe problema e onde. A quarta diz o porquê. As duas últimas transformam a leitura em ação e deixam a próxima semana mais curta.",
    "fluxo": ["Conferir os dados", "Ler o ritmo", "Leilão ou página", "Seguir a árvore", "Decidir por campanha", "Registrar a decisão"],
    "passos": [
        {
            "titulo": "Conferir os dados",
            "oque": "Antes de interpretar qualquer número, confirme que ele está completo e que os dois períodos são comparáveis. Leitura feita com o dado parado no sábado vira decisão errada na segunda.",
            "como": [
                "Confira se a fonte sincronizou até o último dia do período.",
                "Compare semana fechada com semana fechada, de segunda a domingo. Sete dias contra sete dias, nunca a semana contra o mês.",
                "Marque o que muda o período: feriado, data comercial, campanha nova, site fora do ar, promoção.",
                "Compare os resultados da plataforma com os reais (pedidos na loja, leads no CRM, conversas na recepção). Mais de 20% de diferença muda a leitura inteira.",
            ],
            "pronto": "você confia nos números e sabe o que de diferente aconteceu na semana.",
            "dica": "Leia sempre no mesmo dia e com o mesmo período. Segunda de manhã, semana fechada: é a régua fixa que deixa uma semana comparável com a outra.",
            "plataforma": "Administração › Integrações mostra até que dia a Meta Ads está sincronizada.",
        },
        {
            "titulo": "Ler a meta pelo ritmo",
            "oque": "Meta que acumula (receita, vendas, leads) se lê pelo ritmo: quanto já deveria ter até hoje. Meta de custo (CPA, ROAS) se lê pela distância do teto. Comparar o acumulado de dia 12 com a meta do mês inteiro assusta sem motivo.",
            "como": [
                "Ritmo esperado = meta do mês × dias passados ÷ dias do mês. Com meta de 600 leads, no dia 12 de um mês de 30 você deveria ter 240. Com 204, está em 85% do ritmo.",
                "Para custo, compare o CPA (ou o CPL) da semana com o máximo combinado no plano do mês.",
                "Combine a tolerância: até 10% acima do teto por uma semana é ruído; 20% acima, ou duas semanas seguidas, é sinal.",
            ],
            "pronto": "cada meta tem uma etiqueta (no ritmo, atrás ou à frente) e cada campanha acima do teto está marcada.",
            "plataforma": "Inteligência › Metas mostra o ritmo de cada meta, e o Início avisa quando uma delas sai do caminho.",
        },
        {
            "titulo": "Separar leilão de página",
            "oque": "O CPA é feito de três números. Dois acontecem antes do clique, no leilão: o CPM (quanto custa aparecer) e o CTR (quantos clicam). O terceiro acontece depois, na página ou no atendimento: a taxa de conversão.",
            "como": [
                "Para cada campanha fora da meta, compare CPM, CTR e taxa de conversão (resultados divididos por cliques no link) com a semana anterior.",
                "Marque o que mudou mais de 15%: é ali que mora o problema.",
            ],
            "pronto": "para cada campanha fora da meta, você sabe se o problema está antes ou depois do clique.",
            "plataforma": "no dashboard Desempenho, em Inteligência › Dashboards, a visão Mídia mostra o que acontece antes do clique (CPM, CTR, CPC) e a visão Aquisição, do clique ao resultado.",
        },
        {
            "titulo": "Seguir a árvore do CPA",
            "oque": "Com o lado definido, a árvore da seção 03 leva à causa provável: CPM mais caro aponta para o leilão, CTR em queda para o criativo, conversão em queda para a página, a oferta ou a medição.",
            "como": [
                "Escreva a hipótese de causa numa frase por campanha, com o número que a sustenta. Exemplo: \"CTR caiu 31% com frequência de 4,1: criativo cansado\".",
                "Quando os três números mudam juntos, a causa costuma ser uma edição na campanha: público, objetivo ou posicionamento.",
                "Se a conversão caiu em todas as campanhas ao mesmo tempo, o problema não é da mídia: siga a Revisão do funil.",
            ],
            "pronto": "cada campanha fora da meta tem uma causa provável escrita, com o número ao lado.",
            "plataforma": "o Analista de criativos, em Agentes, compara CTR e custo de cada anúncio da campanha e diz qual renovar primeiro.",
        },
        {
            "titulo": "Decidir por campanha",
            "oque": "Cada campanha fora da meta recebe uma ação, com dono e data para rever. A ação sai da causa, não do tamanho do susto.",
            "como": [
                "Dentro do teto, com volume e estável: aumente a verba em até 20% a cada dois ou três dias.",
                "Causa no criativo: troque o anúncio e mantenha a verba. Causa no leilão: segure ou reduza a verba até a data passar, sem trocar o criativo.",
                "Causa depois do clique: corrija a página, a oferta ou o destino. A campanha fica como está.",
                "Acima do teto por três semanas, sem causa que você consiga corrigir: encerre e leve a verba para quem entrega.",
            ],
            "pronto": "toda campanha fora da meta tem uma ação, um dono e a data em que a decisão será conferida.",
            "atencao": "Campanha em aprendizado (menos de sete dias no ar, ou editada a fundo na semana) não entra no julgamento. Anote e leia de novo na semana seguinte.",
            "plataforma": "o Analista de mídia paga, em Agentes, propõe para onde mover a verba, e você confirma.",
        },
        {
            "titulo": "Registrar a decisão",
            "oque": "Decisão que não fica escrita volta para a mesa na semana seguinte. Registre o que foi decidido, por quê e quando conferir, para a próxima leitura começar dali.",
            "como": [
                "Escreva cada decisão com a causa e a data de conferir.",
                "Leve as mudanças de verba para o Plano de mídia mensal, para o ritmo do orçamento continuar certo.",
                "Comece a próxima leitura pelas decisões da semana passada: funcionou, não funcionou ou ainda é cedo.",
            ],
            "pronto": "as decisões estão registradas, o plano de mídia atualizado e a próxima leitura na agenda.",
            "plataforma": "no Início, use Registrar decisão no achado: ele fica em acompanhamento e volta na data de verificar. Inteligência › Relatórios manda a leitura da semana por e-mail na véspera da reunião.",
        },
    ],
    "secoes_depois_passos": [
        {
            "eyebrow": "A árvore do CPA",
            "titulo": "De onde vem cada real a mais",
            "intro": [
                "O CPA parece um número só, mas é a conta de três. Para cada mil vezes que o anúncio aparece você paga o CPM. Dessas mil pessoas, uma parte clica: é o CTR. Dos que clicam, uma parte compra: é a taxa de conversão. Divida o que pagou pelo número de compras e chega ao CPA.",
                "**CPA = CPM ÷ (1.000 × CTR × taxa de conversão).** Com CPM de R$ 30, CTR de 1,2% e conversão de 2,5%, mil impressões dão 12 cliques e 0,3 compra: R$ 30 ÷ 0,3 = R$ 100 de CPA. A mesma conta vale para CPL e para custo por conversa.",
            ],
            "min_mm": 150,
            "blocos": [
                {"tipo": "numeros", "itens": [("+20%", "no CPM deixa o CPA 20% mais caro"), ("-20%", "no CTR deixa o CPA 25% mais caro, porque 1 ÷ 0,8 = 1,25"), ("-20%", "na conversão faz o mesmo: CPA 25% mais caro")]},
                {"tipo": "tabela", "titulo": "Se o CPA subiu, siga a linha que bate com a sua campanha", "cabecalho": ["O que mudou", "O que costuma ser", "O que fazer"], "larguras": [2.1, 3, 3.2], "linhas": [
                    ["CPM subiu; CTR e conversão iguais", "Leilão mais caro: data comercial, concorrente novo, público pequeno demais", "Se é data, segure ou reduza a verba até passar. Se o público é pequeno, amplie. Não troque o criativo."],
                    ["CTR caiu; CPM igual", "Criativo cansado (frequência acima de 3 na semana, no público frio) ou mensagem que não fala com quem vê", "Renove o anúncio de maior gasto, mantendo a oferta, e teste um gancho novo."],
                    ["CPM subiu e CTR caiu juntos", "Criativo cansado: a plataforma cobra mais para mostrar o anúncio que pouca gente clica", "Renove o criativo antes de mexer em verba ou público."],
                    ["Conversão caiu numa campanha só", "Destino trocado, promessa do anúncio diferente da página, público que clica e não compra", "Abra o link do anúncio e confira a página e a oferta daquela campanha."],
                    ["Conversão caiu em todas as campanhas", "Problema na loja, no atendimento ou na medição: página, frete, pagamento, evento parado", "Não mexa na mídia. Confira os resultados reais e siga a Revisão do funil."],
                    ["CPA caiu muito de repente", "Conversão contada em dobro, ou um evento errado contando como resultado", "Confira com os pedidos ou leads reais antes de comemorar e de aumentar a verba."],
                ]},
                {"tipo": "nota", "titulo": "Leia na ordem", "texto": "Primeiro o CPM, depois o CTR, por último a conversão. Se o CPM explica toda a alta do CPA, pare ali: trocar o criativo de uma campanha que só ficou cara por causa do leilão joga fora o anúncio que funcionava.", "tom": "atencao"},
            ],
        },
    ],
    "exemplo": {
        "titulo": "A semana em que a Clínica Vitta não trocou tudo",
        "empresa": VITTA,
        "contexto": VITTA_CONTEXTO,
        "historia": [
            "Na segunda, 23 de novembro, a gerente de marketing da Vitta abriu o relatório da semana: o custo por conversa no WhatsApp tinha passado de R$ 16,97 para R$ 22,05, acima do teto de R$ 20. A agência propôs trocar os criativos de todas as campanhas. A gerente pediu duas horas e fez a leitura pelo roteiro.",
            "Os dados estavam certos: a Meta Ads tinha sincronizado até domingo e as 127 conversas da semana batiam com as 121 que a recepção anotou. Pela meta de 600 conversas no mês, a clínica estava em 98% do ritmo. O problema estava na semana, em três campanhas, por três motivos diferentes.",
        ],
        "tabelas": [
            {
                "titulo": "Custo por conversa: 9 a 15/11 (antes) e 16 a 22/11 (agora)",
                "cabecalho": ["Campanha", "Teto (R$)", "Antes (R$)", "Agora (R$)", "CPM", "CTR", "Conversão"],
                "linhas": [
                    ["conversa-frio-implante", "30,00", "23,40", "35,48", "+3%", "-31%", "-1%"],
                    ["conversa-frio-clareamento", "20,00", "18,42", "25,00", "+34%", "-2%", "+1%"],
                    ["conversa-remarketing-30d", "20,00", "10,00", "16,07", "+2%", "0%", "-36%"],
                    ["conversa-frio-aparelho", "20,00", "15,71", "13,75", "-4%", "+4%", "+6%"],
                    ["Conta toda", "20,00", "16,97", "22,05", "+9%", "-9%", "-8%"],
                ],
                "larguras": [2.9, 1, 1.1, 1.1, 0.8, 0.8, 1.1],
                "numericas": (1, 2, 3, 4, 5, 6),
                "total": True,
                "nota": "O implante tem teto próprio, de R$ 30, porque o tratamento vale dez vezes o de clareamento. CPM, CTR e conversão mostram a variação de uma semana para a outra; conversão é conversas divididas por cliques no link.",
            },
            {
                "cabecalho": ["Campanha", "Onde está", "Causa provável", "Decisão até 30/11"],
                "linhas": [
                    ["conversa-frio-implante", "Antes do clique: CTR", "Vídeo de depoimento há sete semanas no ar, frequência de 4,1", "Trocar o criativo; verba igual"],
                    ["conversa-frio-clareamento", "Antes do clique: CPM", "Leilão mais caro antes da Black Friday; CTR e conversão iguais", "Mover R$ 110 por semana para o aparelho; criativo igual"],
                    ["conversa-remarketing-30d", "Depois do clique", "Desde a edição do dia 17, o anúncio levava ao site em vez de abrir o WhatsApp", "Voltar o destino para o WhatsApp; verba igual"],
                    ["conversa-frio-aparelho", "Nenhum problema", "Abaixo do teto e estável, com espaço para crescer", "Receber os R$ 110, 20% a mais"],
                ],
                "larguras": [2.4, 1.6, 3, 2.4],
            },
        ],
        "numeros": [("3 causas", "diferentes para a mesma alta de custo"), ("1 de 4", "campanhas com problema de criativo"), ("R$ 17,80", "o custo por conversa na semana seguinte")],
        "desfecho": "Na semana de 23 a 29 de novembro, o custo por conversa da conta voltou a R$ 17,80. O remarketing voltou a 24% de conversão com o WhatsApp de volta, e o implante, com o vídeo novo, fechou a semana em R$ 26. Se todos os criativos tivessem sido trocados, o aparelho invisível, a melhor campanha da conta, teria voltado ao aprendizado, e o remarketing continuaria mandando gente para o site.",
    },
    "checklist_intro": "Use toda semana, na ordem. O que ficar em branco vira o primeiro item da próxima leitura.",
    "checklist": [
        {"titulo": "Dados", "itens": ["Fonte sincronizada até o fim do período", "Semana fechada contra semana fechada", "Feriado, data e mudanças da semana anotados", "Resultado da plataforma conferido com o real"]},
        {"titulo": "Meta e ritmo", "itens": ["Metas acumuladas lidas pelo ritmo", "CPA ou CPL de cada campanha contra o teto", "Campanhas em aprendizado separadas"]},
        {"titulo": "Diagnóstico", "itens": ["CPM, CTR e conversão comparados", "Problema marcado antes ou depois do clique", "Causa provável escrita com o número"]},
        {"titulo": "Decisão e registro", "itens": ["Uma ação por campanha fora da meta", "Dono e data de conferir em cada ação", "Plano de mídia atualizado", "Decisões da semana anterior conferidas"]},
    ],
    "erros": [
        {"erro": "Julgar pelo dia", "porque": "Numa campanha de R$ 100 por dia com custo de R$ 20, duas conversões a menos fazem o custo do dia subir 67%. É ruído, não tendência.", "faca": "Decida pela semana fechada e só reaja no meio da semana a achado de custo com causa clara."},
        {"erro": "Trocar o criativo para tudo", "porque": "Se o problema é o leilão ou a página, o anúncio novo começa do zero e o custo continua alto.", "faca": "Siga a árvore: só troque o criativo quando o CTR caiu."},
        {"erro": "Olhar só o CPA da conta", "porque": "A média esconde a campanha que piorou muito atrás da que melhorou um pouco.", "faca": "Leia campanha por campanha, cada uma contra o próprio teto."},
        {"erro": "Comparar períodos diferentes", "porque": "Semana com feriado contra semana comum, ou sete dias contra o mês, criam uma alta que não existe.", "faca": "Semana fechada contra semana fechada, com as diferenças da semana anotadas."},
        {"erro": "Julgar campanha em aprendizado", "porque": "O custo dos primeiros dias oscila e a decisão sai em cima de um número que ainda não estabilizou.", "faca": "Separe as campanhas com menos de sete dias ou editadas na semana e leia na seguinte."},
        {"erro": "Decidir e não registrar", "porque": "Na semana seguinte a mesma discussão volta, e ninguém sabe se a decisão anterior funcionou.", "faca": "Registre cada decisão com a causa e a data de conferir, e comece a leitura por elas."},
    ],
    "plataforma": [
        {"onde": "Inteligência › Dashboards", "oque": "O dashboard Desempenho mostra cada campanha com CPM, CTR, conversão e custo, semana contra semana. A visão Mídia é o lado do leilão; a visão Aquisição, o lado da página."},
        {"onde": "Inteligência › Metas", "oque": "O ritmo de cada meta do mês, com o quanto já deveria ter até hoje."},
        {"onde": "Início", "oque": "Os achados avisam quando o custo de uma campanha sai do normal, já com a leitura da IA, e guardam a decisão registrada até a data de verificar."},
        {"onde": "Agentes", "oque": "O Analista de mídia paga propõe a redistribuição da verba; o Analista de criativos diz qual anúncio renovar primeiro."},
        {"onde": "Inteligência › Relatórios", "oque": "Monte a leitura da semana com as metas e as campanhas e receba por e-mail na véspera da reunião de resultados."},
    ],
    "plataforma_fecho": "Com a Meta Ads conectada em Administração › Integrações, os números das etapas 1 a 3 já estão lá na segunda de manhã. Sobra tempo para o que só você faz: decidir.",
    "relacionados": ["revisao-funil", "planejamento-campanhas", "a1", "reuniao-resultados", "experimentos"],
}
