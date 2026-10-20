from conteudo.comum import VITTA, VITTA_CONTEXTO, momentos

DOC = {
    "id": "cargo-social-media",
    "arquivo": "cargo-social-media.pdf",
    "tipo": "Cargo",
    "area": "Conteúdo",
    "titulo": "Social media",
    "pergunta": "O que faz um social media e quando a sua empresa precisa de um?",
    "meta": [("Responde a", "Gerente de marketing ou coordenador de conteúdo"), ("Entra no time", "Momento 1 · Começando"), ("É medido por", "Alcance, interação e conteúdo que vira anúncio")],
    "resumo": "O social media faz a marca existir nas redes todo dia e transforma o que o público já aprovou de graça em munição para a mídia paga. Seguidor é consequência: o trabalho é descobrir o que faz o seu cliente parar para ver.",
    "porque": [
        "O Instagram da empresa posta quando sobra tempo, o direct fica dois dias sem resposta e a reclamação de um cliente segue lá, embaixo do anúncio que custou R$ 5 mil. Enquanto isso, a mídia testa criativo do zero, sem saber que o vídeo de bastidor do mês passado teve o triplo do alcance normal.",
        "Um bom social media cuida das duas pontas: publica com constância, responde no prazo e, toda semana, leva à mídia o que funcionou no orgânico para virar anúncio. Você tem alguém assim, ou as redes ficam com a sobra de tempo de quem faz outra coisa?",
    ],
    "momento": {
        "titulo": "Quando este cargo entra no time",
        "texto": "Social media é um dos primeiros cargos de marketing, porque as redes são a vitrine que o cliente olha antes de comprar. O que muda com o tempo é quanto ele acumula.",
        "estagios": momentos(
            {
                "comecando": "Primeira contratação de conteúdo: o generalista que cuida das redes e escreve legendas, e-mails e textos de anúncio. Design com freelancer e modelos no Canva.",
                "crescendo": "Sob o coordenador de conteúdo, com designer e redator ao lado. Larga o texto da mídia paga e foca em redes, comunidade e criadores.",
                "estruturado": "Um ou dois em Marca e conteúdo, por rede ou por marca, com produção de vídeo e gestão de criadores e influenciadores.",
            },
            destaque=("comecando",),
        ),
        "sinais": [
            "A última publicação tem mais de duas semanas, ou sai tudo de uma vez, no mesmo dia.",
            "Mensagens e comentários ficam mais de um dia sem resposta.",
            "A mídia cria anúncio do zero sem olhar o que já funcionou no orgânico.",
            "O dono ou o gerente passa a noite postando e respondendo direct.",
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
                                "Planejar o calendário do mês com a oferta.",
                                "Publicar em cada rede no formato dela.",
                                "Responder comentários e mensagens no prazo e passar ao comercial quem quer comprar.",
                                "Levar à mídia o orgânico acima da média.",
                                "Cuidar de criadores e depoimentos.",
                                "No momento 1, escrever legendas, e-mails e textos de anúncio.",
                            ],
                        },
                        {
                            "titulo": "Entregas da semana e do mês",
                            "itens": [
                                "Por semana, de 4 a 7 publicações no feed e Stories em todo dia útil.",
                                "Por semana, os 3 conteúdos que mais funcionaram, com os números.",
                                "Por mês, o calendário do mês seguinte aprovado até o dia 25.",
                                "Por mês, o relatório das redes: o que cresceu, o que caiu e o que vai testar.",
                            ],
                        },
                    ],
                },
                {
                    "tipo": "tabela",
                    "titulo": "Uma semana típica",
                    "cabecalho": ["Dia", "O que faz"],
                    "linhas": [
                        ["Todo dia", "Três rodadas de resposta a comentários e direct: manhã, almoço e fim da tarde."],
                        ["Segunda", "Lê os números da semana e leva à mídia os 3 conteúdos com potencial de anúncio."],
                        ["Terça", "Grava e produz: bastidor, produto em uso, resposta a uma pergunta frequente."],
                        ["Quarta", "Edita, escreve as legendas e agenda a semana seguinte."],
                        ["Quinta", "Comunidade: comentários em perfis do setor e conversa com criadores."],
                        ["Sexta", "Pauta da próxima semana com o coordenador, olhando as datas e o que está em alta."],
                    ],
                    "larguras": [1.2, 8],
                },
            ],
        },
        {
            "eyebrow": "Indicadores",
            "titulo": "Como saber se está indo bem",
            "intro": "Compare a publicação com a média das últimas 10 do mesmo formato.",
            "blocos": [
                {
                    "tipo": "tabela",
                    "cabecalho": ["Indicador", "O que mostra", "Sinal de alerta"],
                    "linhas": [
                        ["Alcance por publicação", "Se o conteúdo chega além de quem já segue.", "Caindo por um mês com a mesma frequência."],
                        ["Salvamentos e compartilhamentos", "Se o conteúdo tem valor, não só curtida.", "Curtida alta e salvamento perto de zero."],
                        ["Tempo de resposta", "Se quem pergunta é atendido.", "Mensagem com mais de 24 horas sem resposta."],
                        ["Conteúdos que viraram anúncio", "Se o orgânico alimenta a mídia.", "Nenhum no mês, ou nenhum que bateu o anúncio atual."],
                    ],
                    "larguras": [2.6, 3.6, 3.6],
                },
                {
                    "tipo": "nota",
                    "titulo": "O que não cobrar do social media",
                    "texto": "Venda e custo por venda dependem da oferta, da verba e da mídia paga. Seguidor também não é meta sozinho: sorteio e seguidor comprado inflam o número e derrubam o alcance. Cobre alcance, interação de qualidade, tempo de resposta e conteúdo que virou anúncio.",
                    "tom": "atencao",
                },
            ],
        },
        {
            "eyebrow": "O elo com a mídia",
            "titulo": "Como o orgânico alimenta a mídia paga",
            "intro": "O orgânico é o laboratório mais barato da empresa: o público vota de graça em cada publicação. O social media separa o que ganhou o voto e a mídia põe verba atrás. Uma regra simples: o que tem o dobro do alcance médio das últimas 10 publicações, medido em 48 horas, vai para a reunião de segunda.",
            "blocos": [
                {
                    "tipo": "tabela",
                    "cabecalho": ["Sinal no orgânico", "O que mostra", "Vira na mídia"],
                    "linhas": [
                        ["Compartilhamentos acima da média", "O conteúdo fala por quem compartilha.", "Anúncio de descoberta para público novo, com a mesma abertura."],
                        ["Salvamentos acima da média", "Utilidade: a pessoa quer voltar a ver.", "Carrossel ou vídeo de consideração, com a oferta no fim."],
                        ["Comentários com pergunta de compra", "Desejo ou objeção dito com as palavras do cliente.", "Anúncio que responde à pergunta, e o texto da página."],
                        ["Muita gente passa dos 3 segundos", "O gancho do vídeo funciona.", "O mesmo gancho em variações do anúncio vencedor."],
                    ],
                    "larguras": [2.6, 3.2, 4],
                },
                {"tipo": "nota", "titulo": "Na prática, no Gerenciador de Anúncios", "texto": "Use a publicação existente como anúncio, e não uma cópia: curtidas e comentários vêm junto e servem de prova. Com criador, use o anúncio de parceria, que roda pelo perfil dele. Na volta, a mídia conta o que o anúncio ensinou e a pauta seguinte usa isso."},
            ],
        },
        {
            "eyebrow": "Carreira",
            "titulo": "Do júnior ao coordenador",
            "intro": "O caminho vai da publicação para a estratégia de conteúdo: coordenação de conteúdo, ou especialização em comunidade, criadores ou vídeo.",
            "blocos": [
                {
                    "tipo": "tabela",
                    "cabecalho": ["Nível", "O que já faz sozinho", "Próximo passo"],
                    "linhas": [
                        ["Júnior", "Publica a pauta aprovada, responde com o roteiro de respostas e segue o guia da marca.", "Propor pautas e ler os números de cada publicação."],
                        ["Pleno", "Monta o calendário, grava e edita, lê os números e escolhe o que levar à mídia.", "Conduzir criadores e defender uma pauta com dado."],
                        ["Sênior", "Define a linha editorial de cada rede, cuida de crise e reputação e orienta quem publica.", "Orientar pessoas e planejar o trimestre."],
                        ["Coordenação de conteúdo", "Coordena social media, designer e redator, prioriza a fila e responde pela marca nas redes.", "Gerência de marketing, ou especialização em marca."],
                    ],
                    "larguras": [1.9, 4.6, 3.3],
                },
                {
                    "tipo": "colunas",
                    "colunas": [
                        {"titulo": "Competências técnicas", "itens": ["Linguagem de cada rede.", "Gravar e editar no celular.", "Ler alcance e retenção.", "Texto curto com voz da marca.", "Datas do varejo."]},
                        {"titulo": "Comportamento", "itens": ["Constância acima de inspiração.", "Calma com reclamação.", "Curiosidade por tendência.", "Avisa cedo o que viralizou."]},
                        {"titulo": "Ferramentas", "itens": ["Meta Business Suite.", "mLabs ou Etus.", "CapCut e Canva.", "TikTok Studio.", "Reportei ou planilha."]},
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
            "oque": "A vaga diz quais redes, quanto conteúdo e se a pessoa também escreve para a mídia. \"Social media criativo e antenado\" atrai muita gente que só posta.",
            "como": [
                "Diga as redes e o volume: por exemplo, Instagram e TikTok, 5 publicações por semana e Stories em todo dia útil.",
                "Diga se a pessoa grava e aparece, ou se dirige quem aparece (a dentista, o vendedor, o dono).",
                "No momento 1, diga que a vaga inclui legendas, e-mails e textos de anúncio.",
            ],
            "pronto": "a vaga cabe numa tela e diz o que a pessoa publica na primeira semana.",
        },
        {
            "titulo": "Triar currículo e perfis",
            "oque": "Peça os perfis que a pessoa cuidou, com o antes e o depois. Print de post que deu certo não basta.",
            "como": [
                "Abra cada perfil e role três meses: há constância? A voz é a mesma de um post para o outro?",
                "Bom sinal: números com contexto (alcance médio, o post que funcionou e por quê) e algum conteúdo que virou anúncio.",
                "Sinal de alerta: só seguidores como resultado, sorteio como estratégia, nenhum vídeo.",
                "Leia os comentários: quem respondia, em quanto tempo e com que tom.",
            ],
        },
        {
            "titulo": "Entrevistar",
            "oque": "Uma hora, com quem lidera conteúdo e alguém da mídia. Depois de cada pergunta, o que você quer ouvir.",
            "como": [
                "**\"Qual conteúdo seu funcionou acima do normal? Por quê?\"** O número comparado com a média, a hipótese (gancho, tema, formato) e o que fez depois.",
                "**\"Como você decide o que vira anúncio?\"** Um critério com número (o dobro do alcance médio, salvamentos, perguntas de compra) e a conversa com a mídia.",
                "**\"Um cliente reclama num post com 200 comentários. O que você faz?\"** Responde rápido e em público, leva ao privado para resolver e avisa o atendimento. Não apaga.",
                "**\"Como você usa IA?\"** Para pauta, legenda e roteiro, conferindo o tom, os fatos e se a tendência é real.",
            ],
        },
        {
            "titulo": "Aplicar o teste prático",
            "oque": "Duas a três horas, com o perfil real da empresa. Pague o teste ou mantenha curto, e nunca publique o material do candidato sem pagar.",
            "como": [
                "Entregue os números (ou prints) das últimas 30 publicações, a oferta do mês e o guia da marca.",
                "Peça a pauta de uma semana (5 publicações com formato, gancho e legenda), o roteiro de um vídeo de 30 segundos e as 2 publicações que levaria à mídia, e por quê.",
                "Dê de 1 a 5 em leitura dos números, ganchos, voz da marca, formatos e raciocínio.",
            ],
            "pronto": "você sabe qual pauta dos finalistas iria ao ar na segunda.",
            "dica": "Quem escolhe as 2 publicações para a mídia pela curtida ainda não entendeu o jogo.",
        },
        {
            "titulo": "Planejar os primeiros 90 dias",
            "oque": "Constância antes de crescimento. Combine na primeira semana o que será avaliado no dia 90.",
            "como": [
                "**Até o dia 30:** ler os últimos três meses das redes, montar o roteiro de respostas com o atendimento e publicar com constância.",
                "**Até o dia 60:** calendário do mês aprovado no dia 25 e a lista de segunda para a mídia funcionando.",
                "**Até o dia 90:** dois conteúdos orgânicos viraram anúncio, um deles batendo o anúncio atual.",
            ],
            "pronto": "no dia 90, o social media mostra, com números, o que funcionou e o que virou anúncio.",
        },
    ],
    "exemplo": {
        "titulo": "A Clínica Vitta contrata a primeira social media",
        "empresa": VITTA,
        "contexto": VITTA_CONTEXTO,
        "historia": [
            "O Instagram da Vitta era da agência: três posts por semana com foto de banco de imagem e o direct parado depois das 18 horas. A resposta levava 19 horas, e cada conversa no WhatsApp custava R$ 38 em anúncio.",
            "A gerente contratou uma social media com uma regra: vídeo com o dobro do alcance médio vai para a agência na segunda.",
        ],
        "tabelas": [
            {
                "titulo": "Os 90 dias e o resultado",
                "cabecalho": ["Período", "O que fez", "Resultado"],
                "linhas": [
                    ["Dias 1 a 30", "Roteiro de respostas com a recepção. Vídeos curtos das dentistas respondendo dúvidas.", "Resposta no direct de 19 para 2 horas."],
                    ["Dias 31 a 60", "O vídeo \"clareamento dói?\" teve 4 vezes o alcance médio e foi para a mídia.", "Virou o anúncio mais barato da conta."],
                    ["Dias 61 a 90", "Mais três vídeos de dúvida viraram anúncio, com pauta tirada do direct.", "Custo por conversa de R$ 38 para R$ 29."],
                ],
                "larguras": [1.4, 5, 3],
            }
        ],
        "numeros": [("R$ 29", "por conversa no WhatsApp no dia 90; era R$ 38"), ("414", "conversas por mês com os mesmos R$ 12 mil; eram 316"), ("2 horas", "de tempo de resposta no direct; eram 19")],
        "desfecho": "A agência parou de criar anúncio do zero: quatro dos seis anúncios no ar no dia 90 tinham nascido no orgânico, e todo depoimento de paciente foi ao ar com autorização por escrito e dentro das regras do conselho de odontologia. A gerente deixou de responder direct à noite e passou a cuidar da agenda das duas unidades com a recepção.",
    },
    "checklist_intro": "Marque conforme avança. Item em branco é tarefa antes da etapa seguinte.",
    "checklist": [
        {"titulo": "Antes de abrir a vaga", "itens": ["Redes e volume da semana escritos", "Combinado se a vaga inclui texto da mídia", "Regra do orgânico para a mídia definida"]},
        {"titulo": "No processo seletivo", "itens": ["Perfis vistos com três meses de histórico", "Teste prático com o perfil real", "Notas dos finalistas lado a lado"]},
        {"titulo": "Nos primeiros 90 dias", "itens": ["Roteiro de respostas até o dia 30", "Lista de segunda para a mídia até o dia 60", "Dois conteúdos viraram anúncio até o dia 90"]},
    ],
    "erros": [
        {"erro": "Medir pelo número de seguidores", "porque": "Sorteio e seguidor comprado inflam o número e derrubam o alcance, porque a rede mostra o post a quem não interage.", "faca": "Meça alcance, salvamentos, compartilhamentos e conteúdo que virou anúncio."},
        {"erro": "Orgânico e mídia sem conversa", "porque": "A mídia testa do zero o que o orgânico já provou de graça.", "faca": "Reunião de segunda: a social media leva os 3 melhores conteúdos e a mídia decide quais viram anúncio."},
        {"erro": "Contratar júnior e esperar estratégia", "porque": "Sozinho, o júnior publica o que pedem e ninguém decide a linha editorial.", "faca": "No momento 1, quem decide a pauta é o gerente. O júnior executa com o calendário aprovado."},
        {"erro": "Apagar comentário negativo", "porque": "Quem viu o comentário vê o sumiço, e a reclamação vai para o Reclame Aqui.", "faca": "Responda em público com calma, resolva no privado e avise o atendimento."},
    ],
    "secoes_fim": [
        {
            "eyebrow": "Pronto para usar",
            "titulo": "Anúncio de vaga para copiar",
            "intro": "Troque o que está entre colchetes. Dizer que o orgânico alimenta a mídia atrai quem pensa em resultado.",
            "min_mm": 130,
            "blocos": [
                {
                    "tipo": "copiar",
                    "titulo": "Social media",
                    "linhas": [
                        "**Sobre nós:** [o que a empresa faz, para quem e um número do momento, por exemplo: duas unidades, agenda pelo WhatsApp e R$ 12 mil por mês em anúncios].",
                        "",
                        "**O desafio:** as nossas redes postam sem constância e o que funciona no orgânico não chega aos anúncios. Você vai mudar as duas coisas.",
                        "",
                        "**O que você vai fazer:** calendário e publicações no [Instagram e TikTok]; vídeos curtos gravados com o time; respostas a comentários e mensagens; a lista semanal do que vira anúncio; [legendas, e-mails e textos de anúncio].",
                        "",
                        "**O que buscamos:** pelo menos [1] ano cuidando de redes de empresa, com números para mostrar; gravação e edição no celular; texto curto e sem erro.",
                        "",
                        "**Diferenciais:** experiência em [setor], trabalho com criadores e noção de mídia paga.",
                        "",
                        "**Como medimos o trabalho:** alcance, salvamentos e compartilhamentos, tempo de resposta e conteúdos que viraram anúncio.",
                        "",
                        "**Modelo:** [remoto, híbrido ou presencial em cidade], [CLT ou PJ], [benefícios].",
                        "",
                        "**Como se candidatar:** envie os perfis que você cuidou e o conteúdo de que mais se orgulha, com o número dele, para [e-mail] até [data]. O processo tem uma entrevista e um teste prático pago de até 3 horas.",
                    ],
                },
            ],
        },
    ],
    "plataforma": [
        {"onde": "Agentes", "oque": "O Planejador de conteúdo monta a pauta de quatro semanas por canal a partir da oferta, do público e dos ganchos que já funcionam na mídia paga."},
        {"onde": "Agentes", "oque": "O Criador de peças para redes sociais gera peças de publicação e de Stories a partir da pauta. O Redator de anúncios e mensagens ajuda nas legendas."},
        {"onde": "Inteligência › Dashboards", "oque": "O dashboard Criativos mostra os anúncios que seguram o CTR. Com o GA4 conectado, o Pago vs orgânico mostra o tráfego que as redes levam ao site."},
        {"onde": "Mercado › Tendências", "oque": "O que está em alta no seu mercado, para a pauta da semana."},
    ],
    "plataforma_fecho": "Com a Meta Ads conectada em Administração › Integrações, tudo isso usa os anúncios reais da conta.",
    "relacionados": ["organograma", "cargo-designer", "cargo-redator", "cargo-midia-paga", "planejamento-campanhas"],
}
