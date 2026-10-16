// A chamada do botão do anúncio em português (PD-023), como aparece no Gerenciador de Anúncios: a sincronização grava
// já traduzida e a leitura traduz o que ficou cru de antes; o que não tem tradução, ou é NO_BUTTON, não aparece.
const CHAMADAS: Record<string, string> = {
  APPLY_NOW: "Inscreva-se", BOOK_NOW: "Reservar agora", BOOK_TRAVEL: "Reservar", BUY_NOW: "Comprar", BUY_TICKETS: "Comprar ingressos",
  CALL: "Ligar", CALL_NOW: "Ligar agora", CONTACT: "Entrar em contato", CONTACT_US: "Fale conosco", DONATE: "Doar", DONATE_NOW: "Doar agora",
  DOWNLOAD: "Baixar", GET_DIRECTIONS: "Como chegar", GET_OFFER: "Obter oferta", GET_QUOTE: "Solicitar orçamento", GET_STARTED: "Começar",
  INSTALL_APP: "Instalar agora", INSTALL_MOBILE_APP: "Instalar agora", LEARN_MORE: "Saiba mais", LISTEN_NOW: "Ouvir agora",
  MESSAGE_PAGE: "Enviar mensagem", MOBILE_DOWNLOAD: "Baixar", OPEN_LINK: "Abrir link", ORDER_NOW: "Pedir agora", PLAY_GAME: "Jogar",
  REQUEST_TIME: "Solicitar horário", SEE_MENU: "Ver cardápio", SEE_MORE: "Ver mais", SEND_MESSAGE: "Enviar mensagem", SHOP_NOW: "Comprar agora",
  SIGN_UP: "Cadastre-se", SUBSCRIBE: "Assinar", USE_APP: "Usar o app", USE_MOBILE_APP: "Usar o app", WATCH_MORE: "Assistir mais",
  WATCH_VIDEO: "Assistir ao vídeo", WHATSAPP_MESSAGE: "Enviar mensagem pelo WhatsApp",
}
export const chamadaLegivel = (c: string | null | undefined): string | null => (!c ? null : /^[A-Z_]+$/.test(c) ? (CHAMADAS[c] ?? null) : c)
