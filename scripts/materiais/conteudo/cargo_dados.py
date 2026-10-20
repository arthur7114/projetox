from conteudo.comum import NEXO, NEXO_CONTEXTO, momentos

DOC = {
    "id": "cargo-dados",
    "arquivo": "cargo-analista-de-dados.pdf",
    "tipo": "Cargo",
    "area": "Dados",
    "titulo": "Analista de dados de marketing",
    "pergunta": "O que faz um analista de dados de marketing e quando a sua empresa precisa de um?",
    "meta": [("Responde a", "Diretor ou gerente de marketing"), ("Entra no time", "Momento 3 · Estruturado"), ("É medido por", "Número confiável, painel usado e resposta rápida")],
    "resumo": "O analista de dados garante que o time decide com número confiável: cada venda ligada à campanha que a trouxe, um painel que todo mundo lê igual e respostas em horas, não em semanas. Ele não produz número; produz confiança no número.",
    "porque": [
        "A reunião de resultados começa e a Meta Ads diz 412 vendas, o Google Ads diz 260, o GA4 diz 380 e a loja diz 590. Somadas, as plataformas venderam mais do que a loja. Cada área traz o seu print, meia hora vai embora discutindo qual número está certo e a decisão de verba fica para a semana que vem.",
        "Com um analista de dados, cada número tem dono e definição: o que é venda, de onde veio, em que janela de atribuição. O rastreamento é conferido toda semana, o painel abre antes da reunião e a pergunta \"quanto a campanha de Dia das Mães trouxe de cliente novo?\" tem resposta no mesmo dia. Você tem alguém assim, ou o número é de quem fizer o print mais bonito?",
    ],
    "momento": {
        "titulo": "Quando este cargo entra no time",
        "texto": "Antes do momento 3, o dado é acumulado por quem opera, com ajuda de um especialista por projeto. O analista dedicado entra quando várias áreas dependem do mesmo número.",
        "estagios": momentos(
            {
                "comecando": "Acumulado pelo analista de mídia, com um freelancer por projeto para instalar o GA4, o Tag Manager e a conversão da Meta Ads.",
                "crescendo": "Acumulado pelo analista de growth, que cuida do rastreamento e dos painéis. Um especialista de fora revisa a medição a cada trimestre.",
                "estruturado": "Área de Dados com um analista dedicado, que atende aquisição, CRM e conteúdo. Com várias marcas ou lojas, vira time de 2.",
            },
            destaque=("estruturado",),
        ),
        "sinais": [
            "Cada área chega à reunião com um número diferente para a mesma coisa.",
            "As plataformas, somadas, dizem que venderam mais do que a loja vendeu.",
            "Ninguém sabe dizer se a conversão do site está sendo medida hoje.",
            "Uma pergunta simples sobre o mês passado leva mais de uma semana para ter resposta.",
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
                                "Manter o GA4, o Tag Manager, o pixel e a API de Conversões.",
                                "Garantir UTM no padrão em toda campanha.",
                                "Montar e manter os painéis do time.",
                                "Conciliar mídia, site, loja e CRM, e explicar a diferença.",
                                "Apoiar os testes: amostra, duração e leitura.",
                                "Responder as perguntas do time, com a consulta guardada.",
                            ],
                        },
                        {
                            "titulo": "Entregas da semana e do mês",
                            "itens": [
                                "Por semana, a checagem do rastreamento: eventos, UTMs e conversões.",
                                "Por semana, o painel atualizado antes da reunião de resultados.",
                                "Por mês, a conciliação entre plataformas, GA4 e loja ou CRM.",
                                "Por mês, uma análise a fundo pedida pela gerência.",
                                "Sempre, o dicionário de métricas em dia.",
                            ],
                        },
                    ],
                },
                {
                    "tipo": "tabela",
                    "titulo": "Uma semana típica",
                    "cabecalho": ["Dia", "O que faz"],
                    "linhas": [
                        ["Segunda", "Confere o rastreamento do fim de semana e deixa o painel pronto para a reunião."],
                        ["Terça", "Reunião de resultados: tira as dúvidas de número na hora e anota as perguntas novas."],
                        ["Quarta", "Responde as perguntas da semana no BigQuery ou na planilha."],
                        ["Quinta", "Manutenção: evento novo no Tag Manager, página nova, campanha nova com UTM."],
                        ["Sexta", "Conciliação, documentação e leitura dos testes que terminaram."],
                    ],
                    "larguras": [1.2, 8],
                },
            ],
        },
        {
            "eyebrow": "Indicadores",
            "titulo": "Como saber se está indo bem",
            "intro": "O analista responde pela qualidade do número, não pelo tamanho dele.",
            "blocos": [
                {
                    "tipo": "tabela",
                    "cabecalho": ["Indicador", "O que mostra", "Sinal de alerta"],
                    "linhas": [
                        ["Vendas da loja que o GA4 registra", "Se o site está medindo as vendas.", "Abaixo de 80%, ou mudando de semana para semana sem motivo."],
                        ["Vendas com origem conhecida", "Quanto da venda chega com UTM e campanha.", "Mais de 20% sem origem e sem explicação."],
                        ["Painéis usados", "Se o painel é lido na reunião e no dia a dia.", "Painel que ninguém abre há um mês."],
                        ["Tempo de resposta", "Se o time decide no tempo da campanha.", "Mais de uma semana para uma pergunta simples."],
                    ],
                    "larguras": [2.6, 3.6, 3.6],
                },
                {
                    "tipo": "nota",
                    "titulo": "O que não cobrar do analista de dados",
                    "texto": "Venda, ROAS e custo por resultado são de quem opera. O analista responde pela exatidão e pelo prazo do número, não por ele ser bom. Se ninguém decide nada com o painel, o problema é a pergunta, não o painel.",
                    "tom": "atencao",
                },
            ],
        },
        {
            "eyebrow": "Carreira",
            "titulo": "Do júnior ao coordenador",
            "intro": "O caminho vai da medição para a coordenação de dados, a ciência ou a engenharia de dados.",
            "blocos": [
                {
                    "tipo": "tabela",
                    "cabecalho": ["Nível", "O que já faz sozinho", "Próximo passo"],
                    "linhas": [
                        ["Júnior", "Mantém painéis, confere UTMs e eventos com roteiro e responde perguntas simples.", "Escrever SQL e instalar eventos no Tag Manager sozinho."],
                        ["Pleno", "Audita o rastreamento, monta painéis no Data Studio, usa o BigQuery e concilia fontes.", "Desenhar testes e defender uma leitura com estatística."],
                        ["Sênior", "Define as métricas da empresa, lê testes e atribuição e orienta as áreas.", "Orientar pessoas e planejar a medição do ano."],
                        ["Coordenação de dados", "Coordena analistas, prioriza as perguntas com a diretoria e responde pela confiança no número.", "Gerência de dados ou de growth."],
                    ],
                    "larguras": [1.9, 4.6, 3.3],
                },
                {
                    "tipo": "colunas",
                    "colunas": [
                        {"titulo": "Competências técnicas", "itens": ["GA4 e Tag Manager.", "SQL e BigQuery.", "Painel que responde algo.", "Estatística para testes.", "Planilha avançada."]},
                        {"titulo": "Comportamento", "itens": ["Explica número para leigo.", "Diz \"ainda não sei\".", "Desconfia do número bom.", "Documenta o que faz."]},
                        {"titulo": "Ferramentas", "itens": ["GA4 e Google Tag Manager.", "BigQuery ou Google Sheets.", "Data Studio ou Power BI.", "Gerenciador de Eventos.", "Clarity ou Hotjar."]},
                    ],
                },
                {
                    "tipo": "nota",
                    "titulo": "Data Studio, o antigo Looker Studio",
                    "texto": "É o painel gratuito do Google: lê GA4, Google Ads, BigQuery e planilhas sem programar. O Power BI só compensa quando a empresa já usa Microsoft.",
                },
            ],
        },
    ],
    "passos_titulo": "Como contratar e fazer dar certo",
    "fluxo": ["Escrever a vaga", "Triar", "Entrevistar", "Teste prático", "Primeiros 90 dias"],
    "passos": [
        {
            "titulo": "Escrever a vaga",
            "oque": "A vaga diz o que a pessoa vai medir, para quem e com quais ferramentas. \"Cientista de dados\" para cuidar do GA4 atrai quem quer modelo preditivo e se frustra com tag.",
            "como": [
                "Liste as fontes (Meta Ads, Google Ads, GA4, loja, CRM) e onde os dados ficam hoje.",
                "Escreva as três perguntas que a empresa quer responder no primeiro trimestre.",
                "Peça SQL e GA4 como obrigatórios. Python e modelos, só como diferencial.",
            ],
            "pronto": "a vaga cabe numa tela e diz qual pergunta a pessoa responde no primeiro mês.",
        },
        {
            "titulo": "Triar currículo e portfólio",
            "oque": "Currículo de dados é cheio de sigla. Você procura problemas de marketing resolvidos, não lista de ferramentas.",
            "como": [
                "Bom sinal: \"instalei a API de Conversões e a diferença com a loja caiu de 35% para 8%\". Um problema, uma ação, um número.",
                "Sinal de alerta: só cursos e certificados, ou só projetos com dados públicos, sem negócio por trás.",
                "Pergunte qual ferramenta a pessoa largou e por quê: mostra se ela escolhe pelo problema ou pela moda.",
                "Peça um painel feito (com dado fictício, se precisar) e veja se ele responde a uma pergunta ou só mostra gráfico.",
            ],
        },
        {
            "titulo": "Entrevistar",
            "oque": "Uma hora, com quem lidera marketing e alguém de mídia ou growth. Depois de cada pergunta, o que você quer ouvir.",
            "como": [
                "**\"A Meta Ads diz 412 vendas e a loja diz 300 vindas de mídia. Qual está certo?\"** Que nenhum sozinho: janela de atribuição, venda por visualização, a mesma venda contada por duas plataformas. E qual número usar em cada decisão.",
                "**\"Como você confere se uma conversão está sendo medida?\"** Um passo a passo: compra de teste, o evento no DebugView do GA4 e no Gerenciador de Eventos, e o relatório do dia seguinte.",
                "**\"Explique para um diretor um teste A/B que deu empate.\"** Linguagem simples, sem jargão: o que se aprendeu e qual é a próxima decisão.",
                "**\"Escreva a consulta: receita por canal no mês passado.\"** No quadro ou na tela. Agrupar, filtrar a data e lembrar de tirar pedido cancelado e duplicado.",
                "**\"Fale de um painel seu que ninguém usava.\"** Honestidade, conversa com quem decide e coragem de cortar.",
            ],
        },
        {
            "titulo": "Aplicar o teste prático",
            "oque": "Três horas, com uma base de exemplo montada a partir dos seus dados. Pague o teste ou mantenha curto.",
            "como": [
                "Entregue duas planilhas: as campanhas da Meta Ads do mês (investimento e vendas atribuídas) e os pedidos da loja com a UTM. Por exemplo, 30 campanhas e 1.500 pedidos.",
                "Peça a receita por canal pela loja e pela plataforma, a explicação da diferença, um painel de uma página (Data Studio ou planilha) e três recomendações para a reunião.",
                "Dê de 1 a 5 em contas certas, explicação da diferença, clareza do painel, recomendações e limpeza da base.",
            ],
            "pronto": "você sabe qual finalista explicaria o número na reunião sem você precisar traduzir.",
            "dica": "Esconda um erro na base: pedido duplicado ou cancelado contado como venda. Quem acha sem ser avisado vale mais do que quem faz o painel mais bonito.",
            "atencao": "Nunca mande dado pessoal de cliente no teste. Troque nome, e-mail e telefone por códigos (LGPD).",
        },
        {
            "titulo": "Planejar os primeiros 90 dias",
            "oque": "Confiança antes de painel. Combine na primeira semana o que será avaliado no dia 90.",
            "como": [
                "**Até o dia 30:** auditar o rastreamento de ponta a ponta e escrever o dicionário de métricas com a gerência.",
                "**Até o dia 60:** corrigir o que a auditoria achou, juntar as fontes num lugar só e entregar o painel da reunião.",
                "**Até o dia 90:** a primeira conciliação mensal apresentada e as perguntas do time respondidas em até dois dias.",
            ],
            "pronto": "no dia 90, o time leva à reunião um número só, e sabe de onde ele vem.",
        },
    ],
    "exemplo": {
        "titulo": "A Nexo contrata um analista de dados",
        "empresa": NEXO,
        "contexto": NEXO_CONTEXTO,
        "historia": [
            "A Nexo vende por demonstração, e o lead só vira cliente 30 dias depois. As plataformas otimizavam pelo custo por lead, mas ninguém sabia quantas demonstrações viravam cliente em cada campanha. O analista de growth gastava dois dias por semana montando relatório na mão.",
            "A gerente contratou o primeiro analista de dados, antes de chegar ao momento 3, porque a venda B2B depende de ligar a mídia ao CRM. O plano de 90 dias e o resultado:",
        ],
        "tabelas": [
            {
                "titulo": "Os 90 dias e o resultado",
                "cabecalho": ["Período", "O que fez", "Resultado"],
                "linhas": [
                    ["Dias 1 a 30", "Auditoria: 40% dos pedidos de demonstração chegavam ao CRM sem origem, e o LinkedIn contava a mesma conversão duas vezes.", "Dicionário aprovado: lead, demonstração e cliente."],
                    ["Dias 31 a 60", "UTM no padrão, origem gravada no formulário e levada ao CRM, mídia e CRM juntos no BigQuery.", "Pedidos sem origem de 40% para 6%."],
                    ["Dias 61 a 90", "Painel no Data Studio com custo por cliente por campanha, e não só custo por lead.", "Duas campanhas com lead barato e nenhum cliente foram desligadas."],
                ],
                "larguras": [1.4, 5, 3],
            }
        ],
        "numeros": [("6%", "dos pedidos de demonstração sem origem; eram 40%"), ("R$ 9 mil", "por mês tirados de campanhas sem cliente"), ("R$ 1.800", "por cliente no dia 90; era R$ 2.250, com a mesma verba")],
        "desfecho": "A campanha de menor CPL, a da planilha grátis de treino, trazia professores, não donos de academia. Com R$ 9 mil por mês movidos para a busca por \"sistema para academia\", os clientes por mês foram de 20 para 25 com os mesmos R$ 45 mil. O analista de growth ganhou de volta os dois dias por semana.",
    },
    "checklist_intro": "Marque conforme avança. Item em branco é tarefa antes da etapa seguinte.",
    "checklist": [
        {"titulo": "Antes de abrir a vaga", "itens": ["Fontes e onde os dados ficam, listadas", "Três perguntas do trimestre escritas", "Quem aprova as definições de métrica"]},
        {"titulo": "No processo seletivo", "itens": ["Currículo lido atrás de problema resolvido", "Teste com base anonimizada e um erro escondido", "Notas dos finalistas lado a lado"]},
        {"titulo": "Nos primeiros 90 dias", "itens": ["Auditoria e dicionário até o dia 30", "Painel da reunião até o dia 60", "Conciliação mensal no dia 90"]},
    ],
    "erros": [
        {"erro": "Contratar antes de ter o que medir", "porque": "Com uma fonte só e pouca verba, o analista vira montador de relatório.", "faca": "Nos momentos 1 e 2, contrate um especialista por projeto para instalar o rastreamento. O cargo fixo entra quando várias áreas dependem do mesmo número."},
        {"erro": "Pedir painel sem pergunta", "porque": "O painel mostra tudo e não responde nada. Em um mês, ninguém abre.", "faca": "Cada painel nasce de uma decisão: qual pergunta, quem decide, de quanto em quanto tempo."},
        {"erro": "Deixar cada área com a sua definição", "porque": "Lead para o marketing não é lead para vendas, e a reunião vira debate de número.", "faca": "Um dicionário de métricas aprovado pela gerência, com uma definição por número."},
        {"erro": "Confiar na soma das plataformas", "porque": "A Meta Ads e o Google Ads contam a mesma venda, cada um na sua janela.", "faca": "A loja ou o CRM dizem quanto vendeu. As plataformas servem para comparar campanhas dentro delas."},
        {"erro": "Cobrar resultado de quem mede", "porque": "Quem é cobrado por número bom tende a achar número bom.", "faca": "Cobre exatidão, prazo e uso do painel. O resultado é de quem opera."},
    ],
    "secoes_fim": [
        {
            "eyebrow": "Pronto para usar",
            "titulo": "Anúncio de vaga para copiar",
            "intro": "Troque o que está entre colchetes. As perguntas concretas atraem quem gosta de negócio, não só de ferramenta.",
            "min_mm": 130,
            "blocos": [
                {
                    "tipo": "copiar",
                    "titulo": "Analista de dados de marketing",
                    "linhas": [
                        "**Sobre nós:** [o que a empresa faz, para quem e um número do momento, por exemplo: investimos R$ 90 mil por mês em mídia, em duas marcas, e vendemos pela loja e pelo comercial].",
                        "",
                        "**O desafio:** cada área chega à reunião com um número diferente. Você vai fazer o time inteiro decidir com o mesmo número, confiável e a tempo.",
                        "",
                        "**O que você vai fazer:** manter o GA4, o Tag Manager e as conversões das plataformas; garantir UTM em toda campanha; juntar mídia, site, loja e CRM; montar os painéis no Data Studio; apoiar os testes; responder as perguntas de negócio do time.",
                        "",
                        "**O que buscamos:** pelo menos [2] anos com dados de marketing ou de e-commerce; GA4, Tag Manager e SQL; um painel ou análise que mudou uma decisão, para mostrar; jeito de explicar número para quem não é da área.",
                        "",
                        "**Diferenciais:** BigQuery, experiência em [setor] e estatística para testes.",
                        "",
                        "**As três perguntas do primeiro trimestre:** [por exemplo: quanto custa um cliente novo por canal? quanto da venda vem da base? qual campanha traz cliente que volta?].",
                        "",
                        "**Modelo:** [remoto, híbrido ou presencial em cidade], [CLT ou PJ], [benefícios].",
                        "",
                        "**Como se candidatar:** envie o currículo e um problema de dados que você resolveu, com o antes e o depois, para [e-mail] até [data]. O processo tem uma entrevista e um teste prático pago de até 3 horas.",
                    ],
                },
            ],
        },
    ],
    "plataforma": [
        {"onde": "Administração › Integrações", "oque": "A Meta Ads conectada traz investimento, resultado e custo por campanha todo dia, sem planilha. O analista deixa de copiar número e passa a explicar."},
        {"onde": "Agentes", "oque": "O Especialista em rastreamento, com o GA4 conectado, acha campanhas sem UTM e páginas sem evento de conversão e propõe a convenção de nomes. O Construtor de relatórios monta o relatório pelo público (diretoria, time ou cliente); o analista confere."},
        {"onde": "Inteligência › Dashboards", "oque": "Painéis prontos (Marketing, Mídia paga, Criativos) e os que o time cria pedindo em texto, com link para quem só olha."},
        {"onde": "Inteligência › Metas", "oque": "As metas do mês com o ritmo no Início, e o relatório semanal por e-mail em Relatórios, com a mesma definição de número para todos."},
    ],
    "relacionados": ["organograma", "cargo-gerente-marketing", "cargo-growth", "cargo-midia-paga", "a5", "reuniao-resultados"],
}
