from reportlab.platypus import KeepTogether

from conteudo.comum import NEXO, NEXO_CONTEXTO, momentos
from pop_pdf import bloco


def _junto(blocos):
    """Blocos que não se separam na quebra de página (um subtítulo nunca fica sozinho no pé da página)."""
    return {"tipo": "flowable", "obj": KeepTogether([f for b in blocos for f in bloco(b)])}

DOC = {
    "id": "reuniao-resultados",
    "arquivo": "playbook-reuniao-resultados.pdf",
    "tipo": "Playbook",
    "area": "Rotina",
    "titulo": "Reunião de resultados",
    "pergunta": "Como conduzir a reunião semanal em uma hora e sair com decisões?",
    "meta": [("Tempo", "Uma hora por semana, mais 30 minutos de preparo"), ("Para quem", "Quem lidera marketing e o time que opera a mídia"), ("No fim você tem", "Decisões com dono e prazo, e o resumo enviado")],
    "resumo": "A reunião de resultados não serve para ler número em voz alta. Serve para decidir o que muda na semana, com um dono e um prazo para cada decisão. Se ninguém sai dela com uma tarefa nova, foi um relatório falado.",
    "porque": [
        "Segunda, dez da manhã, oito pessoas na sala. O analista abre o gerenciador de anúncios na tela e passa campanha por campanha. Alguém culpa o feriado, o comercial reclama dos leads. Quase duas horas depois, todos saem sem saber o que fazer, e na semana seguinte a mesma campanha volta com o mesmo problema.",
        "Este playbook troca a volta pela mesa por uma pauta de 60 minutos: relatório lido na véspera, só o que pede decisão, as decisões da semana anterior primeiro, dono e prazo em tudo e o resumo em meia hora. No fim do mês, a mesma pauta vira o fechamento.",
    ],
    "momento": {
        "titulo": "Toda semana, do time de dois ao de doze",
        "texto": "O ritual serve para qualquer tamanho. Muda quanta gente participa e quantos assuntos cabem na hora.",
        "estagios": momentos(
            {
                "comecando": "Meia hora com quem decide e quem opera: relatório lido antes, até três decisões e o resumo por mensagem.",
                "crescendo": "É onde mais rende: várias campanhas, várias pessoas e decisões que dependem umas das outras.",
                "estruturado": "Cada frente faz a sua reunião. A gerência faz a dela só com o que sobe: pedido de verba, conflito entre frentes, meta em risco.",
            },
            destaque=("crescendo",),
        ),
        "sinais": [
            "A reunião passa de uma hora e termina sem nenhuma tarefa nova.",
            "Metade do tempo vai em ler números que todos poderiam ter lido antes.",
            "A mesma campanha volta à pauta três semanas seguidas, com o mesmo problema.",
            "Ninguém sabe dizer quem ficou de fazer o quê, e quem faltou não sabe o que foi decidido.",
        ],
    },
    "secoes_antes_passos": [
        {
            "eyebrow": "A reunião em uma página",
            "titulo": "Sessenta minutos, cinco blocos",
            "intro": "A pauta é sempre a mesma, na mesma ordem, com o tempo de cada bloco combinado. Quem conduz deixa o relógio à vista e encerra o bloco na hora, mesmo no meio de uma conversa boa: o que não coube vira assunto da semana seguinte. Participa só quem decide ou executa o que se decide, de seis a oito pessoas; quem só precisa saber recebe o resumo.",
            "min_mm": 110,
            "blocos": [
                {
                    "tipo": "tabela",
                    "cabecalho": ["Minutos", "Bloco", "O que acontece", "Quem fala"],
                    "linhas": [
                        ["0 a 5", "Abertura", "Meta do mês e ritmo: realizado até ontem contra o previsto.", "Quem conduz"],
                        ["5 a 15", "Decisões anteriores", "Feita, adiada (com data nova) ou cancelada, e o efeito.", "Os donos"],
                        ["15 a 45", "Assuntos", "Até quatro, uns 7 minutos cada: dado, proposta e decisão.", "Quem traz"],
                        ["45 a 55", "Próxima semana", "Datas, criativos e testes que mudam o trabalho de alguém.", "Quem opera"],
                        ["55 a 60", "Leitura das decisões", "Cada decisão lida em voz alta: o quê, quem e até quando.", "Quem anota"],
                    ],
                    "larguras": [0.8, 1.6, 4.4, 1.1],
                },
                _junto(
                    [{"tipo": "subtitulo", "texto": "Três papéis, combinados antes"}, {
                        "tipo": "cartoes",
                        "por_linha": 3,
                        "itens": [
                            {"rotulo": "Conduz", "titulo": "Quem conduz", "texto": "Em geral, quem lidera marketing. Abre no horário, segura o relógio e, em cada assunto, pergunta \"o que decidimos?\"."},
                            {"rotulo": "Anota", "titulo": "Quem anota", "texto": "Outra pessoa, em rodízio. Escreve as decisões na tela, lê no fim e manda o resumo em até 30 minutos."},
                            {"rotulo": "Traz", "titulo": "Quem traz o assunto", "texto": "O dono da campanha ou da meta. Chega com o dado lido e uma proposta, não com \"o que vocês acham?\"."},
                        ],
                    }]
                ),
            ],
        }
    ],
    "passos_titulo": "Seis etapas, da véspera ao resumo",
    "passos_intro": "A reunião começa um dia antes e termina meia hora depois. As etapas 1, 2 e 6 são de quem prepara e de quem anota; as etapas 3, 4 e 5 acontecem na sala, dentro dos blocos da pauta.",
    "fluxo": ["Relatório na véspera", "Pauta de decisões", "Decisões anteriores", "Assunto até decidir", "Dono e prazo", "Resumo enviado"],
    "passos": [
        {
            "titulo": "Mandar o relatório na véspera",
            "oque": "Número se lê antes, não na sala. Todo mundo recebe o mesmo relatório, no mesmo formato, um dia antes da reunião, e chega com ele lido.",
            "como": [
                "Use o mesmo relatório toda semana: metas contra o ritmo, resultado por campanha, o que mudou desde a última reunião e os testes em andamento.",
                "Agende o envio para a véspera, à tarde. Relatório que chega uma hora antes da reunião não é lido.",
                "Peça que cada dono de campanha marque no relatório o que quer levar para a pauta.",
            ],
            "pronto": "o relatório chegou na véspera e cada dono leu a parte dele.",
            "dica": "Não abra o relatório na tela para \"relembrar\". Isso ensina ao time que não precisa ler antes.",
            "plataforma": "Inteligência › Relatórios: crie o relatório semanal conversando com a IA, a partir do modelo pronto, e agende o envio por e-mail para a véspera.",
        },
        {
            "titulo": "Montar a pauta só com o que pede decisão",
            "oque": "O que está dentro do ritmo já está no relatório e não entra. Entram no máximo quatro assuntos, cada um escrito como uma pergunta de sim ou não, com o nome de quem traz.",
            "como": [
                "Entra a meta que está mais de 10% atrás do previsto para a data.",
                "Entra o aviso importante da semana: custo que disparou, campanha que parou de entregar, conversão que caiu.",
                "Entram o teste que chegou à data de leitura e o pedido de mudança grande (mais de 20% da verba de uma campanha).",
                "Escreva a pergunta: \"Tiramos R$ 3 mil do LinkedIn e pomos na pesquisa do Google?\", e não \"LinkedIn\". \"Atualização do Google Ads\" não é assunto, é leitura do relatório.",
            ],
            "pronto": "a pauta tem até quatro perguntas, cada uma com quem traz, e foi enviada junto com o relatório.",
            "plataforma": "o Início mostra as metas fora do ritmo e os avisos da semana: a maior parte da pauta sai dali.",
        },
        {
            "titulo": "Abrir pelas decisões da semana anterior",
            "oque": "Os primeiros dez minutos são do que foi combinado na semana passada. É o que faz a reunião valer: decisão que ninguém cobra deixa de ser cumprida em um mês.",
            "como": [
                "Quem anota lê a lista do último resumo, uma decisão por vez.",
                "O dono responde em uma frase: feita, adiada (com a data nova) ou cancelada (com o motivo). Se já há efeito, diz qual.",
                "Decisão adiada duas vezes vai a voto rápido: cancela ou sobe de prioridade.",
            ],
            "pronto": "toda decisão da semana anterior tem um status, e nenhuma ficou \"em andamento\" sem data.",
            "dica": "Se menos da metade das decisões sai do papel, o time está decidindo demais. Decida menos e cumpra.",
        },
        {
            "titulo": "Levar cada assunto até uma decisão",
            "oque": "Cada assunto tem uns 7 minutos. Quem traz mostra o dado e a proposta em 2 minutos, o time conversa e quem conduz fecha. Fechar pode ser decidir ou marcar quando decidir, mas nunca \"vamos ver\".",
            "como": [
                "Comece pelo assunto que mais pesa na meta do mês, não pelo mais fácil.",
                "Para a conversa que vira teoria (\"é o algoritmo\", \"é o feriado\"), peça o número. Sem número, o assunto sai com quem busca o dado e até quando.",
                "Quando o relógio estoura, quem conduz decide com o que tem ou passa o assunto para a semana seguinte. Nada de abrir o gerenciador de anúncios na tela para \"dar uma olhada\".",
            ],
            "pronto": "cada assunto da pauta saiu com uma decisão ou com a data em que será decidido.",
            "plataforma": "quando um assunto pede detalhe, abra o dashboard Desempenho, em Inteligência › Dashboards, já filtrado na campanha.",
        },
        {
            "titulo": "Fechar com dono e prazo",
            "oque": "Nos últimos cinco minutos, quem anota lê cada decisão em voz alta. Decisão sem dono não acontece, e decisão sem data acontece \"quando der\".",
            "como": [
                "Toda decisão começa com um verbo: mover, pausar, subir, pedir, ligar.",
                "Um nome por decisão. \"A gente\" e \"o time\" não são donos.",
                "O prazo é um dia da semana, não \"esta semana\". O dono diz \"ok\" em voz alta.",
            ],
            "pronto": "cada decisão tem um verbo, um nome e uma data, e o dono confirmou.",
        },
        {
            "titulo": "Mandar o resumo em 30 minutos",
            "oque": "O resumo é a memória da reunião e o começo da próxima. Ele vai para todos que estavam, para quem faltou e para quem só precisa saber, sempre no mesmo formato e no mesmo lugar.",
            "como": [
                "Use o modelo da seção 4, sem enfeite: como está o mês, o que foi feito, o que foi decidido e o que ficou para depois.",
                "Mande no canal que o time já lê (e-mail ou grupo de mensagem), com o link do relatório, e guarde no mesmo lugar toda semana.",
            ],
            "pronto": "o resumo chegou a todos até meia hora depois da reunião e está onde a próxima vai começar.",
        },
    ],
    "secoes_depois_passos": [
        {
            "eyebrow": "Modelo para copiar",
            "titulo": "O resumo para quem faltou",
            "intro": "Quem lê precisa saber em um minuto como está o mês e o que muda na semana. Mantenha a ordem.",
            "min_mm": 80,
            "blocos": [
                {
                    "tipo": "copiar",
                    "titulo": "Copie para o seu e-mail ou grupo",
                    "linhas": [
                        "**Reunião de resultados, semana de __/__**    Participantes: ______________________",
                        "",
                        "**Como está o mês:** meta de ________, realizado ________ até __/__ (____% do previsto para a data)",
                        "**Semana passada:** ____ decisões feitas, ____ adiadas, ____ canceladas. Efeito: ____________",
                        "",
                        "**Decidido hoje**",
                        "1. ______________________________    Dono: ____________    Prazo: __/__",
                        "2. ______________________________    Dono: ____________    Prazo: __/__",
                        "3. ______________________________    Dono: ____________    Prazo: __/__",
                        "",
                        "**Ficou para a próxima:** ______________ (falta: ______________, quem traz: ________)",
                        "**Na semana:** datas, criativos e testes que entram ______________________________",
                        "**Relatório da semana:** link",
                    ],
                },
            ],
        },
    ],
    "exemplo": {
        "titulo": "A terça-feira da Nexo",
        "empresa": NEXO,
        "contexto": NEXO_CONTEXTO,
        "historia": [
            "Até agosto, a reunião da Nexo levava quase duas horas. O analista de mídia abria o Google Ads na tela, o comercial reclamava dos leads e, três semanas seguidas, a mesma pergunta voltou sem resposta: por que o LinkedIn traz demonstração tão cara?",
            "Em setembro, a gerente de marketing passou a reunião para terça às 9h, com o relatório chegando na segunda às 16h. A meta do mês era de 60 demonstrações com R$ 45 mil, no máximo R$ 750 por demonstração. Até o dia 14 eram 24 demonstrações, contra 28 previstas para a data (86% do ritmo), a R$ 875 cada. O Google tinha feito 19 demonstrações com R$ 14 mil (R$ 737 cada); o LinkedIn, 5 com R$ 7 mil (R$ 1.400 cada).",
            "Na terça, 15 de setembro, a reunião abriu pelas três decisões da semana anterior (duas feitas, uma adiada para sexta) e passou aos quatro assuntos da pauta.",
        ],
        "tabelas": [
            {
                "titulo": "Os quatro assuntos da terça e o que saiu de cada um",
                "cabecalho": ["Pergunta", "O dado", "Decisão", "Dono", "Prazo"],
                "linhas": [
                    ["Tiramos verba do LinkedIn?", "R$ 1.400 por demonstração no LinkedIn, R$ 737 no Google", "Mover R$ 3 mil do LinkedIn para a pesquisa no Google", "Analista de mídia", "Quarta, 16/9"],
                    ["O formulário curto vira padrão?", "Teste de 4 semanas: 22% mais leads, mesma taxa de MQL", "Sim, em todas as páginas de demonstração", "Designer", "Sexta, 18/9"],
                    ["Abrimos horários na sexta?", "30% de falta nas demonstrações marcadas para mais de 5 dias depois", "Comercial abre 6 horários na sexta", "Coordenador comercial", "Sexta, 18/9"],
                    ["Mudamos a definição de MQL?", "Falta saber quantos MQL de academia pequena viram venda", "Fica para a próxima, com o número", "Gerente de marketing", "Terça, 22/9"],
                ],
                "larguras": [1.9, 2.5, 2.4, 1.4, 1.2],
                "nota": "Três assuntos saíram decididos e um saiu com data e dono do dado que faltava. Nenhum passou de 9 minutos.",
            }
        ],
        "numeros": [("58 min", "duração da primeira reunião no formato novo; a anterior levou 1h50"), ("25 min", "depois do fim, o resumo chegou a todos, inclusive ao sócio que faltou"), ("62", "demonstrações no mês, para uma meta de 60")],
        "desfecho": "Com a verba movida e os horários de sexta abertos, a segunda quinzena fez 38 demonstrações com R$ 24 mil, R$ 632 cada. Setembro fechou com 62 demonstrações a R$ 726, abaixo do máximo de R$ 750. O fechamento do mês usou a mesma pauta, com o relatório mensal chegando pronto na véspera, e a definição de MQL foi decidida na terça seguinte, com o número na mão.",
    },
    "checklist_intro": "Use toda semana. Item em branco é o primeiro assunto da próxima reunião.",
    "checklist": [
        {"titulo": "Na véspera", "itens": ["Relatório enviado à tarde, no formato de sempre", "Pauta com até quatro perguntas de sim ou não", "Cada pergunta com quem traz o dado"]},
        {"titulo": "Na sala", "itens": ["Começou pelas decisões da semana anterior", "Relógio à vista e respeitado em cada bloco", "Cada assunto fechado com decisão ou com data"]},
        {"titulo": "No fim", "itens": ["Cada decisão com verbo, dono e prazo", "Decisões lidas em voz alta e confirmadas", "Resumo enviado em até 30 minutos"]},
        {"titulo": "Todo mês", "itens": ["Fechamento com a mesma pauta", "Relatório mensal agendado para a véspera", "Metas e verba do mês seguinte aprovadas"]},
    ],
    "erros": [
        {"erro": "Ler o relatório na reunião", "porque": "A hora acaba antes das decisões e quem leu antes se desliga.", "faca": "Relatório na véspera. Na sala, só o que pede decisão."},
        {"erro": "Pauta de atualização, área por área", "porque": "Vira uma volta pela mesa em que todos falam e ninguém decide.", "faca": "Cada assunto entra como uma pergunta de sim ou não, com quem traz o dado."},
        {"erro": "Decisão com dono coletivo", "porque": "\"A gente vê isso\" quer dizer que ninguém vai ver.", "faca": "Um nome e uma data por decisão, lidos em voz alta no fim."},
        {"erro": "Pular as decisões da semana anterior", "porque": "O time decide muito, cumpre pouco e ninguém percebe.", "faca": "Abra sempre pelo que foi decidido antes. Adiada duas vezes, cancela ou sobe de prioridade."},
        {"erro": "Discutir causa sem número", "porque": "Feriado, algoritmo, concorrente: cada um tem uma teoria, e a hora passa.", "faca": "Sem dado, o assunto sai com quem busca o número e até quando."},
    ],
    "secoes_fim": [
        {
            "eyebrow": "No fim do mês",
            "titulo": "A mesma pauta vira o fechamento",
            "intro": "Na última semana do mês, não crie outra reunião: use os mesmos cinco blocos com uma hora e meia, olhando o mês inteiro e decidindo o mês seguinte. O relatório mensal ninguém monta à mão: ele chega pronto, na véspera, como o semanal.",
            "min_mm": 90,
            "blocos": [
                {
                    "tipo": "tabela",
                    "cabecalho": ["Bloco", "Na semana", "No fechamento do mês"],
                    "linhas": [
                        ["Abertura", "Ritmo da meta até ontem", "Mês fechado contra a meta e contra o mês anterior"],
                        ["Decisões anteriores", "As da semana passada", "Todas as do mês: quantas foram cumpridas e quais mexeram no número"],
                        ["Assuntos", "Até quatro perguntas da semana", "O que muda no mês seguinte: metas, verba por campanha e testes da fila"],
                        ["Próxima semana", "Datas, criativos e testes", "Datas fortes do mês seguinte e criativos a pedir"],
                        ["Leitura das decisões", "Dono e prazo de cada decisão", "Metas e verba do mês seguinte aprovadas, cada uma com dono"],
                    ],
                    "larguras": [1.6, 2.2, 3.6],
                },
                {"tipo": "nota", "titulo": "O relatório do mês já está feito", "texto": "Em Inteligência › Relatórios, peça à IA o relatório mensal a partir do modelo pronto, para a diretoria ou para o time, e agende o envio por e-mail para a véspera do fechamento. Para transformar as decisões do fechamento no plano do mês seguinte, use o playbook Planejamento de campanhas."},
            ],
        },
    ],
    "plataforma": [
        {"onde": "Inteligência › Relatórios", "oque": "Crie o relatório semanal e o mensal conversando com a IA, a partir dos modelos prontos, e agende o envio por e-mail para a véspera da reunião."},
        {"onde": "Início", "oque": "Mostra as metas fora do ritmo e os avisos da semana. É a pauta quase pronta."},
        {"onde": "Inteligência › Metas", "oque": "O ritmo de cada meta, realizado contra o previsto para a data, abre a reunião. Crie as metas conversando com a IA ou aceitando as recomendações."},
        {"onde": "Agentes", "oque": "O Analista de mídia paga prepara a proposta de verba antes da reunião; o Criador de apresentação de resultados monta os slides do fechamento do mês."},
    ],
    "plataforma_fecho": "Com a Meta Ads conectada em Administração › Integrações, o relatório da véspera sai com os números da semana, sem ninguém exportar planilha.",
    "relacionados": ["analise-performance", "planejamento-campanhas", "experimentos", "organograma"],
}
