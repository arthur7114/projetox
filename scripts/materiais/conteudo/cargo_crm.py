from conteudo.comum import VITTA, VITTA_CONTEXTO, momentos

DOC = {
    "id": "cargo-crm",
    "arquivo": "cargo-analista-de-crm.pdf",
    "tipo": "Cargo",
    "area": "CRM",
    "titulo": "Analista de CRM",
    "pergunta": "O que faz um analista de CRM e quando a sua empresa precisa de um?",
    "meta": [("Responde a", "Coordenação de growth ou gerente de marketing"), ("Entra no time", "Momento 2 · Crescendo"), ("É medido por", "Receita da base e lead que vira venda")],
    "resumo": "O analista de CRM faz quem já é contato ou cliente comprar de novo. Trata a base como canal de venda e mede quanto cada mensagem trouxe.",
    "porque": [
        "O sintoma: a empresa tem 30 mil contatos e manda a mesma newsletter para todos, uma vez por mês. Carrinho abandonado não recebe nada, quem comprou há um ano nunca mais ouviu falar da marca e toda venda nova depende de comprar mídia, que fica mais cara a cada trimestre.",
        "Quando entra alguém que trata a base como canal, o fechamento do mês ganha uma linha nova. Em vez de \"mandamos a newsletter\", você ouve: \"a régua de carrinho trouxe R$ 11 mil, a reativação de quem não compra há 180 dias trouxe R$ 6 mil, e o descadastro ficou em 0,2%\". Você tem alguém assim? Costuma ser a contratação que mais paga a si mesma, porque vende para quem você já pagou para trazer.",
    ],
    "momento": {
        "titulo": "Quando este cargo entra no time",
        "texto": "CRM entra quando a base já é grande o bastante para vender sozinha. Antes disso, alguém do time liga as automações prontas da ferramenta.",
        "estagios": momentos(
            {
                "comecando": "Acumulado pelo gerente ou pelo social media: newsletter, boas-vindas e carrinho, com os modelos prontos.",
                "crescendo": "Primeira contratação dedicada, na coordenação de growth, quando a base passa de 10 mil contatos.",
                "estruturado": "Vira a área de Retenção e CRM, com duas pessoas: uma em automação e dados, outra em campanhas e WhatsApp.",
            },
            destaque=("crescendo",),
        ),
        "sinais": [
            "A base tem mais de 10 mil contatos e só recebe a newsletter.",
            "Ninguém sabe quanto da receita do mês veio de quem já era cliente.",
            "Boas-vindas, carrinho abandonado e pós-venda não têm mensagem automática.",
            "O comercial diz que o lead chega frio, e o marketing diz que o comercial não liga.",
        ],
    },
    "secoes_antes_passos": [
        {
            "eyebrow": "O cargo",
            "titulo": "O que faz no dia a dia",
            "intro": "É um cargo de método e de texto: metade do tempo na ferramenta e nos dados da base, metade escrevendo e testando mensagens.",
            "blocos": [
                {
                    "tipo": "colunas",
                    "colunas": [
                        {"titulo": "Responsabilidades", "itens": [
                            "Manter a base limpa, segmentada e com consentimento.",
                            "Criar réguas de e-mail e WhatsApp por etapa.",
                            "Combinar com vendas o que é lead qualificado.",
                            "Montar campanhas de recompra e reativação.",
                            "Medir venda, clique e descadastro por régua.",
                        ]},
                        {"titulo": "Entregas da semana e do mês", "itens": [
                            "Calendário de envios da semana.",
                            "Uma régua nova ou revisada por mês.",
                            "Relatório mensal da receita da base.",
                            "Leads qualificados para o comercial, com retorno de cada um.",
                        ]},
                    ],
                },
                {
                    "tipo": "tabela",
                    "titulo": "Uma semana típica",
                    "cabecalho": ["Dia", "O que faz"],
                    "linhas": [
                        ["Segunda", "Lê o resultado dos envios e das réguas da semana anterior: venda, clique e descadastro."],
                        ["Terça", "Monta os grupos da semana (quem comprou, quem abandonou, quem sumiu) e agenda os envios."],
                        ["Quarta", "Escreve e testa as mensagens novas: dois assuntos e duas chamadas para cada uma."],
                        ["Quinta", "Reunião com o comercial: retorno sobre os leads, motivos de perda e ajuste do critério."],
                        ["Sexta", "Limpa a base (e-mails devolvidos, duplicados, sem consentimento) e revisa uma régua antiga."],
                    ],
                    "larguras": [1, 6],
                },
            ],
        },
        {
            "eyebrow": "Indicadores",
            "titulo": "Como saber se está indo bem",
            "intro": "Cobre o dinheiro que a base gera e a saúde dela, para que ela continue vendendo no ano que vem.",
            "blocos": [
                {
                    "tipo": "tabela",
                    "cabecalho": ["Indicador", "O que mostra", "Sinal de alerta"],
                    "linhas": [
                        ["Receita da base", "Quanto da venda veio de e-mail, WhatsApp e recompra", "Cai dois meses seguidos com a base crescendo"],
                        ["Lead que vira venda", "Se o lead entregue ao comercial está pronto", "O comercial descarta mais da metade"],
                        ["Clique e venda por régua", "Qual mensagem trabalha e qual só ocupa a caixa", "Régua no ar há meses sem nenhuma venda"],
                        ["Descadastro e denúncia", "Se a frequência e o assunto estão certos", "Descadastro acima de 0,5% por envio"],
                        ["Base ativa", "Quem abriu, clicou ou comprou nos últimos 90 dias", "A base cresce e a parte ativa encolhe"],
                    ],
                    "larguras": [1.6, 2.5, 2.5],
                },
                {"tipo": "nota", "titulo": "O que não cobrar dele", "tom": "atencao", "texto": "Lead novo, que vem da mídia, e venda fechada, que depende do comercial. Nem taxa de abertura: desde 2021, o Apple Mail conta aberturas que não aconteceram. Cobre **receita da base e clique**."},
            ],
        },
        {
            "eyebrow": "Carreira",
            "titulo": "Do júnior ao coordenador",
            "intro": "Muita gente chega ao CRM pelo texto ou pelo dado, e os dois caminhos funcionam. O que separa os níveis é sair do envio para a régua, e da régua para a estratégia da base.",
            "min_mm": 90,
            "blocos": [
                {
                    "tipo": "tabela",
                    "cabecalho": ["Nível", "O que já faz sozinho", "Próximo passo"],
                    "linhas": [
                        ["**Júnior**, até 2 anos", "Monta e agenda envios, cuida das listas e escreve a partir de um modelo.", "Desenhar uma régua inteira com objetivo e métrica."],
                        ["**Pleno**, 2 a 4 anos", "Desenha réguas, separa a base por comportamento, testa assunto e oferta e mede a venda.", "Responder pela receita da base e pelo critério de lead com vendas."],
                        ["**Sênior**, 4 anos ou mais", "Define a estratégia da base (ciclo de vida, frequência, canais), liga loja e CRM e treina o time.", "Liderar a retenção com meta própria."],
                        ["**Coordenação de CRM**", "Coordena pessoas, ferramentas e a meta de receita da base.", "Coordenação de growth ou gerência de marketing."],
                    ],
                    "larguras": [1.3, 3.2, 2.4],
                },
                {
                    "tipo": "colunas",
                    "colunas": [
                        {"titulo": "Competências técnicas", "itens": ["Segmentar por recência, frequência e valor", "Automação por gatilho", "Texto curto que faz clicar", "LGPD e consentimento"]},
                        {"titulo": "Comportamento", "itens": ["Não manda tudo para todos", "Gosta de testar", "Conversa bem com o comercial", "Cuida da base com ordem"]},
                        {"titulo": "Ferramentas", "itens": ["RD Station, HubSpot ou Klaviyo", "API oficial do WhatsApp (Blip, Zenvia)", "Pipedrive ou RD Station CRM", "Planilha e Looker Studio"]},
                    ],
                },
            ],
        },
    ],
    "passos_titulo": "Como contratar e fazer dar certo",
    "passos_intro": "Da vaga ao fim do terceiro mês, em quatro a seis semanas de processo. Para este cargo, o texto escrito pela pessoa pesa tanto quanto a entrevista.",
    "fluxo": ["Escrever a vaga", "Triar", "Entrevistar", "Teste prático", "Primeiros 90 dias"],
    "passos": [
        {
            "titulo": "Escrever a vaga",
            "oque": "\"CRM\" serve para três trabalhos: o sistema de vendas, a automação de e-mail e a estratégia da base. Escreva qual é o seu.",
            "como": [
                "Ponha o tamanho da base (ex.: 40 mil contatos, 9 mil clientes) e os canais: e-mail, WhatsApp, SMS.",
                "Diga a ferramenta que vocês usam, a faixa salarial e a quem a pessoa responde.",
                "Diga se a empresa vende na loja ou entrega lead ao comercial: são rotinas diferentes.",
            ],
            "pronto": "quem lê sabe a base, os canais, a ferramenta e o salário.",
        },
        {
            "titulo": "Triar",
            "oque": "Procure régua com resultado em reais. \"Responsável pelo e-mail marketing\" não diz nada; \"criei a régua de carrinho abandonado, que traz 9% da receita da loja\" diz.",
            "como": [
                "Peça no formulário uma régua que a pessoa criou: objetivo, número de mensagens e resultado.",
                "Peça dois e-mails ou mensagens escritos por ela. CRM sem texto bom não vende.",
                "Desconfie de quem só fala de taxa de abertura.",
            ],
            "pronto": "você tem de 6 a 10 nomes e conversou 20 minutos com cada um.",
        },
        {
            "titulo": "Entrevistar",
            "oque": "Cinco perguntas que mostram como a pessoa pensa. Dê nota de 1 a 5 logo depois de cada resposta.",
            "como": [
                "**\"Temos 40 mil contatos e só mandamos newsletter. Por onde você começa?\"** Espere ouvir: limpar e separar a base, ligar as réguas que mais vendem (boas-vindas, carrinho, pós-compra) e medir a venda antes de criar campanha nova.",
                "**\"O descadastro dobrou neste mês. O que você olha?\"** Espere: frequência, grupo que recebeu, assunto, origem dos contatos (lista comprada?) e se algo mudou no envio.",
                "**\"Como você define lead qualificado com o comercial?\"** Espere: critério escrito junto com vendas (perfil e sinal de interesse), retorno sobre cada lead e revisão mensal.",
                "**\"Quando usar WhatsApp e quando usar e-mail?\"** Espere: WhatsApp para o que é urgente e pessoal (carrinho, agenda, entrega), com consentimento e pouca frequência; e-mail para novidade e volume. Disparo em massa fora da API oficial bloqueia o número.",
                "**\"Como você sabe quanto uma régua vendeu?\"** Espere: UTM em toda mensagem, janela de atribuição combinada e, se der, um grupo que não recebe a régua para comparar.",
            ],
        },
        {
            "titulo": "Teste prático",
            "oque": "Duas a três horas, com uma base de exemplo, nunca a real: a LGPD vale também no processo seletivo. Pague o teste quando passar de duas horas.",
            "como": [
                "Mande uma planilha com 2 mil clientes de exemplo: data da última compra, número de pedidos, valor gasto e se aceitou receber mensagens.",
                "Peça os grupos, uma régua de reativação de três mensagens (canal, dia, assunto e texto) e quanto ela pode vender, com a conta.",
                "Avalie de 1 a 5: segmentação (faz sentido para o negócio?), texto (dá vontade de clicar?) e conta (a meta é realista?).",
            ],
        },
        {
            "titulo": "Primeiros 90 dias",
            "oque": "No primeiro mês, cobre a base em ordem e as réguas básicas medidas, não campanha nova.",
            "como": [
                "**Até 30 dias:** base limpa, consentimento conferido e réguas atuais medidas em venda.",
                "**Até 60 dias:** boas-vindas, carrinho e pós-compra no ar, e critério de lead escrito.",
                "**Até 90 dias:** reativação no ar e relatório da receita da base apresentado ao time.",
            ],
            "pronto": "a reunião de resultados tem uma linha para a receita da base, com dono.",
        },
    ],
    "exemplo": {
        "titulo": "A Clínica Vitta volta a falar com quem sumiu",
        "empresa": VITTA,
        "contexto": VITTA_CONTEXTO,
        "historia": [
            "A Vitta tinha 6.800 pacientes no sistema e 2.900 pessoas que pediram orçamento nos últimos seis meses e não agendaram. Ninguém falava com elas: a recepção só respondia quem chamava no WhatsApp. A gerente contratou uma analista de CRM pleno, a Bianca. Antes do primeiro envio, ela conferiu o consentimento: 4.100 pacientes tinham aceitado receber mensagens, e 2.400 deles estavam sem consulta havia mais de oito meses.",
        ],
        "tabelas": [
            {
                "titulo": "As três réguas dos primeiros 90 dias",
                "cabecalho": ["Régua", "Para quem", "Mensagens", "Resultado em 90 dias"],
                "linhas": [
                    ["Volta da limpeza", "2.400 pacientes sem consulta há mais de oito meses", "WhatsApp no dia 1 e e-mail no dia 5", "312 consultas agendadas (13%)"],
                    ["Orçamento parado", "2.900 pessoas que pediram orçamento e não agendaram", "Três WhatsApp em dez dias", "174 avaliações agendadas (6%)"],
                    ["Depois do tratamento", "Quem terminou um tratamento no mês", "Pedido de avaliação no Google e de indicação", "96 avaliações no Google e 41 indicações"],
                ],
                "larguras": [1.6, 2.6, 2.2, 2.2],
            },
            {
                "titulo": "A régua da volta da limpeza, mensagem por mensagem",
                "cabecalho": ["Quando", "Canal", "O que diz", "Agendou"],
                "linhas": [
                    ["Dia 1", "WhatsApp", "\"Oi, [nome]. Faz oito meses da sua última limpeza com a Dra. [dentista]. Tenho terça às 9h e quinta às 17h livres. Quer que eu reserve um dos dois?\"", "241"],
                    ["Dia 5", "E-mail, para quem não respondeu", "Assunto: \"Sua limpeza está atrasada, [nome]\". Duas linhas e o botão para escolher o horário.", "71"],
                    ["Total", "", "", "312"],
                ],
                "larguras": [0.9, 1.6, 5, 1],
                "numericas": (3,),
                "total": True,
            },
        ],
        "numeros": [("312", "retornos de limpeza agendados"), ("174", "avaliações de quem tinha sumido"), ("1,8%", "pediram para sair da lista")],
        "desfecho": "As três réguas ficaram no ar. A mensagem que mais funcionou foi a mais simples: o nome do dentista da última consulta e dois horários livres na semana. A recepção, que temia o volume, recebeu os pedidos já com horário escolhido. No quarto mês, a meta de agenda virou duas: pacientes novos, com a analista de mídia, e retornos, com a de CRM.",
    },
    "checklist_titulo": "Antes, durante e depois da contratação",
    "checklist": [
        {"titulo": "Antes de abrir a vaga", "itens": ["Tamanho da base e canais levantados", "Ferramenta de automação definida, ou a escolher", "Consentimento da base conferido", "Faixa salarial e base de exemplo prontas"]},
        {"titulo": "No processo seletivo", "itens": ["Dois textos escritos pela pessoa, na triagem", "Cinco perguntas com nota de 1 a 5", "Teste avaliado pelos três critérios", "Referência de um gestor anterior"]},
        {"titulo": "Nos primeiros 90 dias", "itens": ["Base limpa e separada em grupos no mês 1", "Três réguas básicas medidas em venda", "Critério de lead escrito com o comercial", "Receita da base na reunião de resultados"]},
    ],
    "erros": [
        {"erro": "Medir CRM pela taxa de abertura", "porque": "O Apple Mail conta aberturas que não aconteceram, e o número sobe sozinho.", "faca": "Meça clique, venda e receita por régua, com UTM em toda mensagem."},
        {"erro": "Mandar tudo para todos", "porque": "A base cansa, o descadastro sobe e o e-mail cai no spam.", "faca": "Separe por comportamento e combine um limite de mensagens por semana para cada contato."},
        {"erro": "Comprar lista ou disparar WhatsApp fora da API oficial", "porque": "Fere a LGPD e o número da empresa é bloqueado.", "faca": "Envie só para quem aceitou, pela API oficial, sempre com opção de sair."},
        {"erro": "Deixar o CRM longe do comercial", "porque": "O marketing entrega o lead e nunca sabe o que aconteceu com ele.", "faca": "Critério de lead escrito com vendas e retorno semanal sobre cada lead."},
    ],
    "secoes_fim": [
        {
            "eyebrow": "Pronto para usar",
            "titulo": "Anúncio de vaga para copiar",
            "intro": "Troque o que está entre colchetes. Mantenha a base, os canais e a faixa salarial: são os três dados que filtram os candidatos certos.",
            "min_mm": 125,
            "blocos": [
                {
                    "tipo": "copiar",
                    "titulo": "Analista de CRM pleno",
                    "linhas": [
                        "**Analista de CRM pleno** · [cidade, híbrido ou remoto]",
                        "",
                        "**Sobre a [empresa].** [Duas linhas: o que vendemos, para quem, onde e o tamanho do time.]",
                        "",
                        "**O desafio.** Temos [40 mil contatos e 9 mil clientes] e quase nada vendido pela base. Queremos que [X% da receita] venha de quem já comprou. Você vai responder por esse número.",
                        "",
                        "**O que você vai fazer.** Limpar e separar a base. Criar e medir as réguas de e-mail e WhatsApp: boas-vindas, carrinho, pós-compra e reativação. Combinar com o comercial o que é lead qualificado. Escrever e testar as mensagens.",
                        "",
                        "**O que buscamos.** Pelo menos 2 anos com automação de e-mail ou WhatsApp, e réguas com resultado em reais que você consiga mostrar. Texto claro e curto. Conhecimento de LGPD e consentimento.",
                        "",
                        "**Diferenciais.** Experiência com [RD Station, HubSpot ou Klaviyo]. API oficial do WhatsApp.",
                        "",
                        "**O que oferecemos.** [CLT ou PJ], R$ [faixa salarial], [benefícios], [modelo de trabalho].",
                        "",
                        "**Como se candidatar.** Mande o currículo, uma régua que você criou (objetivo, mensagens e resultado) e dois textos seus. As melhores candidaturas fazem uma conversa de 20 minutos e um teste prático de 2 horas.",
                    ],
                },
            ],
        },
    ],
    "plataforma": [
        {"onde": "Agentes", "oque": "O Gestor de CRM propõe grupos e réguas a partir da base, quando o CRM estiver conectado. O Redator de anúncios e mensagens já escreve as variações de e-mail e WhatsApp."},
        {"onde": "Inteligência › Dashboards", "oque": "O Desempenho mostra quanto custou cada lead que entrou na base: a conta de quanto vale vender de novo para quem já veio."},
        {"onde": "Inteligência › Metas", "oque": "Cada meta com o seu dono, ao lado das metas de mídia. O Início mostra o ritmo de todas."},
    ],
    "plataforma_fecho": "Loja e CRM aparecem em Administração › Integrações como Em breve. Até lá, a régua começa no Redator de anúncios e mensagens e a medição, na UTM de cada envio.",
    "relacionados": ["organograma", "cargo-midia-paga", "cargo-redator", "a4", "experimentos"],
}
