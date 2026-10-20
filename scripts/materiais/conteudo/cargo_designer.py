from conteudo.comum import BRISA, BRISA_CONTEXTO, momentos

DOC = {
    "id": "cargo-designer",
    "arquivo": "cargo-designer.pdf",
    "tipo": "Cargo",
    "area": "Conteúdo",
    "titulo": "Designer de marketing",
    "pergunta": "O que faz um designer de marketing e quando a sua empresa precisa de um?",
    "meta": [("Responde a", "Coordenador de conteúdo ou gerente de marketing"), ("Entra no time", "Momento 2 · Crescendo"), ("É medido por", "CTR e retenção dos criativos, prazo e retrabalho")],
    "resumo": "O designer de marketing transforma a oferta numa imagem que se entende em um segundo, no tamanho certo para cada lugar. Não é quem faz a peça mais bonita: é quem faz a peça que para o polegar, diz a oferta e aguenta trinta variações sem perder a marca.",
    "porque": [
        "A mídia pede três criativos novos na segunda e eles chegam na sexta, do freelancer, no formato errado. O anúncio que vendia há dois meses segue no ar porque não há outro para pôr no lugar. A frequência sobe, o CPM sobe, o custo por venda sobe e a conta parece \"cansada\".",
        "Com um designer no time, trocar criativo vira rotina da semana: o vencedor ganha variações antes de cansar, cada formato sai no tamanho certo e a página de destino conversa com o anúncio. A IA gera imagem em segundos, mas alguém precisa escolher, ajustar à marca e garantir que o produto na foto é o que a empresa vende. Você tem alguém assim, ou o criativo depende da agenda de um freelancer?",
    ],
    "momento": {
        "titulo": "Quando este cargo entra no time",
        "texto": "No começo, design é por peça: um freelancer, ou o Canva na mão de quem cuida das redes. O designer dedicado entra quando a mídia precisa de criativo novo toda semana.",
        "estagios": momentos(
            {
                "comecando": "Terceirizado: um freelancer ou estúdio por pacote de peças. O social media faz o dia a dia no Canva, com modelos da marca.",
                "crescendo": "Primeira contratação de criação, junto com o redator, sob o coordenador de conteúdo. Faz anúncio, peça para as redes e página.",
                "estruturado": "Time de criação em Marca e conteúdo: designer de performance, designer de marca ou de página e um editor de vídeo.",
            },
            destaque=("crescendo",),
        ),
        "sinais": [
            "O anúncio vencedor roda há mais de um mês porque não há variação pronta para entrar.",
            "Pedir um criativo leva mais de três dias úteis, e chega no formato errado.",
            "O anúncio, o Instagram e a página parecem de três empresas diferentes.",
            "O analista de mídia monta criativo no Canva em vez de analisar a conta.",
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
                                "Criar estáticos, carrosséis e vídeos curtos no tamanho de cada lugar.",
                                "Fazer variações do vencedor, uma mudança por vez: gancho visual, fundo, foto, formato.",
                                "Desenhar páginas de destino no Figma.",
                                "Manter a biblioteca da marca.",
                                "Preparar modelos do Canva para as redes.",
                                "Revisar toda imagem gerada por IA: produto fiel, mãos, texto e direito de uso.",
                            ],
                        },
                        {
                            "titulo": "Entregas da semana e do mês",
                            "itens": [
                                "Por semana, de 6 a 12 criativos novos ou variações para as campanhas em teste.",
                                "Por semana, de 2 a 4 vídeos curtos editados, de 15 a 30 segundos.",
                                "Por mês, uma página de destino nova ou reformada, com a hipótese que ela testa.",
                                "Por mês, a leitura dos criativos que ganharam e dos que cansaram, com os números.",
                            ],
                        },
                    ],
                },
                {
                    "tipo": "tabela",
                    "titulo": "Uma semana típica",
                    "cabecalho": ["Dia", "O que faz"],
                    "linhas": [
                        ["Segunda", "Lê com a mídia os criativos da semana: quem segura o CTR e quem cansou. Recebe os briefings."],
                        ["Terça", "Variações do vencedor e peças novas para teste, em todos os formatos."],
                        ["Quarta", "Vídeo curto: corte, legenda na tela e gancho nos 3 primeiros segundos."],
                        ["Quinta", "Página de destino ou peças da próxima data comercial, com o redator. Revisão com o coordenador."],
                        ["Sexta", "Ajustes, exportação, nomes no padrão do time e biblioteca organizada."],
                    ],
                    "larguras": [1.2, 8],
                },
            ],
        },
        {
            "eyebrow": "Indicadores",
            "titulo": "Como saber se está indo bem",
            "intro": "Compare criativo com criativo: o mesmo público, o mesmo formato e o mesmo período.",
            "blocos": [
                {
                    "tipo": "tabela",
                    "cabecalho": ["Indicador", "O que mostra", "Sinal de alerta"],
                    "linhas": [
                        ["CTR dos criativos que fez", "Se a peça faz a pessoa parar e clicar.", "Abaixo da média da conta por três semanas."],
                        ["Retenção dos vídeos", "Quantos passam dos 3 primeiros segundos e quantos veem até o fim.", "Menos de 1 em 4 passa dos 3 segundos."],
                        ["Vida útil do vencedor", "Quantas semanas o criativo segura o custo antes de cansar.", "Vencedor cansado sem variação pronta."],
                        ["Prazo e retrabalho", "Se as peças chegam a tempo e passam na revisão.", "Mais de duas rodadas de ajuste por peça."],
                    ],
                    "larguras": [2.4, 3.8, 3.6],
                },
                {
                    "tipo": "nota",
                    "titulo": "O que não cobrar do designer",
                    "texto": "Custo por venda e ROAS dependem da oferta, da verba, do público e da página. Cobre o que a imagem mexe: CTR, retenção, vida útil do criativo e prazo. Se o criativo para o polegar e a venda não vem, olhe a página e a oferta antes de pedir \"mais criativo\".",
                    "tom": "atencao",
                },
            ],
        },
        {
            "eyebrow": "Carreira",
            "titulo": "Do júnior ao coordenador",
            "intro": "O caminho vai da execução para a direção de arte, ou para vídeo, página ou marca.",
            "blocos": [
                {
                    "tipo": "tabela",
                    "cabecalho": ["Nível", "O que já faz sozinho", "Próximo passo"],
                    "linhas": [
                        ["Júnior", "Adapta peças para os formatos, faz variações a partir de um modelo e segue o guia da marca.", "Criar a peça do zero pelo briefing e ler o CTR do que fez."],
                        ["Pleno", "Cria a campanha do briefing ao arquivo final, edita vídeo curto, desenha página no Figma e propõe o teste.", "Dominar vídeo e página, e defender uma escolha visual com dado."],
                        ["Sênior", "Define o conceito visual da campanha, mantém o guia da marca e revisa designers e freelancers.", "Orientar pessoas e planejar a criação do trimestre."],
                        ["Coordenação de criação", "Coordena designers, vídeo e freelancers, prioriza a fila com a mídia e responde pela qualidade e pelo prazo.", "Direção de arte, ou coordenação de conteúdo."],
                    ],
                    "larguras": [1.9, 4.6, 3.3],
                },
                {
                    "tipo": "colunas",
                    "colunas": [
                        {"titulo": "Competências técnicas", "itens": ["Hierarquia que se lê em 1 s.", "Tipografia e grid.", "Edição de vídeo curto.", "Formatos de cada lugar.", "Página no Figma."]},
                        {"titulo": "Comportamento", "itens": ["Deixa o teste decidir.", "Pergunta antes de desenhar.", "Arquivo organizado.", "Avisa cedo o atraso."]},
                        {"titulo": "Ferramentas", "itens": ["Figma e Canva.", "Photoshop e Illustrator.", "CapCut ou Premiere.", "Midjourney ou Firefly.", "Biblioteca de Anúncios."]},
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
            "oque": "A vaga diz o que a pessoa vai produzir, em que volume e para qual canal. \"Designer criativo com olhar apurado\" atrai quem quer fazer identidade visual, não anúncio que vende.",
            "como": [
                "Diga o volume: por exemplo, 10 criativos por semana, 3 vídeos curtos e uma página por mês.",
                "Diga o foco: performance (anúncio e página) ou marca (identidade e materiais).",
                "Exija peças publicadas, com o contexto de cada uma, e não só projetos conceituais.",
            ],
            "pronto": "a vaga cabe numa tela e diz o que a pessoa entrega na primeira semana.",
            "dica": "Conte quantas peças a mídia pediu nos últimos três meses: esse é o volume da vaga.",
        },
        {
            "titulo": "Triar e avaliar o portfólio",
            "oque": "Em design de marketing, o portfólio decide. Você procura peças que venderam alguma coisa, não só peças bonitas. Abra no celular, que é onde o anúncio vai ser visto.",
            "como": [
                "Olhe cada peça por um segundo, como no feed. Dá para dizer o que é, para quem e qual a oferta? Se precisa olhar duas vezes, o anúncio perdeu o clique.",
                "Procure variedade de formato (estático, carrossel, vídeo, página) e de ângulo para o mesmo produto. Dez peças lindas de identidade visual não dizem nada sobre anúncio.",
                "Bom sinal: o contexto de cada peça (objetivo, público, resultado) e versões testadas lado a lado.",
                "Sinal de alerta: só mockup e projeto conceitual, letra pequena demais para o celular, nada publicado de verdade.",
                "Pergunte quais peças são só da pessoa. Em agência, quase tudo é feito a quatro mãos.",
            ],
        },
        {
            "titulo": "Entrevistar",
            "oque": "Uma hora, com o coordenador de conteúdo e o analista de mídia. Depois de cada pergunta, o que você quer ouvir.",
            "como": [
                "**\"Mostre um criativo seu que perdeu um teste. Por que perdeu?\"** Uma hipótese concreta (o produto ficou pequeno na tela, a oferta só aparecia no fim do vídeo) e o que mudou na versão seguinte.",
                "**\"A mídia diz que o seu criativo cansou. O que você faz?\"** Pergunta pelos números (frequência, CTR caindo desde quando) e propõe variações do que funcionava antes de criar do zero.",
                "**\"Como você usa IA no seu trabalho?\"** Para fundo, cenário, variação e rascunho. E o que confere sempre: produto fiel, texto na imagem, mãos e direito de uso.",
                "**\"Como você organiza os arquivos de uma campanha?\"** Padrão de nome, pasta por campanha e formato, arquivo aberto guardado. Parece detalhe; é o que permite fazer uma variação em dez minutos.",
                "**\"O briefing chegou vago na sexta à tarde. O que você faz?\"** Pergunta objetivo, público e oferta antes de abrir o Figma, e combina um prazo que cumpre.",
            ],
        },
        {
            "titulo": "Aplicar o teste prático",
            "oque": "Duas a três horas, com um produto real. Pague o teste ou mantenha curto, e nunca use a peça do candidato sem pagar.",
            "como": [
                "Entregue o briefing: produto, público, oferta, fotos do produto, o guia da marca e o anúncio atual com o CTR dele.",
                "Peça três estáticos com ângulos diferentes em 1080 x 1350, um deles adaptado para 1080 x 1920, e o roteiro quadro a quadro de um vídeo de 15 segundos.",
                "Peça qual testaria primeiro e por quê. Dê de 1 a 5 em leitura em um segundo, marca, ângulos, formatos e raciocínio.",
                "Peça também os arquivos abertos, não só o PNG: camadas e nomes mostram como a pessoa trabalha.",
            ],
            "pronto": "você sabe qual peça dos finalistas subiria amanhã sem retoque.",
            "dica": "Mostre as peças dos finalistas no celular, por um segundo cada, para alguém de fora do marketing. Pergunte o que é e quanto custa. A peça que responde vence.",
        },
        {
            "titulo": "Planejar os primeiros 90 dias",
            "oque": "Organização antes de volume. Combine na primeira semana o que será avaliado no dia 90.",
            "como": [
                "**Até o dia 30:** ler os 20 anúncios com mais investimento, organizar a biblioteca da marca, montar os modelos do Canva e entregar as primeiras variações.",
                "**Até o dia 60:** assumir os criativos de todas as campanhas, com variação pronta antes de o vencedor cansar, e redesenhar uma página com a hipótese escrita.",
                "**Até o dia 90:** um criativo novo vencedor no ar e a leitura mensal dos criativos apresentada ao time.",
            ],
            "pronto": "no dia 90, o designer mostra o que testou, o que ganhou e quanto tempo cada vencedor durou.",
        },
    ],
    "exemplo": {
        "titulo": "A Loja Brisa troca o freelancer por um designer",
        "empresa": BRISA,
        "contexto": BRISA_CONTEXTO,
        "historia": [
            "Dos R$ 30 mil por mês, R$ 20 mil iam para a Meta Ads. Os criativos vinham de um freelancer: 6 peças por mês, em cinco dias úteis. Os dois anúncios campeões rodavam havia seis semanas, com frequência de 4,2, e o ROAS da Meta Ads tinha caído de 4,1 para 3,2.",
            "A sócia abriu a vaga com foco em performance, recebeu 38 portfólios, olhou cada um no celular, entrevistou 5 e passou 3 para o teste prático pago, com as fotos de uma coleção real.",
        ],
        "tabelas": [
            {
                "titulo": "Notas do teste prático (1 a 5)",
                "cabecalho": ["Candidato", "Leitura em 1 s", "Marca", "Ângulos", "Formatos", "Raciocínio", "Total"],
                "linhas": [
                    ["A · 4 anos em estúdio de identidade visual", "3", "5", "2", "3", "3", "16"],
                    ["B · 2 anos em agência de performance", "5", "3", "4", "5", "4", "21"],
                    ["C · 3 anos em marca de moda", "5", "5", "4", "4", "5", "23"],
                ],
                "larguras": [3.6, 1.3, 0.9, 1, 1.1, 1.2, 0.9],
                "numericas": (1, 2, 3, 4, 5, 6),
                "nota": "A candidata C foi a única a mostrar a roupa no corpo, em movimento, como nas fotos que as clientes postavam.",
            }
        ],
        "numeros": [("28", "criativos novos por mês no dia 90; eram 6"), ("2,6", "de frequência média; era 4,2"), ("4,0", "de ROAS na Meta Ads; era 3,2, com a mesma verba")],
        "desfecho": "A Brisa contratou a candidata C. No dia 30, a biblioteca estava organizada e a social media tinha 12 modelos no Canva. No dia 45, a mídia passou a trocar criativo toda semana, sempre com uma variação do vencedor pronta. No dia 90, os mesmos R$ 20 mil na Meta Ads traziam R$ 80 mil em vendas por mês, contra R$ 64 mil antes.",
    },
    "checklist_intro": "Marque conforme avança. Item em branco é tarefa antes da etapa seguinte.",
    "checklist": [
        {"titulo": "Antes de abrir a vaga", "itens": ["Foco definido: performance ou marca", "Volume da semana e do mês escrito", "Indicadores e revisor combinados"]},
        {"titulo": "No processo seletivo", "itens": ["Portfólio visto no celular", "Teste prático pago ou curto, com produto real", "Notas dos finalistas lado a lado"]},
        {"titulo": "Nos primeiros 90 dias", "itens": ["Biblioteca e modelos até o dia 30", "Variação pronta antes de o vencedor cansar", "Leitura dos criativos no dia 90"]},
    ],
    "erros": [
        {"erro": "Contratar designer de marca para fazer performance", "porque": "Identidade visual pede poucas peças perfeitas. Anúncio pede muitas peças boas, rápido.", "faca": "Na vaga e no portfólio, procure volume, formatos e peças publicadas com resultado."},
        {"erro": "Escolher o criativo pelo gosto do dono", "porque": "O que o dono acha bonito nem sempre para o polegar do cliente, e o designer para de arriscar.", "faca": "Combine que o teste decide: duas versões no ar, o CTR escolhe."},
        {"erro": "Pedir \"um criativo\" sem briefing", "porque": "Sem objetivo, público e oferta, a primeira versão vira três rodadas de ajuste.", "faca": "Peça com o Briefing de campanha: objetivo, público, oferta, formato, referências e prazo."},
        {"erro": "Cobrar venda do designer", "porque": "Se a oferta ou a página não convencem, nenhuma imagem resolve.", "faca": "Cobre CTR, retenção, vida útil do criativo e prazo. Venda é meta do gerente de marketing."},
        {"erro": "Achar que a IA dispensa o designer", "porque": "A IA gera rápido, mas erra o produto, a mão, o texto na imagem e a marca.", "faca": "Use a IA para multiplicar o designer: ele gera as opções, escolhe, corrige e garante a marca."},
    ],
    "secoes_fim": [
        {
            "eyebrow": "Pronto para usar",
            "titulo": "Anúncio de vaga para copiar",
            "intro": "Troque o que está entre colchetes. O volume e os indicadores atraem quem cria para vender.",
            "min_mm": 130,
            "blocos": [
                {
                    "tipo": "copiar",
                    "titulo": "Designer de marketing (performance)",
                    "linhas": [
                        "**Sobre nós:** [o que a empresa faz, para quem e um número do momento, por exemplo: investimos R$ 30 mil por mês em mídia e trocamos criativo toda semana].",
                        "",
                        "**O desafio:** os nossos anúncios cansam antes de a próxima peça ficar pronta. Você vai fazer a criação andar no ritmo da mídia, sem perder a marca.",
                        "",
                        "**O que você vai fazer:** criativos estáticos, carrosséis e vídeos curtos para a Meta Ads e o Google Ads; variações dos anúncios vencedores; páginas de destino com o redator; os modelos de peça das redes; a biblioteca da marca.",
                        "",
                        "**O que buscamos:** pelo menos [2] anos criando para anúncio ou e-commerce; portfólio com peças publicadas e o contexto de cada uma; Figma, edição de vídeo curto e uso de IA com critério.",
                        "",
                        "**Diferenciais:** experiência em [setor], página de destino e noção de teste A/B.",
                        "",
                        "**Como medimos o trabalho:** CTR e retenção dos criativos, vida útil dos vencedores e prazo das entregas.",
                        "",
                        "**Modelo:** [remoto, híbrido ou presencial em cidade], [CLT ou PJ], [benefícios].",
                        "",
                        "**Como se candidatar:** envie o portfólio com 5 peças publicadas e uma frase sobre a que mais vendeu para [e-mail] até [data]. O processo tem uma entrevista e um teste prático pago de até 3 horas.",
                    ],
                },
            ],
        },
    ],
    "plataforma": [
        {"onde": "Agentes", "oque": "O Redator de briefing de design transforma o pedido da mídia num briefing completo: objetivo, público, mensagem, formato, referências e o que evitar."},
        {"onde": "Agentes", "oque": "O Analista de criativos aponta o anúncio que está cansando. O Gerador de imagens para anúncios e o Gerador de variações criativas propõem as próximas peças a partir do vencedor; o designer escolhe e finaliza."},
        {"onde": "Inteligência › Dashboards", "oque": "O dashboard Criativos lista os anúncios por CTR, custo e CPM: os que seguram e os que cansaram. É a leitura de segunda do designer com a mídia."},
        {"onde": "Mercado › Concorrentes", "oque": "Os anúncios ativos dos concorrentes mostram o visual que o seu público já está vendo, para a peça não sair igual."},
    ],
    "plataforma_fecho": "Com a Meta Ads conectada em Administração › Integrações, tudo isso usa os anúncios reais da conta.",
    "relacionados": ["organograma", "cargo-redator", "cargo-social-media", "cargo-midia-paga", "briefing", "experimentos"],
}
