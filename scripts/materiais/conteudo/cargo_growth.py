from conteudo.comum import BRISA, BRISA_CONTEXTO, momentos

DOC = {
    "id": "cargo-growth",
    "arquivo": "cargo-analista-de-growth.pdf",
    "tipo": "Cargo",
    "area": "Growth",
    "titulo": "Analista de growth (CRO)",
    "pergunta": "O que faz um analista de growth e quando a sua empresa precisa de um?",
    "meta": [("Responde a", "Coordenação de growth ou gerente de marketing"), ("Entra no time", "Momento 2 · Crescendo"), ("É medido por", "Conversão por etapa do funil e testes lidos")],
    "resumo": "O analista de growth faz o mesmo tráfego virar mais venda. A mídia traz gente para o site; ele cuida do que acontece depois do clique: página, formulário, carrinho e checkout.",
    "porque": [
        "O sintoma é a verba dobrar e a venda subir 30%. O analista de mídia mostra o custo por clique caindo, a agência entrega o relatório no prazo, e ninguém olha que 7 de cada 10 pessoas desistem no checkout, quase todas na tela do frete. A empresa tenta resolver comprando mais clique, e cada clique novo vaza pelo mesmo buraco.",
        "Quando entra alguém que olha o funil inteiro, a pergunta muda de \"como trazer mais gente\" para \"onde perdemos quem já veio\". Ele acha a etapa que mais vaza, escreve a hipótese, roda o teste e mostra o resultado: \"com o frete na página do produto, o checkout passou de 31% para 35% de conversão, com a mesma verba\". Você tem alguém assim? Em muitas empresas, ele rende mais que um segundo analista de mídia.",
    ],
    "momento": {
        "titulo": "Quando este cargo entra no time",
        "texto": "Growth entra quando o tráfego já existe e a conversão vira o gargalo. Antes disso, quem cuida do site é a mídia, o gerente ou a agência que fez a página.",
        "estagios": momentos(
            {
                "comecando": "Ainda não. A mídia e o gerente revisam cada página com uma checagem antes da campanha; com pouco tráfego, teste A/B leva meses para dar resposta.",
                "crescendo": "Primeira contratação, muitas vezes no lugar de um segundo analista de mídia. Responde à coordenação de growth.",
                "estruturado": "Fica na área de Aquisição, cuidando de site, conversão e SEO. Com muito volume, vira dupla: uma pessoa em testes, outra em SEO.",
            },
            destaque=("crescendo",),
        ),
        "sinais": [
            "A verba subiu e a venda não acompanhou na mesma proporção.",
            "Ninguém sabe dizer em que etapa (página, carrinho, checkout, formulário) a maioria desiste.",
            "O site muda por opinião, sem medir o antes e o depois.",
            "As páginas que vendem passam de 20 mil visitas por mês: há volume para testar.",
        ],
    },
    "secoes_antes_passos": [
        {
            "eyebrow": "O cargo",
            "titulo": "O que faz no dia a dia",
            "intro": "Metade do tempo vai em dado e em ver gente usando o site; a outra metade, em fazer o teste sair.",
            "blocos": [
                {
                    "tipo": "colunas",
                    "colunas": [
                        {"titulo": "Responsabilidades", "itens": [
                            "Mapear o funil e achar a etapa que mais perde.",
                            "Rodar testes A/B com hipótese, métrica e prazo.",
                            "Revisar a página antes de receber tráfego.",
                            "Garantir que cada conversão esteja medida no GA4.",
                            "Cuidar da velocidade das páginas que vendem.",
                            "Registrar cada teste e o que se aprendeu.",
                        ]},
                        {"titulo": "Entregas da semana e do mês", "itens": [
                            "Leitura semanal do funil, por etapa e por aparelho.",
                            "Um ou dois testes no ar por mês, com leitura escrita.",
                            "Fila de hipóteses priorizada para o mês.",
                            "Relatório mensal: o que mudou e quanto rendeu.",
                        ]},
                    ],
                },
                {
                    "tipo": "tabela",
                    "titulo": "Uma semana típica",
                    "cabecalho": ["Dia", "O que faz"],
                    "linhas": [
                        ["Segunda", "Lê o funil da semana por etapa e por aparelho. Confere se os testes no ar estão medindo."],
                        ["Terça", "Assiste a 20 gravações de sessão da página que mais perde e anota onde as pessoas travam."],
                        ["Quarta", "Escreve a hipótese e o briefing do próximo teste com o designer e o redator."],
                        ["Quinta", "Sobe o teste com quem cuida do site e confere os eventos no GA4."],
                        ["Sexta", "Atualiza o registro de testes e prioriza a fila da semana seguinte."],
                    ],
                    "larguras": [1, 6],
                },
            ],
        },
        {
            "eyebrow": "Indicadores",
            "titulo": "Como saber se está indo bem",
            "intro": "Cobre o que acontece depois do clique: a conversão de cada etapa e o ritmo de aprendizado.",
            "blocos": [
                {
                    "tipo": "tabela",
                    "cabecalho": ["Indicador", "O que mostra", "Sinal de alerta"],
                    "linhas": [
                        ["Conversão por etapa", "Onde o funil vaza e se a perda diminui", "Uma etapa cai mais de 15% e ninguém percebe na semana"],
                        ["Testes concluídos por mês", "Se o time aprende com método", "Teste no ar há mais de seis semanas sem leitura"],
                        ["Ganho dos testes vencedores", "Quanto de venda a mais os testes trouxeram", "Só teste de cor de botão, sem efeito no pedido"],
                        ["Velocidade das páginas", "Se a página abre rápido no celular", "Mais de 3 segundos para carregar no 4G"],
                        ["Medição confiável", "Se dá para acreditar no número", "Venda no GA4 diferente da loja em mais de 10%"],
                    ],
                    "larguras": [1.6, 2.5, 2.5],
                },
                {"tipo": "nota", "titulo": "O que não cobrar dele", "tom": "atencao", "texto": "Tráfego, custo por clique e preço: ele não compra mídia nem define oferta. Nem vitória em todo teste, porque a maioria não muda nada. Cobre **método, ritmo e leitura honesta**."},
            ],
        },
        {
            "eyebrow": "Carreira",
            "titulo": "Do júnior ao coordenador",
            "intro": "Growth costuma ser segunda carreira: muita gente chega de mídia, produto, design de experiência ou dados. O que separa os níveis é o tamanho do teste que a pessoa desenha e defende sozinha.",
            "min_mm": 90,
            "blocos": [
                {
                    "tipo": "tabela",
                    "cabecalho": ["Nível", "O que já faz sozinho", "Próximo passo"],
                    "linhas": [
                        ["**Júnior**, até 2 anos", "Monta o relatório do funil, configura eventos e revisa páginas com a checagem.", "Escrever uma hipótese com dado e métrica sem ajuda."],
                        ["**Pleno**, 2 a 4 anos", "Desenha e lê testes A/B, prioriza a fila e negocia com design e desenvolvimento.", "Responder por uma meta de conversão do site inteiro."],
                        ["**Sênior**, 4 anos ou mais", "Cuida do funil inteiro, inclusive SEO e oferta, calcula amostra e ensina método ao time.", "Liderar mídia, CRM e site com uma meta de receita."],
                        ["**Coordenação de growth**", "Coordena mídia, CRM e site, divide a verba e decide a prioridade dos testes.", "Gerência de marketing ou de growth."],
                    ],
                    "larguras": [1.3, 3.2, 2.4],
                },
                {
                    "tipo": "colunas",
                    "colunas": [
                        {"titulo": "Competências técnicas", "itens": ["GA4, eventos e funil", "Teste A/B e cálculo de amostra", "Usabilidade e texto que vende", "HTML, CSS e SQL básicos"]},
                        {"titulo": "Comportamento", "itens": ["Perde teste e conta o resultado", "Desconfia do próprio palpite", "Convence quem faz a priorizar", "Escreve o que aprendeu"]},
                        {"titulo": "Ferramentas", "itens": ["GA4 e Google Tag Manager", "Microsoft Clarity ou Hotjar", "VWO ou Convert", "Nuvemshop, Shopify ou VTEX"]},
                    ],
                },
            ],
        },
    ],
    "passos_titulo": "Como contratar e fazer dar certo",
    "passos_intro": "Da vaga ao fim do terceiro mês, em quatro a seis semanas de processo. O teste prático com a sua página é a etapa que mais separa candidatos.",
    "fluxo": ["Escrever a vaga", "Triar", "Entrevistar", "Teste prático", "Primeiros 90 dias"],
    "passos": [
        {
            "titulo": "Escrever a vaga",
            "oque": "\"Growth\" virou nome para muita coisa. Escreva que o trabalho é a conversão do site, com testes.",
            "como": [
                "Ponha o volume (ex.: 90 mil visitas e 500 pedidos por mês) e a plataforma do site ou da loja.",
                "Diga quem faz o teste sair: há desenvolvedor? designer? Sem isso, o analista vira gerente de fila.",
                "Ponha a faixa salarial e não peça mídia paga junto: quem opera mídia todo dia não acha tempo para testar.",
            ],
            "pronto": "quem lê sabe o gargalo, o volume, quem ajuda e o salário.",
        },
        {
            "titulo": "Triar",
            "oque": "Procure teste com número e aprendizado. \"Otimizei o funil\" não diz nada; \"testei o frete na página do produto e o checkout foi de 31% para 35%, com 40 mil sessões\" diz.",
            "como": [
                "Peça no formulário um teste que a pessoa conduziu: hipótese, resultado e quantas pessoas entraram.",
                "Valorize quem conta teste que perdeu. Portfólio só com vitórias costuma ter leitura apressada.",
                "Quem vem de mídia, produto ou design pode ser ótimo: olhe o método, não o título.",
            ],
            "pronto": "você tem de 5 a 8 nomes e conversou 20 minutos com cada um.",
        },
        {
            "titulo": "Entrevistar",
            "oque": "Cinco perguntas que mostram como a pessoa pensa. Dê nota de 1 a 5 logo depois de cada resposta.",
            "como": [
                "**\"A conversão do site caiu 20% nesta semana. Por onde você começa?\"** Espere ouvir: primeiro a medição (evento quebrado, mudança no site), depois o recorte por aparelho, canal e página, e só então o comportamento. Desconfie de quem propõe um teste antes de saber se o dado está certo.",
                "**\"Me conte um teste que perdeu.\"** Espere a hipótese, o tamanho da amostra, o resultado e o que mudou na hipótese seguinte.",
                "**\"A página de orçamento tem 3 mil visitas por mês. Dá para fazer teste A/B?\"** Espere: com esse volume o teste leva meses; melhor uma mudança grande, gravação de sessão e conversa com cliente.",
                "**\"Como você escolhe o próximo teste?\"** Espere uma regra de prioridade (impacto, confiança e esforço) e o dado que sustenta a hipótese.",
                "**\"Como você convence o desenvolvimento a priorizar o seu teste?\"** Espere: mostrar em reais quanto a etapa perde, pedir a menor mudança possível e combinar a leitura.",
            ],
        },
        {
            "titulo": "Teste prático",
            "oque": "Três horas, com uma página real e números de exemplo. Pague o teste quando passar de duas horas.",
            "como": [
                "Mande o link de uma página de produto ou de orçamento e o funil de 30 dias: visitas, cliques no botão, carrinho, checkout e pedidos, por celular e computador.",
                "Peça a etapa que mais perde, três hipóteses priorizadas e o desenho de um teste: o que muda, a métrica, a amostra e o prazo.",
                "Avalie de 1 a 5: leitura (achou a etapa certa?), hipótese (vem do dado?) e desenho (o teste mede o que diz medir?).",
            ],
        },
        {
            "titulo": "Primeiros 90 dias",
            "oque": "No primeiro mês, cobre medição e diagnóstico. Teste com evento quebrado não prova nada.",
            "como": [
                "**Até 30 dias:** eventos de conversão conferidos no GA4, funil por etapa e por aparelho, e as dez primeiras hipóteses priorizadas.",
                "**Até 60 dias:** primeiro teste lido e registrado, e checagem de página antes de cada campanha nova.",
                "**Até 90 dias:** três testes concluídos, um ganho medido em reais e o relatório do funil apresentado ao time.",
            ],
            "pronto": "o time sabe, sem perguntar, qual etapa mais perde e o que está em teste.",
        },
    ],
    "exemplo": {
        "titulo": "A Loja Brisa contrata growth antes de mais mídia",
        "empresa": BRISA,
        "contexto": BRISA_CONTEXTO,
        "historia": [
            "A Brisa recebia 90 mil sessões por mês e fazia 508 pedidos: R$ 96 mil em vendas, ROAS 3,2. A sócia ia abrir vaga para um segundo analista de mídia. Antes, olhou o funil: só 8,1% das sessões punham algo no carrinho, e de cada 100 pessoas que chegavam ao checkout, 69 desistiam, a maioria na tela do frete. Ela trocou a vaga por um analista de growth pleno, que veio de uma loja de calçados e ganhou o teste prático ao apontar o frete como a etapa que mais perdia.",
        ],
        "tabelas": [
            {
                "titulo": "Os testes dos primeiros 90 dias",
                "cabecalho": ["Teste", "Hipótese", "Resultado", "Decisão"],
                "linhas": [
                    ["Frete na página do produto", "Quem vê o frete só no checkout desiste", "Checkout de 31% para 35%", "Ficou"],
                    ["Pix com 5% de desconto em destaque", "Desconto visível puxa quem compara preço", "Sem diferença em quatro semanas", "Voltou ao original"],
                    ["Tabela de medidas com foto da modelo", "Dúvida de tamanho trava a compra no celular", "Carrinho de 8,1% para 9,0%", "Ficou"],
                ],
                "larguras": [2.2, 2.8, 2.2, 1.4],
                "nota": "Checkout: pedidos sobre quem iniciou o checkout. Carrinho: sessões que puseram um produto no carrinho.",
            },
            {
                "titulo": "O funil antes e depois, com o mesmo tráfego",
                "cabecalho": ["Etapa", "Antes", "Depois"],
                "linhas": [
                    ["Sessões no mês", "90.000", "90.000"],
                    ["Carrinho (8,1% e depois 9,0% das sessões)", "7.290", "8.100"],
                    ["Checkout iniciado (22,5% dos carrinhos)", "1.640", "1.823"],
                    ["Pedidos (31% e depois 35% do checkout)", "508", "638"],
                    ["Venda, com ticket médio de R$ 189", "R$ 96.012", "R$ 120.582"],
                ],
                "larguras": [4, 1.5, 1.5],
                "numericas": (1, 2),
                "total": True,
            },
        ],
        "numeros": [("638", "pedidos por mês no dia 90 (eram 508)"), ("0,71%", "conversão do site (era 0,56%)"), ("4,0", "ROAS com a mesma verba (era 3,2)")],
        "desfecho": "A Brisa ficou com dois dos três testes. O do Pix não mudou nada e foi registrado assim, o que evitou que a ideia voltasse na reunião seguinte. Com as mesmas 90 mil sessões e os mesmos R$ 30 mil de mídia, os pedidos foram de 508 para 638 e a venda passou de R$ 120 mil. O segundo analista de mídia ficou para o semestre seguinte, já com um site que converte melhor o tráfego novo.",
    },
    "checklist_titulo": "Antes, durante e depois da contratação",
    "checklist": [
        {"titulo": "Antes de abrir a vaga", "itens": ["Visitas por mês das páginas que vendem", "Funil por etapa medido no GA4", "Horas de design e desenvolvimento para os testes", "Faixa salarial e teste prático prontos"]},
        {"titulo": "No processo seletivo", "itens": ["Conversa de 20 minutos antes da entrevista", "Pergunta sobre um teste que perdeu", "Teste avaliado pelos três critérios", "Referência de um gestor anterior"]},
        {"titulo": "Nos primeiros 90 dias", "itens": ["Medição conferida antes do primeiro teste", "Registro de testes aberto ao time", "Checagem de página antes de cada campanha", "Três testes lidos no dia 90"]},
    ],
    "erros": [
        {"erro": "Contratar growth sem volume", "porque": "Com poucas visitas, o teste leva meses e nada fica provado.", "faca": "Abaixo de 20 mil visitas por mês nas páginas que vendem, faça mudanças maiores e converse com clientes, sem teste A/B."},
        {"erro": "Chamar de growth quem faz tudo", "porque": "A vaga mistura mídia, redes e vendas, e a pessoa não testa nada.", "faca": "Growth, aqui, é conversão com teste. O resto tem cargo próprio."},
        {"erro": "Não dar quem faça o teste sair", "porque": "Sem design e desenvolvimento, a fila cresce e nada vai ao ar.", "faca": "Reserve horas fixas por semana de design e de desenvolvimento para os testes."},
        {"erro": "Encerrar o teste quando parece bom", "porque": "Na primeira semana, o acaso pesa mais que a mudança.", "faca": "Defina amostra e prazo antes de começar e leia só no fim. Cobre método, e não vitória."},
    ],
    "secoes_fim": [
        {
            "eyebrow": "Pronto para usar",
            "titulo": "Anúncio de vaga para copiar",
            "intro": "Troque o que está entre colchetes. Mantenha o volume, quem ajuda e a faixa salarial: são os três dados que filtram os candidatos certos.",
            "min_mm": 125,
            "blocos": [
                {
                    "tipo": "copiar",
                    "titulo": "Analista de growth (CRO) pleno",
                    "linhas": [
                        "**Analista de growth (CRO) pleno** · [cidade, híbrido ou remoto]",
                        "",
                        "**Sobre a [empresa].** [Duas linhas: o que vendemos, para quem, onde e o tamanho do time.]",
                        "",
                        "**O desafio.** Recebemos [90 mil visitas] por mês na [loja ou site] e convertemos [0,6%]. Queremos vender mais com o mesmo tráfego. Você vai responder pela conversão do site, etapa por etapa.",
                        "",
                        "**O que você vai fazer.** Mapear o funil e achar onde as pessoas desistem. Escrever hipóteses e rodar testes A/B com [o designer e o desenvolvedor]. Cuidar da medição no GA4 e da velocidade das páginas. Registrar cada teste e contar o que aprendeu.",
                        "",
                        "**O que buscamos.** Pelo menos 2 anos com conversão, produto ou análise de site, e testes que você consiga mostrar, inclusive os que perderam. Conforto com GA4 e planilha.",
                        "",
                        "**Diferenciais.** Experiência com [plataforma da loja]. SQL. Microsoft Clarity ou Hotjar.",
                        "",
                        "**O que oferecemos.** [CLT ou PJ], R$ [faixa salarial], [benefícios], [modelo de trabalho].",
                        "",
                        "**Como se candidatar.** Mande o currículo e conte em poucas linhas um teste que você conduziu: a hipótese, quantas pessoas entraram e o resultado. As melhores candidaturas fazem uma conversa de 20 minutos e um teste prático de 3 horas.",
                    ],
                },
            ],
        },
    ],
    "plataforma": [
        {"onde": "Agentes", "oque": "O Analista de funil acha a etapa que mais perde e o Especialista em rastreamento confere eventos e UTMs; os dois pedem o GA4 conectado. O Planejador de Growth organiza as hipóteses do mês."},
        {"onde": "Inteligência › Dashboards", "oque": "O Desempenho mostra quanto custou cada clique que chegou à página. É a conta de quanto vale cada ponto de conversão."},
        {"onde": "Mercado › Concorrentes", "oque": "As ofertas e páginas que os concorrentes anunciam, para usar antes de escrever a próxima hipótese."},
        {"onde": "Conhecimento", "oque": "A Checagem de página de destino e a Construção de experimentos são o método do cargo."},
    ],
    "plataforma_fecho": "Com a Meta Ads conectada em Administração › Integrações, cada teste é lido ao lado do custo da mídia que levou gente à página.",
    "relacionados": ["organograma", "cargo-midia-paga", "cargo-dados", "experimentos", "revisao-funil"],
}
