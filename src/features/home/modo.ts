// Os modos do Início (PD-186, a conversa cinema), num arquivo sem a conversa: a tela importa o tipo sem carregar o AI SDK.
//
//   painel ──perguntar──▶ saindo ──(a frase e os números saíram)──▶ conversa
//      ▲                                                               │
//      └──(a conversa saiu)── voltando ◀──Voltar ao painel / Esc───────┘
//
// `saindo`: a frase do mês e os números sobem e saem (2/3 da entrada). `conversa`: eles ficam recolhidos (montados, para
// voltarem sem rolar de novo) e a caixa desliza para o fim da coluna. `voltando`: a conversa sai; depois, os números
// voltam e a caixa sobe.
export type ModoDoInicio = "painel" | "saindo" | "conversa" | "voltando"
