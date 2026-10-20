from conteudo.comum import NEXO, NEXO_CONTEXTO, momentos

DOC = {
    "id": "cargo-redator",
    "arquivo": "cargo-redator.pdf",
    "tipo": "Cargo",
    "area": "Conteúdo",
    "titulo": "Redator (copywriter)",
    "pergunta": "O que faz um redator e quando a sua empresa precisa de um?",
    "meta": [("Responde a", "Coordenador de conteúdo ou gerente de marketing"), ("Entra no time", "Momento 2 · Crescendo"), ("É medido por", "CTR, conversão das páginas e prazo")],
    "resumo": "O redator escreve o que faz a pessoa parar de rolar a tela, entender a oferta e agir. Na mídia paga, o texto é metade do anúncio e quase toda a página: quem escreve bem baixa o custo por resultado sem pôr um real a mais de verba.",
    "porque": [
        "A campanha está pronta e o anúncio sai com o texto do mês passado, porque ninguém teve tempo de escrever outro. O analista de mídia escreve entre um ajuste e outro, a página repete a descrição do fornecedor e o e-mail da promoção é a mesma frase do Instagram. O CTR cai e a culpa vai para o algoritmo.",
        "Com um redator, cada campanha ganha de três a cinco ângulos para testar e a página responde às dúvidas que o comercial ouve todo dia. Ele não é quem \"escreve bonito\": é quem pesquisa o que o cliente fala, vira isso em gancho e mede qual frase vendeu. Com a IA, o trabalho virou escolher, cortar e garantir que nada prometa o que a empresa não entrega. Você tem alguém assim, ou o texto fica com quem sobrou na semana?",
    ],
    "momento": {
        "titulo": "Quando este cargo entra no time",
        "texto": "No começo, escrever é tarefa de quem cuida das redes. O redator dedicado entra quando o volume de testes e de canais passa do que uma pessoa faz bem junto com outra função.",
        "estagios": momentos(
            {
                "comecando": "Acumulado pelo social media, que escreve legendas, anúncios e e-mails. Página e lançamento ficam com um redator freelancer, por peça.",
                "crescendo": "Primeira contratação dedicada, junto com o designer, sob o coordenador de conteúdo. Em time pequeno, o redator sênior pode ser o próprio coordenador.",
                "estruturado": "Um ou dois redatores em Marca e conteúdo: um em performance (anúncio, página, e-mail) e outro em marca e conteúdo longo.",
            },
            destaque=("crescendo",),
        ),
        "sinais": [
            "Os anúncios rodam com o mesmo texto há mais de um mês porque ninguém escreve variações.",
            "A página de destino repete a descrição do produto e não responde às objeções que o comercial ouve.",
            "O analista de mídia gasta metade da semana escrevendo em vez de analisar a conta.",
            "Cada pessoa escreve de um jeito e a marca soa diferente no anúncio, no site e no WhatsApp.",
        ],
    },
    "secoes_antes_passos": [
        {
            "eyebrow": "O cargo",
            "titulo": "O que faz no dia a dia",
            "blocos": [
                {
                    "tipo": "colunas",
                    "colunas": [
                        {
                            "titulo": "Responsabilidades",
                            "itens": [
                                "Escrever variações de anúncio por ângulo: dor, ganho, prova, urgência e objeção.",
                                "Escrever páginas de destino com o designer.",
                                "Escrever e-mails e WhatsApp com o CRM.",
                                "Roteirizar vídeos curtos: gancho nos 3 primeiros segundos, prova e chamada.",
                                "Manter o guia de voz e o banco de ganchos.",
                                "Revisar todo texto gerado por IA antes de publicar: fato, preço, prazo e tom.",
                            ],
                        },
                        {
                            "titulo": "Entregas da semana e do mês",
                            "itens": [
                                "Por semana, de 10 a 20 textos de anúncio novos para as campanhas em teste.",
                                "Por semana, de 2 a 3 roteiros de vídeo curto.",
                                "Por mês, uma página nova ou reescrita, com a hipótese que ela testa.",
                                "Por mês, a leitura dos ganchos que ganharam e perderam, com os números.",
                            ],
                        },
                    ],
                },
                {
                    "tipo": "tabela",
                    "titulo": "Uma semana típica",
                    "cabecalho": ["Dia", "O que faz"],
                    "linhas": [
                        ["Segunda", "Lê com a mídia os anúncios da semana: quais ganchos subiram o CTR e quais cansaram."],
                        ["Terça", "Pesquisa: avaliações, comentários, gravações de venda e anúncios dos concorrentes."],
                        ["Quarta", "Escreve as variações e os roteiros. Usa a IA para abrir caminhos e reescreve à mão o que vai ao ar."],
                        ["Quinta", "Página de destino ou régua de e-mail, com o designer e o CRM. Revisão com o coordenador."],
                        ["Sexta", "Ajustes, entrega com o nome no padrão do time e atualização do banco de ganchos."],
                    ],
                    "larguras": [1.2, 8],
                },
            ],
        },
        {
            "eyebrow": "Indicadores",
            "titulo": "Como saber se está indo bem",
            "intro": "Compare texto com texto: o mesmo público, o mesmo formato e o mesmo período.",
            "blocos": [
                {
                    "tipo": "tabela",
                    "cabecalho": ["Indicador", "O que mostra", "Sinal de alerta"],
                    "linhas": [
                        ["CTR dos anúncios que escreveu", "Se o texto faz a pessoa parar e clicar.", "Abaixo da média da conta por três semanas seguidas."],
                        ["Taxa de vitória dos testes", "Quantas variações novas batem o anúncio atual. De 1 em 5 a 1 em 3 é saudável.", "Nenhuma vencedora no mês, ou variações parecidas demais."],
                        ["Conversão das páginas que escreveu", "Se a página responde às dúvidas e leva à ação.", "Caiu depois da reescrita e ninguém comparou."],
                        ["Prazo e retrabalho", "Se as entregas chegam a tempo e passam na revisão.", "Mais de uma rodada de ajuste por peça."],
                    ],
                    "larguras": [2.4, 3.8, 3.6],
                },
                {
                    "tipo": "nota",
                    "titulo": "O que não cobrar do redator",
                    "texto": "Venda total e ROAS dependem da oferta, do preço, da verba e da segmentação, que o redator não controla. Cobre o que o texto mexe: CTR, taxa de vitória dos testes e conversão da página. Se a oferta não convence, a conversa é com o gerente de marketing.",
                    "tom": "atencao",
                },
            ],
        },
        {
            "eyebrow": "Carreira",
            "titulo": "Do júnior ao coordenador",
            "intro": "O caminho vai da escrita para a estratégia de mensagem: coordenação de conteúdo, ou especialização em lançamento, e-mail ou roteiro de vídeo.",
            "blocos": [
                {
                    "tipo": "tabela",
                    "cabecalho": ["Nível", "O que já faz sozinho", "Próximo passo"],
                    "linhas": [
                        ["Júnior", "Escreve variações a partir de um briefing completo e de exemplos que funcionaram. Respeita os limites de caracteres.", "Pesquisar o cliente sozinho e ler o CTR do que escreveu."],
                        ["Pleno", "Pesquisa, escolhe o ângulo, escreve anúncio, página e e-mail e propõe o teste. Lê os números com a mídia.", "Dominar página e lançamento, e defender uma ideia com dado."],
                        ["Sênior", "Define a mensagem de uma campanha inteira, cria o guia de voz e revisa o trabalho dos outros.", "Orientar pessoas e planejar o conteúdo do trimestre."],
                        ["Coordenação de conteúdo", "Coordena redator, designer e social media, prioriza a fila e responde pela qualidade e pelo prazo.", "Gerência de marketing, ou especialização em marca."],
                    ],
                    "larguras": [1.9, 4.6, 3.3],
                },
                {
                    "tipo": "colunas",
                    "colunas": [
                        {"titulo": "Competências técnicas", "itens": ["Escrita clara e sem erro.", "Pesquisa de objeções.", "Estruturas persuasivas.", "Limites de cada canal.", "Leitura de CTR e teste A/B."]},
                        {"titulo": "Comportamento", "itens": ["Aceita corte sem apego.", "Pergunta antes de escrever.", "Curiosidade pelo cliente.", "Avisa cedo quando o prazo não fecha."]},
                        {"titulo": "Ferramentas", "itens": ["Google Docs ou Notion.", "ChatGPT, Claude ou Gemini.", "Biblioteca de Anúncios da Meta.", "RD Station ou HubSpot.", "Reclame Aqui e LanguageTool."]},
                    ],
                },
            ],
        },
    ],
    "passos_titulo": "Como contratar e fazer dar certo",
    "fluxo": ["Escrever a vaga", "Triar", "Entrevistar", "Teste prático", "Primeiros 90 dias"],
    "passos": [
        {
            "titulo": "Escrever a vaga",
            "oque": "A vaga diz qual texto a pessoa vai escrever, para qual canal e como o trabalho vai ser medido. \"Redator criativo apaixonado por palavras\" atrai quem quer escrever crônica, não anúncio.",
            "como": [
                "Diga canais e volume: Meta Ads, Google Ads, duas páginas por mês e a régua de e-mail.",
                "Diga como o trabalho é medido (CTR, conversão, prazo): atrai quem gosta de número.",
                "Não junte anúncio, SEO, roteiro, UX e marca na mesma vaga: escolha o foco.",
            ],
            "pronto": "a vaga cabe numa tela e diz o que a pessoa escreve na primeira semana.",
        },
        {
            "titulo": "Triar currículo e portfólio",
            "oque": "O portfólio vale mais que o currículo. Você procura peças de resposta direta (anúncio, página, e-mail) e sinais de que a pessoa pensa em quem vai ler.",
            "como": [
                "Abra três peças de cada portfólio e leia como cliente, não como chefe. Dá para entender a oferta em uma frase?",
                "Bom sinal: textos curtos, ângulos diferentes entre si e o contexto de cada peça (para quem, objetivo, resultado).",
                "Sinal de alerta: só texto institucional, frases longas, muitos adjetivos e nenhuma chamada para ação.",
                "Peça uma frase sobre a peça de que a pessoa mais se orgulha. Quem fala do cliente ou do resultado rende mais em performance do que quem fala da frase bonita.",
            ],
        },
        {
            "titulo": "Entrevistar",
            "oque": "Uma hora, com o coordenador de conteúdo e alguém de mídia. Depois de cada pergunta, o que você quer ouvir.",
            "como": [
                "**\"Conte de um anúncio seu que perdeu um teste. Por que perdeu?\"** Uma hipótese concreta (o gancho falava do produto e o público queria ouvir da dor) e o que mudou depois.",
                "**\"Como você usa IA no seu trabalho?\"** Uso com critério: gerar opções e variar ganchos, e o que nunca sai sem revisão (preço, prazo, promessa).",
                "**\"Escreva agora três títulos de até 40 caracteres para este produto.\"** Com um produto real da empresa: ângulos diferentes, velocidade e respeito ao limite.",
                "**\"A mídia diz que o seu texto está ruim porque o CTR caiu. O que você responde?\"** Curiosidade pelos números (caiu em qual público, desde quando?), não defesa do texto.",
                "**\"Onde você descobre o que o cliente fala?\"** Fontes concretas: avaliações, Reclame Aqui, comentários dos anúncios, gravações de venda, conversa com o atendimento. Quem só cita \"pesquisa de persona\" escreve para um cliente imaginado.",
            ],
        },
        {
            "titulo": "Aplicar o teste prático",
            "oque": "Duas a três horas, com um produto real. Pague o teste ou mantenha curto, e nunca use o texto do candidato sem pagar.",
            "como": [
                "Entregue o briefing: produto, público, oferta, três avaliações reais de clientes e o anúncio atual com o CTR dele.",
                "Peça cinco textos de anúncio para a Meta Ads com ângulos diferentes (título até 40 caracteres, texto principal até 125) e a primeira dobra da página: título, subtítulo, três provas e a chamada.",
                "Peça qual variação testaria primeiro e por quê. Dê de 1 a 5 em clareza, ângulos, voz do cliente, limites e raciocínio.",
            ],
            "pronto": "você sabe qual texto dos finalistas subiria amanhã sem mexer.",
            "dica": "Mande o mesmo briefing a todos os finalistas e leia os testes sem o nome de quem fez. A nota mede o texto, não a simpatia da entrevista.",
            "atencao": "Texto impecável com cara de IA genérica não é bom sinal: peça para explicar as escolhas.",
        },
        {
            "titulo": "Planejar os primeiros 90 dias",
            "oque": "Contexto antes de volume. Combine na primeira semana o que será avaliado no dia 90.",
            "como": [
                "**Até o dia 30:** ler os 20 anúncios com mais investimento, ouvir cinco gravações de venda, montar o banco de ganchos e entregar as primeiras variações.",
                "**Até o dia 60:** assumir os textos de todas as campanhas, reescrever uma página com a hipótese escrita e publicar o guia de voz.",
                "**Até o dia 90:** uma variação vencedora no ar e a leitura mensal de ganchos apresentada ao time.",
            ],
            "pronto": "no dia 90, o redator mostra o que testou, o que ganhou e o que aprendeu, com números.",
        },
    ],
    "exemplo": {
        "titulo": "A Nexo contrata o primeiro redator",
        "empresa": NEXO,
        "contexto": NEXO_CONTEXTO,
        "historia": [
            "Na Nexo, quem escrevia era o analista de growth, nas horas que sobravam. A página de pedido de demonstração recebia 4.000 visitas por mês e convertia 2,1%, ou 84 pedidos. Os anúncios do LinkedIn rodavam com dois textos havia três meses.",
            "A gerente abriu a vaga com foco em performance B2B, recebeu 46 portfólios, entrevistou 6 e passou 3 para o teste prático pago, com o produto real e três avaliações de donos de academia.",
        ],
        "tabelas": [
            {
                "titulo": "Notas do teste prático (1 a 5)",
                "cabecalho": ["Candidato", "Clareza", "Ângulos", "Voz do cliente", "Limites", "Raciocínio", "Total"],
                "linhas": [
                    ["A · 5 anos em agência, institucional", "4", "2", "2", "5", "3", "16"],
                    ["B · 3 anos em e-commerce", "4", "5", "3", "4", "4", "20"],
                    ["C · 2 anos em software, páginas e LinkedIn", "5", "4", "5", "4", "5", "23"],
                ],
                "larguras": [3.6, 1, 1, 1.3, 1, 1.2, 0.9],
                "numericas": (1, 2, 3, 4, 5, 6),
                "nota": "A candidata C foi a única a usar, nos títulos, as palavras que os donos de academia usavam nas avaliações.",
            }
        ],
        "numeros": [("3,0%", "conversão da página de demonstração no dia 90; era 2,1%"), ("+36", "pedidos de demonstração por mês, com o mesmo tráfego"), ("1 em 4", "variações novas venceram o anúncio que estava no ar")],
        "desfecho": "A Nexo contratou a candidata C. No dia 30, ela tinha ouvido oito gravações de demonstração e percebido que os donos de academia não falavam em \"gestão\", e sim em \"aluno que cancela\". A página foi reescrita em cima dessa frase no dia 45. No dia 90, convertia 3,0%: 120 pedidos por mês em vez de 84.",
    },
    "checklist_intro": "Marque conforme avança. Item em branco é tarefa antes da etapa seguinte.",
    "checklist": [
        {"titulo": "Antes de abrir a vaga", "itens": ["Foco definido: performance ou marca", "Canais e volume do mês escritos", "Indicadores e revisor combinados"]},
        {"titulo": "No processo seletivo", "itens": ["Portfólio lido como cliente", "Teste prático pago ou curto, com produto real", "Notas dos finalistas lado a lado"]},
        {"titulo": "Nos primeiros 90 dias", "itens": ["Banco de ganchos até o dia 30", "Página reescrita com hipótese até o dia 60", "Leitura de ganchos no dia 90"]},
    ],
    "erros": [
        {"erro": "Contratar redator para escrever tudo", "porque": "Anúncio, blog, roteiro, site e institucional pedem ritmos diferentes. A pessoa vira fila de pedidos.", "faca": "Escolha o foco: performance (anúncio, página, e-mail) ou marca e conteúdo. O resto vai para freelancer por projeto."},
        {"erro": "Cobrar venda de quem não controla a oferta", "porque": "Se o preço ou a oferta não convencem, nenhum texto resolve, e o redator leva a culpa.", "faca": "Cobre CTR, taxa de vitória dos testes e conversão da página. Venda é meta do gerente de marketing."},
        {"erro": "Achar que a IA dispensa o redator", "porque": "A IA escreve rápido e parecido com todo mundo, e às vezes inventa preço, prazo ou promessa.", "faca": "Use a IA para multiplicar o redator: ele pede as opções, escolhe, corta e confere cada fato."},
        {"erro": "Pedir texto sem briefing", "porque": "Sem público, oferta e objetivo, o redator chuta, e a primeira versão vira três rodadas de ajuste.", "faca": "Peça pelo Briefing de campanha: objetivo, público, oferta, prova e prazo. Cinco minutos de briefing poupam um dia de retrabalho."},
        {"erro": "Escolher o texto pelo gosto do dono", "porque": "O texto de que o dono gosta nem sempre é o que o cliente clica, e o redator para de arriscar.", "faca": "Combine que o teste decide: duas variações no ar, o número escolhe."},
    ],
    "secoes_fim": [
        {
            "eyebrow": "Pronto para usar",
            "titulo": "Anúncio de vaga para copiar",
            "intro": "Troque o que está entre colchetes. O desafio concreto e os indicadores atraem quem escreve para vender.",
            "min_mm": 130,
            "blocos": [
                {
                    "tipo": "copiar",
                    "titulo": "Redator(a) de performance",
                    "linhas": [
                        "**Sobre nós:** [o que a empresa faz, para quem e um número do momento, por exemplo: investimos R$ 40 mil por mês em mídia e queremos dobrar as vendas pelo site].",
                        "",
                        "**O desafio:** hoje os nossos anúncios rodam com poucas variações e a página de [produto] converte abaixo do que poderia. Você vai transformar o que o cliente fala em texto que vende.",
                        "",
                        "**O que você vai fazer:** variações de anúncio para a Meta Ads e o Google Ads; páginas de destino com o design; e-mails e mensagens de WhatsApp para a base; pesquisa com clientes; leitura dos números com a mídia para propor o próximo teste.",
                        "",
                        "**O que buscamos:** pelo menos [2] anos escrevendo anúncios, páginas ou e-mails para venda ou lead; portfólio com peças publicadas e o contexto de cada uma; escrita clara e sem erro; uso de IA com critério.",
                        "",
                        "**Diferenciais:** experiência em [setor], roteiro de vídeo curto e noção de teste A/B.",
                        "",
                        "**Como medimos o trabalho:** CTR dos anúncios, conversão das páginas e prazo das entregas.",
                        "",
                        "**Modelo:** [remoto, híbrido ou presencial em cidade], [CLT ou PJ], [benefícios].",
                        "",
                        "**Como se candidatar:** envie o portfólio com 3 peças e uma frase sobre a de que mais se orgulha para [e-mail] até [data]. O processo tem uma entrevista e um teste prático pago de até 3 horas.",
                    ],
                },
            ],
        },
    ],
    "plataforma": [
        {"onde": "Agentes", "oque": "O Redator de anúncios e mensagens escreve de 3 a 5 variações a partir dos anúncios que mais convertem. O redator revisa, corta e escolhe o que vai ao ar."},
        {"onde": "Agentes", "oque": "O Analista de criativos aponta o anúncio que está cansando e o Gerador de variações criativas propõe variações do vencedor, uma variável por vez."},
        {"onde": "Inteligência › Dashboards", "oque": "O dashboard Criativos lista os anúncios por CTR, custo e CPM: os que seguram e os que cansaram. É onde o redator lê, toda segunda, o que ganhou."},
        {"onde": "Mercado › Concorrentes", "oque": "Os anúncios ativos dos concorrentes mostram os ganchos que o seu público já está vendo, para o redator fugir do igual."},
    ],
    "plataforma_fecho": "Com a Meta Ads conectada em Administração › Integrações, tudo isso usa os anúncios reais da conta.",
    "relacionados": ["organograma", "cargo-designer", "cargo-social-media", "cargo-midia-paga", "a4", "briefing"],
}
