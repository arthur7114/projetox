// Depois de uma publicação, os arquivos das telas mudam de nome. Uma aba aberta na versão anterior pede o arquivo
// velho, que não existe mais, e a tela não abre. Nesse caso o app recarrega sozinho, uma vez, e já abre a versão nova.
// A marca na sessão evita recarregar em ciclo se o arquivo faltar de verdade.

const MARCA = "thegrowth:recarregou-para-versao-nova"
const ARQUIVO_QUE_FALTA = /dynamically imported module|Importing a module script failed|error loading dynamically imported module|Unable to preload CSS|Failed to load module script/i

export function eArquivoDeVersaoAntiga(erro: unknown) {
  const texto = erro instanceof Error ? `${erro.name} ${erro.message}` : String(erro ?? "")
  return ARQUIVO_QUE_FALTA.test(texto)
}

/** Recarrega a página uma vez a cada 30 s, no máximo. Devolve se recarregou. */
export function recarregarParaVersaoNova() {
  try {
    const antes = Number(sessionStorage.getItem(MARCA) ?? 0)
    if (Date.now() - antes < 30_000) return false
    sessionStorage.setItem(MARCA, String(Date.now()))
  } catch {
    // Sem sessionStorage (aba privada restrita): recarrega mesmo assim; o pior caso é uma recarga a mais.
  }
  window.location.reload()
  return true
}
