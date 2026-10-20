/**
 * Os créditos de IA saíram do produto (PD-131): a IA roda pela chave da pessoa, e não há saldo para comprar. O caminho
 * leva a Integrações › Inteligência artificial, onde se conecta a chave; ficou com o nome de antes para as telas que
 * ainda importam (cada frente tira das próprias telas).
 */
export const COMPRAR_CREDITOS = "/integrations?categoria=ia"

/** Quem não gerencia o espaço não conecta a IA (PD-078): lê a quem pedir. */
export const PECA_CREDITOS = "Peça a quem gerencia o espaço para conectar a IA."

/**
 * O aviso de saldo das telas que gastavam crédito (PD-057). Os créditos saíram do produto (PD-131): o aviso não aparece
 * mais. Fica com a mesma assinatura até cada tela tirar o uso.
 */
export function CreditsNote(props: { id?: string; falta?: { custo: number; oque: string } | null; compact?: boolean; className?: string; real?: { saldo: number; renova: string } }) {
  void props
  return null
}
