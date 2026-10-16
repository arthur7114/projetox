import { SemLoja } from "@/features/commerce/sem-loja"

// 03 E-commerce › Auditoria (PD-075 · PD-095): sem conector de loja, o mesmo estado vazio da Visão geral.
export function AuditTabScreen() {
  return <SemLoja />
}
