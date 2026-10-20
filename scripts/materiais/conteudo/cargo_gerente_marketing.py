from conteudo.comum import NEXO, NEXO_CONTEXTO, momentos

DOC = {
    "id": "cargo-gerente-marketing",
    "arquivo": "cargo-gerente-de-marketing.pdf",
    "tipo": "Cargo",
    "area": "Gestão",
    "titulo": "Gerente de marketing",
    "pergunta": "O que faz um gerente de marketing e quando a sua empresa precisa de um?",
    "meta": [("Responde a", "Dono, CEO ou diretoria"), ("Entra no time", "Momento 1 · Começando"), ("É medido por", "Receita ou leads do marketing contra a meta do mês")],
    "resumo": "O gerente de marketing transforma a meta de venda da empresa em metas, verba e prioridades do time, e responde pelo mês. Não é quem faz tudo: é quem decide o que fica para depois.",
    "porque": [
        "O sintoma aparece na reunião de diretoria. Alguém pergunta quanto o marketing trouxe no trimestre e ouve três respostas: a agência fala de ROAS, o social media fala de alcance, o comercial diz que o lead veio fraco. A verba muda pelo WhatsApp do dono, a reunião de segunda termina em lista de tarefas e ninguém sabe se o marketing deu lucro.",
        "Quando entra alguém que responde pela soma, a conversa muda. Em vez de \"postamos 20 vezes e o alcance subiu\", você ouve: \"vendemos R$ 112 mil pela mídia com R$ 30 mil; o custo por venda ficou 8% acima do combinado por causa do frete, e o comercial já está na régua de carrinho\". Você tem alguém assim? Se hoje o dono faz esse papel nas horas vagas, o cargo existe, só está acumulado.",
    ],
    "momento": {
        "titulo": "Quando este cargo entra no time",
        "texto": "É o primeiro cargo do marketing, mesmo quando ainda opera. De um momento para outro muda quanto ele põe a mão na conta e quanto ele só decide.",
        "estagios": momentos(
            {
                "comecando": "Primeira contratação, ou o dono no papel. Ainda opera um pouco (e-mail, uma campanha) e cuida dos parceiros de design, site e vídeo.",
                "crescendo": "Para de operar. Lidera as coordenações de growth e de conteúdo, negocia a verba com a diretoria e conduz a reunião semanal.",
                "estruturado": "Vira diretor de marketing, com quatro áreas e metas próprias. Cuida de receita, margem e marca; a operação fica com as áreas.",
            },
            destaque=("comecando",),
        ),
        "sinais": [
            "O dono passa mais tempo decidindo anúncio e post do que cuidando da empresa.",
            "Cada pessoa ou agência mede um número diferente, e ninguém junta tudo numa conta só.",
            "A verba muda de um mês para outro sem uma meta de venda por trás.",
            "A reunião de marketing termina com lista de tarefas, e não com decisões.",
        ],
    },
    "secoes_antes_passos": [
        {
            "eyebrow": "O cargo",
            "titulo": "O que faz no dia a dia",
            "intro": "Pouco do trabalho é dentro de ferramenta. O mês passa entre a conta da meta, o time e a diretoria.",
            "blocos": [
                {
                    "tipo": "colunas",
                    "colunas": [
                        {"titulo": "Responsabilidades", "itens": [
                            "Transformar a meta de venda em metas do mês: verba, resultado, CPA e ROAS.",
                            "Dividir a verba entre canais e rever o ritmo toda semana.",
                            "Escolher o que o time faz agora e o que espera.",
                            "Combinar oferta, datas e lead com o comercial.",
                            "Contratar, treinar e cobrar o time e os parceiros.",
                        ]},
                        {"titulo": "Entregas da semana e do mês", "itens": [
                            "Metas do mês aprovadas antes do dia 1.",
                            "Reunião semanal com uma decisão por meta fora do ritmo.",
                            "Fechamento mensal para a diretoria, em uma página.",
                            "Plano do trimestre com três prioridades.",
                        ]},
                    ],
                },
                {
                    "tipo": "tabela",
                    "titulo": "Uma semana típica",
                    "cabecalho": ["Dia", "O que faz"],
                    "linhas": [
                        ["Segunda", "Lê o Início e o relatório da semana. Separa as metas fora do ritmo e prepara a pauta."],
                        ["Terça", "Reunião de resultados com o time, uma hora, com dono e prazo para cada decisão."],
                        ["Quarta", "Conversa individual de 30 minutos com cada pessoa do time e com os parceiros."],
                        ["Quinta", "Alinha oferta, datas e qualidade do lead com o comercial. Aprova os criativos da semana seguinte."],
                        ["Sexta", "Manda à diretoria o resumo da semana em cinco linhas e fecha as prioridades da próxima."],
                        ["Fim do mês", "Fecha o mês com a diretoria e aprova as metas e a verba do mês seguinte."],
                    ],
                    "larguras": [1, 6],
                },
            ],
        },
        {
            "eyebrow": "Indicadores",
            "titulo": "Como saber se está indo bem",
            "intro": "É o único cargo do marketing que responde pela soma. Cobre o resultado do conjunto, não o de cada canal.",
            "blocos": [
                {
                    "tipo": "tabela",
                    "cabecalho": ["Indicador", "O que mostra", "Sinal de alerta"],
                    "linhas": [
                        ["Receita ou leads do marketing contra a meta", "Se o marketing entrega a parte dele da venda", "Abaixo da meta dois meses seguidos, sem plano novo"],
                        ["CPA ou CPL médio e ROAS", "Se a venda vem a um custo que deixa lucro", "Meta batida com o CPA acima do máximo"],
                        ["Verba contra o orçamento", "Se o dinheiro aprovado é usado como combinado", "Mais de 10% de diferença sem aviso"],
                        ["Receita da base", "Se o marketing também vende para quem já comprou", "Toda a venda depende de comprar mídia"],
                        ["Time e prazos", "Se as entregas saem e as pessoas ficam", "Duas saídas no mesmo semestre"],
                    ],
                    "larguras": [1.8, 2.4, 2.4],
                },
                {"tipo": "nota", "titulo": "O que não cobrar dele", "tom": "atencao", "texto": "Venda perdida porque o comercial não ligou para o lead, preço e margem que a diretoria definiu, e o detalhe de cada campanha, que é do analista. Cobre que ele **diga cedo**, com a conta, quando a meta não fecha com a verba aprovada."},
            ],
        },
        {
            "eyebrow": "Carreira",
            "titulo": "Da coordenação à diretoria",
            "intro": "Quase todo gerente veio de uma especialidade: mídia, conteúdo, CRM ou produto. O que muda de um nível para outro é o tamanho do que ele decide sem a diretoria e quanto ele deixa de operar.",
            "min_mm": 90,
            "blocos": [
                {
                    "tipo": "tabela",
                    "cabecalho": ["Nível", "O que já faz sozinho", "Próximo passo"],
                    "linhas": [
                        ["**Coordenação**, 5 anos ou mais", "Lidera de 2 a 4 pessoas numa frente (growth ou conteúdo) e responde por uma meta.", "Responder pela soma dos canais e pela verba."],
                        ["**Gerência**", "Monta as metas do mês, divide a verba, contrata e presta contas à diretoria.", "Planejar o ano e negociar o orçamento com o financeiro."],
                        ["**Head de marketing ou growth**", "Responde pela receita do marketing, desenha o time e escolhe agências e ferramentas.", "Cuidar de margem, marca e mais de uma frente."],
                        ["**Diretoria**", "Cuida de receita, margem e marca, com áreas e gerentes próprios.", "Diretoria executiva ou sociedade."],
                    ],
                    "larguras": [1.5, 3.2, 2.3],
                },
                {
                    "tipo": "colunas",
                    "colunas": [
                        {"titulo": "Competências técnicas", "itens": ["Funil de ponta a ponta, da mídia à recompra", "Conta de margem, CPA máximo e ROAS mínimo", "Planejamento de metas e de verba", "Leitura de dashboard e de teste"]},
                        {"titulo": "Comportamento", "itens": ["Decide com dado incompleto e revê sem drama", "Diz não, com o motivo", "Explica número para quem não é de marketing", "Dá retorno direto ao time toda semana"]},
                        {"titulo": "Ferramentas", "itens": ["Google Sheets ou Excel", "GA4, Looker Studio ou Power BI", "RD Station, HubSpot ou Pipedrive", "Notion, Trello ou Asana para o time"]},
                    ],
                },
            ],
        },
    ],
    "passos_titulo": "Como contratar e fazer dar certo",
    "passos_intro": "Da vaga ao fim do terceiro mês, em seis a oito semanas de processo. Para este cargo, o estudo de caso apresentado ao dono é a etapa que decide.",
    "fluxo": ["Escrever a vaga", "Triar", "Entrevistar", "Teste prático", "Primeiros 90 dias"],
    "passos": [
        {
            "titulo": "Escrever a vaga",
            "oque": "Diga a meta, o momento da empresa e o time que a pessoa vai liderar. Vaga de gerente sem meta atrai quem quer o cargo, e não quem quer responder por um número.",
            "como": [
                "Ponha a meta de venda do ano e a parte que vem do marketing (ex.: R$ 4 milhões, 40% pelo digital).",
                "Diga o time e os parceiros que ele herda: dois analistas, uma agência de mídia, um designer freelancer.",
                "Diga quanto ele ainda vai operar. No momento 1, ele põe a mão na conta; escrever isso evita frustração dos dois lados.",
                "Ponha a faixa salarial e a quem ele responde.",
            ],
            "pronto": "quem lê sabe a meta, o time, quanto vai operar e o salário.",
        },
        {
            "titulo": "Triar",
            "oque": "Procure quem já respondeu por número, e não só por campanha. \"Responsável pelo marketing da empresa\" não diz nada; \"levei a receita do digital de R$ 180 mil para R$ 310 mil por mês com o mesmo time\" diz.",
            "como": [
                "Peça no formulário a maior meta pela qual a pessoa respondeu e o tamanho do time que liderou.",
                "Prefira quem já viveu o seu momento. Quem veio de multinacional costuma travar sem estrutura; quem só viveu startup pode estranhar processo.",
                "Desconfie de currículo com marcas e prêmios e nenhum número de venda.",
            ],
            "pronto": "você tem de 5 a 8 nomes e conversou 30 minutos com cada um.",
        },
        {
            "titulo": "Entrevistar",
            "oque": "Cinco perguntas, com nota de 1 a 5 logo depois de cada resposta. Faça pelo menos uma conversa com o dono presente.",
            "como": [
                "**\"É dia 10 do último mês e a meta do trimestre não vai fechar. O que você faz?\"** Espere ouvir: avisar a diretoria agora, com o tamanho do buraco; buscar o que rende rápido (base, remarketing, oferta); não queimar margem para salvar o número. Desconfie de \"aumento a verba\".",
                "**\"Como você chega à meta de marketing a partir da meta de venda?\"** Espere a conta: receita, ticket médio, vendas, conversão, custo máximo por venda e verba. Quem não chega a um CPA máximo não sabe se o marketing dá lucro.",
                "**\"Agência, freelancer ou contratar: como você decide?\"** Espere: contrata o que é semanal e ligado à meta; terceiriza o que é por projeto ou pede um especialista raro.",
                "**\"Me conte uma pessoa que você precisou desligar.\"** Espere um caso concreto: o que foi combinado antes, as conversas e o prazo dado.",
                "**\"O que você não faria nos primeiros 30 dias?\"** Espere: não trocar time, agência nem estrutura de conta antes de entender o número.",
            ],
        },
        {
            "titulo": "Teste prático",
            "oque": "Um estudo de caso de três horas, apresentado em 20 minutos para você e o dono. Pague o estudo e use dados de exemplo ou de um trimestre antigo, nunca um problema aberto do seu negócio.",
            "como": [
                "Mande três meses de números (verba por canal, vendas, ticket, CPA e receita da base) e a meta do próximo trimestre, sem o nome da empresa.",
                "Peça o diagnóstico em uma página, a meta do mês seguinte quebrada em verba e CPA, e as três prioridades do trimestre com o que fica para depois.",
                "Avalie de 1 a 5: conta (fecha?), prioridade (segue o dado?) e clareza (o dono entendeu sem tradução?).",
            ],
        },
        {
            "titulo": "Primeiros 90 dias",
            "oque": "Combine as entregas antes do primeiro dia. O primeiro mês é de escuta e diagnóstico: quem chega trocando tudo costuma repetir o plano do emprego anterior.",
            "como": [
                "**Até 30 dias:** conversa com cada pessoa do time, com o comercial e com os parceiros; diagnóstico do funil e das metas; primeira reunião semanal conduzida por ele.",
                "**Até 60 dias:** metas do mês escritas por ele, com verba por canal, e decisões da reunião semanal registradas.",
                "**Até 90 dias:** plano do trimestre aprovado pela diretoria e primeiro fechamento mensal apresentado por ele.",
            ],
            "pronto": "no dia 90, a diretoria pergunta ao gerente, e não ao dono, como foi o mês.",
        },
    ],
    "exemplo": {
        "titulo": "A Nexo contrata o primeiro gerente de marketing",
        "empresa": NEXO,
        "contexto": NEXO_CONTEXTO,
        "historia": [
            "Na Nexo, o sócio comercial liderava as cinco pessoas de marketing nas horas vagas. A mídia trazia 300 demonstrações por mês, a R$ 150 cada, mas só 20% viravam cliente: 60 por mês, a R$ 750 de mídia por cliente. O marketing comemorava o volume e o comercial reclamava da qualidade. O sócio abriu a vaga com a meta (dobrar a receita nova em um ano), o time e a faixa salarial. Vieram 92 currículos; 7 fizeram a conversa de 30 minutos e 3 chegaram ao estudo de caso.",
        ],
        "tabelas": [
            {
                "titulo": "Os três finalistas",
                "cabecalho": ["Candidato", "Experiência", "Entrevista", "Estudo", "Total", "O que pesou"],
                "linhas": [
                    ["Marina", "Coordenadora de growth em software de RH, time de 4", "4,3", "4,6", "8,9", "Fez a meta pelo custo por cliente e quis medir demonstração que vira venda"],
                    ["Carlos", "Gerente de marca em indústria de alimentos, time de 12", "4,4", "3,2", "7,6", "Ótimo com a diretoria; nunca viveu venda com demonstração"],
                    ["Thiago", "Analista de mídia sênior, sem experiência liderando", "3,4", "4,0", "7,4", "Diagnóstico de mídia forte; o plano parou no Google Ads"],
                ],
                "larguras": [1.1, 2.5, 1.1, 0.9, 0.9, 3.1],
                "numericas": (2, 3, 4),
                "nota": "Notas de 1 a 5: a média das cinco perguntas e a dos três critérios do estudo. O total é a soma das duas.",
            }
        ],
        "numeros": [("R$ 616", "de mídia por cliente no dia 90 (era R$ 750)"), ("73", "clientes novos por mês (eram 60)"), ("28%", "das demonstrações viram cliente (eram 20%)")],
        "desfecho": "A Nexo contratou a Marina. No primeiro mês ela não mexeu na verba: viu com o comercial que muitas demonstrações vinham de buscas como \"planilha de academia grátis\", cortou esses termos e escreveu o que é lead qualificado. Com os mesmos R$ 45 mil, as demonstrações caíram para 260, e 28% delas viraram cliente.",
    },
    "checklist_titulo": "Antes, durante e depois da contratação",
    "checklist": [
        {"titulo": "Antes de abrir a vaga", "itens": ["Meta de venda do ano e a parte do marketing", "Time e parceiros que ele vai liderar", "Quanto vai operar, escrito na vaga", "Faixa salarial e estudo de caso prontos"]},
        {"titulo": "No processo seletivo", "itens": ["Conversa de 30 minutos antes da entrevista", "Cinco perguntas com nota de 1 a 5", "Estudo de caso apresentado ao dono", "Referência de um gestor e de alguém que ele liderou"]},
        {"titulo": "Nos primeiros 90 dias", "itens": ["Acesso a todas as contas e números no dia 1", "Diagnóstico do funil no mês 1", "Metas do mês escritas por ele no mês 2", "Plano do trimestre aprovado no mês 3"]},
    ],
    "erros": [
        {"erro": "Contratar um executor com título de gerente", "porque": "A empresa precisa de quem decide, mas paga e cobra como analista.", "faca": "Se a vaga é quase toda operação, chame de analista sênior. Gerente decide meta, verba e prioridade."},
        {"erro": "Dar a meta sem dar a verba e o time", "porque": "Ele responde por um número que não controla e sai em seis meses.", "faca": "Aprove meta, verba e quem ele lidera juntos, no mesmo documento."},
        {"erro": "O dono continuar mandando pelo WhatsApp", "porque": "O time recebe duas ordens e segue a de quem paga o salário.", "faca": "Pedido do dono passa pelo gerente, e os dois conversam uma vez por semana."},
        {"erro": "Contratar pela marca do currículo", "porque": "Quem veio de multinacional costuma depender de estrutura que a sua empresa ainda não tem.", "faca": "Contrate quem já viveu o seu momento, com número de venda para mostrar."},
    ],
    "secoes_fim": [
        {
            "eyebrow": "Pronto para usar",
            "titulo": "Anúncio de vaga para copiar",
            "intro": "Troque o que está entre colchetes. Mantenha a meta, o time e a faixa salarial: são os três dados que filtram os candidatos certos.",
            "min_mm": 125,
            "blocos": [
                {
                    "tipo": "copiar",
                    "titulo": "Gerente de marketing",
                    "linhas": [
                        "**Gerente de marketing** · [cidade, híbrido ou remoto]",
                        "",
                        "**Sobre a [empresa].** [Duas linhas: o que vendemos, para quem, onde e o tamanho da empresa.]",
                        "",
                        "**O desafio.** Queremos [vender R$ X por ano, Y% pelo digital]. Investimos [R$ 30 mil] por mês em mídia e você vai responder pela meta do marketing, pela verba e pelo time.",
                        "",
                        "**O que você vai fazer.** Transformar a meta de venda em metas do mês. Dividir a verba entre canais. Liderar [dois analistas e um designer] e os parceiros [agência de mídia]. Conduzir a reunião semanal e o fechamento com a diretoria.",
                        "",
                        "**O que buscamos.** Pelo menos [5] anos em marketing, dois deles liderando gente e respondendo por meta de venda ou de leads, com números que você consiga mostrar. Conforto com a conta de margem e clareza para dizer não, com o motivo.",
                        "",
                        "**Diferenciais.** Experiência em [setor ou modelo de venda]. Já ter montado um time do zero.",
                        "",
                        "**O que oferecemos.** [CLT ou PJ], R$ [faixa salarial], [benefícios], [modelo de trabalho].",
                        "",
                        "**Como se candidatar.** Mande o currículo e conte em poucas linhas a maior meta pela qual você já respondeu, o tamanho do time e o resultado, com o número. As melhores candidaturas fazem uma conversa de 30 minutos e um estudo de caso pago.",
                    ],
                },
            ],
        },
    ],
    "plataforma": [
        {"onde": "Início", "oque": "As metas do mês com o ritmo e os achados que pedem atenção, num lugar só, para a pauta de segunda."},
        {"onde": "Inteligência › Metas", "oque": "Cada meta com o seu dono. O Início avisa quando uma delas sai do ritmo, antes do fechamento."},
        {"onde": "Inteligência › Relatórios", "oque": "O resumo da semana chega por e-mail para o gerente e para a diretoria, sem montar slide."},
        {"onde": "Agentes", "oque": "O Criador de diagnóstico executivo resume o mês; o Criador de plano de marketing monta o trimestre; o Criador de apresentação de resultados prepara o fechamento."},
    ],
    "plataforma_fecho": "Com a Meta Ads conectada em Administração › Integrações, o gerente lê o mês sem pedir planilha.",
    "relacionados": ["organograma", "cargo-midia-paga", "cargo-growth", "reuniao-resultados", "planejamento-campanhas"],
}
