// O endereço dos links que a tela monta (PD-103): o oficial do The Growth OS (APP_URL, ou o domínio oficial no build de
// produção), nunca a origem da página, que pode ser o domínio velho. Em desenvolvimento e no e2e, a própria origem.

export function enderecoDoApp(): string {
  const oficial = import.meta.env.VITE_APP_URL?.trim().replace(/\/+$/, "")
  return import.meta.env.DEV || !oficial ? window.location.origin : oficial
}
