// A entrada no app (contrato 20 › PD-183): quando o login dá certo, o painel oceano encolhe e vira a barra lateral, o
// formulário sai em opacidade e o Início entra. View Transition no mesmo documento: a navegação acontece dentro do
// `startViewTransition`, e o quadro novo só é tirado quando a barra lateral já está montada. Os nomes e o tempo de cada
// parte ficam no `globals.css` (› Entrar → Início), valendo só enquanto o `<html>` leva `data-transicao="entrar"`.
// Sem suporte, com movimento reduzido ou na tela estreita (sem o painel), a troca é a normal.

/** Espera a barra lateral no documento (o quadro novo), no máximo 1,5 s. */
function esperarABarraLateral(): Promise<void> {
  return new Promise((pronto) => {
    const fim = performance.now() + 1500
    const olhar = () => {
      if (document.querySelector('[data-slot="sidebar-container"]') || performance.now() > fim) pronto()
      else window.setTimeout(olhar, 16)
    }
    olhar()
  })
}

export function entrarNoApp(navegar: () => void) {
  const html = document.documentElement
  const comTransicao =
    typeof document.startViewTransition === "function" &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches &&
    window.matchMedia("(min-width: 1024px)").matches
  if (!comTransicao) {
    navegar()
    return
  }
  html.dataset.transicao = "entrar"
  const transicao = document.startViewTransition(async () => {
    navegar()
    await esperarABarraLateral()
  })
  // Pulada (outra transição, aba escondida), a navegação já aconteceu: só limpa.
  transicao.ready.catch(() => {})
  void transicao.finished.catch(() => {}).finally(() => {
    delete html.dataset.transicao
  })
}
