// A coluna de leitura das conversas (PD-161): 720 px centralizados, a medida da direção visual de 20/10 e a do ChatGPT,
// do Claude e do Gemini (70 a 80 caracteres por linha). A caixa de conversa e as respostas ficam nela em toda tela que
// conversa (o topo do Início, o Perguntar à IA expandido, Agentes, Criar dashboard, o link público, Relatórios, Metas e
// o Contexto da empresa); os widgets de uma resposta vão um embaixo do outro, na largura da coluna. A prévia de um
// dashboard (Criar dashboard) não é leitura: fica na largura do dashboard.
// Arquivo à parte, sem os AI Elements: a tela importa a medida sem carregar a conversa.

export const COLUNA_DA_CONVERSA = "mx-auto w-full max-w-[45rem]"
