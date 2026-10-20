from conteudo.comum import VITTA, VITTA_CONTEXTO, momentos

DOC = {
    "id": "cargo-midia-paga",
    "arquivo": "cargo-analista-de-midia-paga.pdf",
    "tipo": "Cargo",
    "area": "Mídia paga",
    "titulo": "Analista de mídia paga",
    "pergunta": "O que faz um analista de mídia paga e quando a sua empresa precisa de um?",
    "meta": [("Responde a", "Gerente de marketing ou coordenação de growth"), ("Entra no time", "Momento 1 · Começando"), ("É medido por", "CPA ou CPL contra a meta e verba no ritmo")],
    "resumo": "O analista de mídia paga transforma verba em clientes dentro do custo combinado. Não é quem \"sobe anúncio\": é quem decide, todo dia, onde o próximo real rende mais e avisa antes de o mês dar errado.",
    "porque": [
        "O sintoma é conhecido. O dono impulsiona publicação pelo celular, a agência manda no dia 5 um relatório de alcance e curtidas, e ninguém sabe quanto custou cada cliente do mês passado. A verba sobe porque \"precisa aparecer mais\", o custo por lead dobra em três meses e a conclusão vira \"anúncio não funciona para o nosso negócio\".",
        "Quando entra alguém que abre a conta todo dia com uma meta de custo na cabeça, a conversa muda. Em vez de \"os anúncios estão rodando\", você ouve: \"o remarketing traz lead a R$ 38 e o público frio a R$ 71; tirei R$ 1.500 do segundo e pedi dois vídeos novos\". Você tem alguém assim? Se hoje a resposta é a agência, este documento também diz o que cobrar dela.",
    ],
    "momento": {
        "titulo": "Quando este cargo entra no time",
        "texto": "Mídia paga costuma ser a primeira contratação técnica de marketing, porque é onde o dinheiro sai todo dia. De um momento para outro muda se a pessoa opera tudo sozinha ou divide as plataformas.",
        "estagios": momentos(
            {
                "comecando": "Primeira contratação depois do gerente. Abaixo de R$ 5 mil por mês, um freelancer experiente algumas horas por semana rende mais que um júnior em tempo integral.",
                "crescendo": "Um pleno ou sênior cuida da Meta Ads e do Google Ads, responde à coordenação de growth e trabalha colado com o designer.",
                "estruturado": "Vira time de dois ou três: um por plataforma ou por frente (aquisição e remarketing), com um sênior revisando o plano de cada um.",
            },
            destaque=("comecando",),
        ),
        "sinais": [
            "Ninguém sabe dizer, sem abrir planilha, quanto custou cada venda ou lead do mês passado.",
            "Os anúncios são os mesmos há mais de dois meses e o custo sobe devagar.",
            "A verba é decidida pelo que \"parece\" ter funcionado, e o relatório fala de alcance e curtidas.",
            "O dono ou o gerente passa mais de cinco horas por semana dentro do Gerenciador de Anúncios.",
        ],
    },
    "secoes_antes_passos": [
        {
            "eyebrow": "O cargo",
            "titulo": "O que faz no dia a dia",
            "intro": "Metade do trabalho é dentro das plataformas. A outra metade é conversa: pedir criativo, alinhar a oferta com o comercial e explicar o número para quem não opera.",
            "blocos": [
                {
                    "tipo": "colunas",
                    "colunas": [
                        {"titulo": "Responsabilidades", "itens": [
                            "Estruturar campanhas na Meta Ads e no Google Ads, com nomes e UTMs no padrão.",
                            "Ler a conta todo dia: investimento, CPM, CTR, custo por resultado e ritmo do orçamento.",
                            "Distribuir a verba entre campanhas com regra combinada, sem mexer no susto.",
                            "Pedir criativo novo antes do cansaço, com briefing e o dado do que já funciona.",
                            "Testar público, criativo e oferta, um de cada vez, e cuidar da medição (pixel e API de Conversões).",
                        ]},
                        {"titulo": "Entregas da semana e do mês", "itens": [
                            "Leitura semanal com uma decisão para cada campanha fora da meta.",
                            "Pedido dos criativos da semana seguinte, com briefing.",
                            "Plano de mídia do mês: verba por campanha e resultado esperado.",
                            "Relatório mensal e registro dos testes, com hipótese, resultado e decisão.",
                        ]},
                    ],
                },
                {
                    "tipo": "tabela",
                    "titulo": "Uma semana típica",
                    "cabecalho": ["Dia", "O que faz"],
                    "linhas": [
                        ["Todo dia", "Meia hora olhando gasto, custo por resultado e anúncios reprovados. Só mexe se a regra mandar."],
                        ["Segunda", "Lê a semana anterior contra a meta e prepara as decisões da reunião de resultados."],
                        ["Terça", "Reunião com o gerente. Aplica as mudanças de verba e sobe os criativos novos."],
                        ["Quarta", "Briefing com designer e redator para a semana seguinte. Confere UTMs e conversões."],
                        ["Quinta", "Lança o teste da semana. No Google Ads, negativa os termos de pesquisa que não vendem."],
                        ["Sexta", "Confere o ritmo do orçamento para o fim de semana e atualiza o registro de testes."],
                    ],
                    "larguras": [1, 6],
                },
            ],
        },
        {
            "eyebrow": "Indicadores",
            "titulo": "Como saber se está indo bem",
            "intro": "Cobre o que ele controla: o custo e o volume que a mídia entrega com a oferta e a página que existem hoje.",
            "blocos": [
                {
                    "tipo": "tabela",
                    "cabecalho": ["Indicador", "O que mostra", "Sinal de alerta"],
                    "linhas": [
                        ["CPA ou CPL contra a meta", "Se a verba compra resultado ao preço que a empresa aguenta", "Acima da meta por duas semanas sem plano escrito"],
                        ["Volume de resultados", "Se a conta cresce, e não só fica barata", "Custo ótimo com metade do volume"],
                        ["ROAS ou lead qualificado", "Se o resultado comprado vira dinheiro", "Lead barato que o comercial descarta"],
                        ["Ritmo do orçamento", "Gasto até hoje contra o previsto", "Verba acabando no dia 22 ou sobrando 30% no dia 30"],
                        ["Criativos novos por mês", "Se a conta é renovada antes de cansar", "Um anúncio com mais da metade do gasto há seis semanas"],
                    ],
                    "larguras": [1.6, 2.5, 2.5],
                },
                {"tipo": "nota", "titulo": "O que não cobrar dele", "tom": "atencao", "texto": "Receita total da empresa, conversão do site e venda fechada pelo comercial. Ele influencia os três, mas não controla oferta, preço, página nem atendimento. Cobre que ele **avise, com o número**, quando a página ou o atendimento derrubam o resultado."},
            ],
        },
        {
            "eyebrow": "Carreira",
            "titulo": "Do júnior ao coordenador",
            "intro": "O que separa um nível do outro não é a ferramenta, que se aprende em semanas, e sim o tamanho da decisão que a pessoa toma sem perguntar. Há quem prefira seguir como especialista sênior, sem liderar gente: é um caminho tão bom quanto, e vale combinar cedo.",
            "min_mm": 90,
            "blocos": [
                {
                    "tipo": "tabela",
                    "cabecalho": ["Nível", "O que já faz sozinho", "Próximo passo"],
                    "linhas": [
                        ["**Júnior**, até 2 anos", "Sobe campanhas a partir de um plano pronto, acompanha os números do dia e renova anúncios.", "Explicar por que uma campanha encareceu sem perguntar."],
                        ["**Pleno**, 2 a 4 anos", "Opera as duas plataformas com meta de custo, monta o plano do mês e desenha testes.", "Responder por mais de R$ 50 mil por mês e defender a divisão com dado."],
                        ["**Sênior**, 4 anos ou mais", "Desenha a estrutura da conta, cuida da medição, decide verba entre canais e treina os júniores.", "Pensar no funil inteiro e negociar a meta com a gerência."],
                        ["**Coordenação**", "Coordena mídia, CRM e site com uma meta de receita, escolhe parceiros e contrata.", "Gerência de marketing ou de growth."],
                    ],
                    "larguras": [1.3, 3.2, 2.4],
                },
                {
                    "tipo": "colunas",
                    "colunas": [
                        {"titulo": "Competências técnicas", "itens": ["Estrutura de campanha e leilão nas duas plataformas", "Leitura de funil, do CPM à venda", "Planilha com tabela dinâmica", "Pixel, API de Conversões, GA4 e UTM"]},
                        {"titulo": "Comportamento", "itens": ["Calma para não mexer no susto", "Conta o número ruim antes de ser perguntado", "Escreve o que decidiu e por quê", "Curiosidade pelo cliente, não só pela plataforma"]},
                        {"titulo": "Ferramentas", "itens": ["Gerenciador de Anúncios da Meta e Google Ads", "GA4, Google Tag Manager e Looker Studio", "TikTok Ads e LinkedIn Ads, conforme o público", "Biblioteca de Anúncios da Meta"]},
                    ],
                },
            ],
        },
    ],
    "passos_titulo": "Como contratar e fazer dar certo",
    "passos_intro": "Da vaga ao fim do terceiro mês. O processo leva de quatro a seis semanas; o teste prático é a etapa que mais separa candidatos.",
    "fluxo": ["Escrever a vaga", "Triar", "Entrevistar", "Teste prático", "Primeiros 90 dias"],
    "passos": [
        {
            "titulo": "Escrever a vaga",
            "oque": "Diga a verba, as plataformas, a meta de custo e a quem a pessoa responde. É isso que separa quem já operou conta parecida de quem só fez curso.",
            "como": [
                "Ponha a faixa de verba mensal (ex.: R$ 25 mil a R$ 40 mil) e as plataformas, na ordem de peso.",
                "Diga se a empresa vende ou capta lead, e o ticket: quem só fez loja virtual estranha venda com ciclo de 30 dias.",
                "Ponha a faixa salarial. Sem ela, chega currículo de quem está fora da faixa e você perde semanas.",
                "Não peça mídia, redes sociais, design e vídeo na mesma vaga: vaga que pede tudo atrai quem não faz nada a fundo.",
            ],
            "pronto": "quem lê sabe a verba, a meta, o time e o salário.",
        },
        {
            "titulo": "Triar",
            "oque": "Procure verba, setor e resultado com número. \"Gerenciei campanhas de Meta Ads\" não diz nada; \"reduzi o CPL de R$ 42 para R$ 29 operando R$ 30 mil por mês\" diz.",
            "como": [
                "Peça no formulário a maior verba mensal que a pessoa já operou e em que setor.",
                "Peça um print de conta ou relatório, sem o nome do cliente. Certificado conta pouco; histórico de conta conta muito.",
                "Desconfie de ROAS alto sem contexto: ROAS 12 em campanha de marca não prova nada.",
            ],
            "pronto": "você tem de 6 a 10 nomes com verba e setor parecidos e conversou 20 minutos por telefone com cada um. Metade se resolve aí.",
        },
        {
            "titulo": "Entrevistar",
            "oque": "Cinco perguntas que mostram como a pessoa pensa. Dê nota de 1 a 5 logo depois de cada resposta.",
            "como": [
                "**\"O CPL subiu 40% nesta semana. O que você olha, e em que ordem?\"** Quer ouvir uma sequência: CPM (leilão, data comercial), CTR (criativo cansado), conversão da página e medição (pixel parou). Desconfie de \"trocaria o público\" de cara.",
                "**\"Me conte uma campanha que deu errado.\"** Quer um caso real, com número, a hipótese errada e o que mudou depois.",
                "**\"Você tem R$ 20 mil e três campanhas. Como divide?\"** Quer ouvir custo histórico de cada uma, a meta, uma verba de teste e quando vai rever.",
                "**\"Como você pede um criativo ao designer?\"** Quer ouvir objetivo, público, o gancho que já funciona, formatos e prazo.",
                "**\"Como você sabe que uma venda veio do anúncio?\"** Quer ouvir UTM, pixel e API de Conversões, e que plataforma, GA4 e loja contam diferente.",
            ],
        },
        {
            "titulo": "Teste prático",
            "oque": "Duas a três horas, com dados de exemplo ou da sua conta sem os nomes. Pague o teste quando passar de duas horas.",
            "como": [
                "Mande 8 campanhas com 60 dias por semana: investimento, impressões, cliques, resultados e custo.",
                "Peça o diagnóstico em cinco linhas, a divisão de R$ 30 mil para o mês seguinte e dois testes, com hipótese e prazo.",
                "Avalie de 1 a 5: leitura (achou o que pesa?), decisão (a verba segue o dado?) e clareza (o gerente entende em cinco minutos?).",
            ],
            "atencao": "Nunca peça para mexer na sua conta real nem para criar campanha de graça para o seu negócio.",
        },
        {
            "titulo": "Primeiros 90 dias",
            "oque": "Combine as entregas antes do primeiro dia. No primeiro mês, cobre diagnóstico, não resultado: quem chega mexendo em tudo reinicia o aprendizado das campanhas e o custo sobe.",
            "como": [
                "**Até 30 dias:** acesso a todas as contas, auditoria da estrutura e da medição, primeira leitura semanal conduzida por ele.",
                "**Até 60 dias:** plano de mídia do mês escrito por ele, dois testes lidos, pedido de criativo funcionando com o designer.",
                "**Até 90 dias:** custo dentro da meta em pelo menos metade da verba e relatório mensal apresentado à diretoria.",
            ],
            "pronto": "no dia 90 você tira uma semana de férias sem abrir o Gerenciador.",
        },
    ],
    "exemplo": {
        "titulo": "A Clínica Vitta troca a agência por um analista",
        "empresa": VITTA,
        "contexto": VITTA_CONTEXTO,
        "historia": [
            "A Vitta investia R$ 12 mil por mês na Meta Ads pela agência e recebia 250 leads, um CPL de R$ 48. Ninguém sabia quantos viravam avaliação, e o mesmo vídeo estava no ar havia quatro meses. A gerente abriu uma vaga de analista pleno com a verba, a meta (CPL de R$ 36) e a faixa salarial escritas. Vieram 64 currículos; 9 fizeram a conversa de 20 minutos e 3 chegaram à entrevista e ao teste.",
        ],
        "tabelas": [
            {
                "titulo": "Os três finalistas",
                "cabecalho": ["Candidato", "Experiência", "Entrevista", "Teste", "Total", "O que pesou"],
                "linhas": [
                    ["Rafael", "Agência grande, lojas virtuais, verbas de R$ 200 mil", "4,2", "3,3", "7,5", "Boa divisão de verba; nunca operou lead"],
                    ["Juliana", "Freelancer, clínicas e estética, verbas de R$ 8 mil a R$ 20 mil", "4,0", "4,7", "8,7", "Achou o formulário sem filtro e quis medir lead que vira avaliação"],
                    ["Pedro", "Um ano de experiência, cursos e contas pequenas", "2,8", "3,0", "5,8", "Trocaria o público antes de olhar o resto"],
                ],
                "larguras": [1.1, 2.5, 1.1, 0.9, 0.9, 3.1],
                "numericas": (2, 3, 4),
                "nota": "Notas de 1 a 5: a média das cinco perguntas e a dos três critérios do teste. O total é a soma das duas.",
            }
        ],
        "numeros": [("R$ 34", "CPL no dia 90 (era R$ 48)"), ("353", "leads por mês com os mesmos R$ 12 mil (eram 250)"), ("6", "vídeos novos por mês (era 1 por trimestre)")],
        "desfecho": "A Vitta contratou a Juliana. No primeiro mês ela não mexeu na verba: achou o pixel contando o mesmo lead duas vezes e trocou o formulário instantâneo por um com pergunta de filtro (o CPL subiu na primeira semana, como ela avisou). Com seis vídeos por mês gravados na própria clínica, o CPL chegou a R$ 34 no dia 90. O contrato com a agência terminou no quarto mês.",
    },
    "checklist_titulo": "Antes, durante e depois da contratação",
    "checklist": [
        {"titulo": "Antes de abrir a vaga", "itens": ["Verba mensal e plataformas definidas", "Meta de custo por resultado escrita", "Faixa salarial na vaga", "Planilha do teste prático pronta"]},
        {"titulo": "No processo seletivo", "itens": ["Conversa de 20 minutos antes da entrevista", "Cinco perguntas com nota de 1 a 5", "Teste avaliado pelos três critérios", "Referência de um gestor anterior"]},
        {"titulo": "Nos primeiros 90 dias", "itens": ["Contas e pixel no nome da empresa", "Auditoria de estrutura e medição no mês 1", "Plano do mês escrito por ele no mês 2", "Dois testes lidos e registrados"]},
    ],
    "erros": [
        {"erro": "Contratar júnior para resolver a conta sozinho", "porque": "Júnior executa bem um plano, mas ainda não sabe criar um.", "faca": "Sem sênior no time, contrate pleno, ou júnior com uma consultoria revisando o plano do mês."},
        {"erro": "Cobrar venda de quem não controla a oferta", "porque": "Preço, página e atendimento estão com outras pessoas.", "faca": "Cobre custo e volume da mídia, e que ele mostre com número onde o funil perde depois do clique."},
        {"erro": "Deixar as contas no nome da agência ou do analista", "porque": "Quando a pessoa sai, o histórico e o pixel vão junto.", "faca": "Conta de anúncio, portfólio empresarial e pixel no nome da empresa, com o analista como usuário."},
        {"erro": "Medir pelo relatório da própria plataforma", "porque": "Meta e Google contam a mesma venda, e a soma passa da venda real.", "faca": "Todo mês, compare as plataformas com a venda da loja ou do CRM e combine qual número vale."},
    ],
    "secoes_fim": [
        {
            "eyebrow": "Pronto para usar",
            "titulo": "Anúncio de vaga para copiar",
            "intro": "Troque o que está entre colchetes. Mantenha a verba, a meta e a faixa salarial: são os três dados que filtram os candidatos certos.",
            "min_mm": 125,
            "blocos": [
                {
                    "tipo": "copiar",
                    "titulo": "Analista de mídia paga (pleno)",
                    "linhas": [
                        "**Analista de mídia paga pleno** · [cidade, híbrido ou remoto]",
                        "",
                        "**Sobre a [empresa].** [Duas linhas: o que vendemos, para quem, onde e o tamanho do time.]",
                        "",
                        "**O desafio.** Investimos [R$ 25 mil a R$ 40 mil] por mês em [Meta Ads e Google Ads] e queremos [baixar o custo por lead de R$ X para R$ Y] sem perder volume. Você vai responder por esse número.",
                        "",
                        "**O que você vai fazer.** Estruturar e operar as campanhas, com nomes e UTMs no padrão. Ler a conta todo dia e conduzir a leitura semanal. Montar o plano de mídia do mês. Pedir criativos ao [designer] com briefing e dado. Rodar testes de público, criativo e oferta.",
                        "",
                        "**O que buscamos.** Pelo menos 2 anos operando verba acima de R$ 15 mil por mês, com [geração de leads ou loja virtual] e resultado que você consiga mostrar. Conforto com planilha e GA4. Clareza para contar um número ruim antes de alguém perguntar.",
                        "",
                        "**Diferenciais.** Experiência em [setor]. Google Tag Manager e API de Conversões da Meta.",
                        "",
                        "**O que oferecemos.** [CLT ou PJ], R$ [faixa salarial], [benefícios], [modelo de trabalho].",
                        "",
                        "**Como se candidatar.** Mande o currículo e conte em poucas linhas a maior verba mensal que você já operou, em que setor, e um resultado do qual se orgulha, com o número. As melhores candidaturas fazem uma conversa de 20 minutos e um teste prático de 2 horas.",
                    ],
                },
            ],
        },
    ],
    "plataforma": [
        {"onde": "Inteligência › Dashboards", "oque": "O Desempenho mostra cada campanha com investimento, resultado, custo e ROAS. A leitura diária começa aqui, sem exportar planilha."},
        {"onde": "Agentes", "oque": "O Analista de mídia paga propõe para onde mover a verba; o Analista de criativos diz que anúncio está cansando; o Planejador de campanhas estrutura a campanha nova."},
        {"onde": "Metas e Relatórios", "oque": "Em Inteligência, a meta de custo do mês com o ritmo, e o relatório semanal que chega por e-mail na véspera da reunião, pronto para comentar."},
    ],
    "plataforma_fecho": "Com a Meta Ads conectada em Administração › Integrações, quem chega encontra o histórico da conta já lido, sem depender da agência para mandar planilha.",
    "relacionados": ["organograma", "cargo-gerente-marketing", "cargo-growth", "cargo-designer", "planejamento-campanhas", "estruturacao-midia"],
}
