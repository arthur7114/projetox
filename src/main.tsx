import { StrictMode } from "react"
import { createRoot } from "react-dom/client"

import "@/styles/globals.css"
import { Providers } from "@/app/providers"
import App from "@/App"
import { recarregarParaVersaoNova } from "@/app/versao-nova"

// Um pedaço do app que não carrega (aba aberta na versão anterior): recarrega uma vez na versão nova (versao-nova.tsx).
window.addEventListener("vite:preloadError", (e) => {
  if (recarregarParaVersaoNova()) e.preventDefault()
})

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Providers>
      <App />
    </Providers>
  </StrictMode>
)
