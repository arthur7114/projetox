// Diagnóstico do e2e (node --import): registra no log do processo a requisição HTTP que demora mais de 3 s ou segue
// aberta, com o nome do processo (E2E_NOME), e cada requisição em <E2E_LOGS>/<nome>-acessos.log. Não muda a resposta.
// Tudo no stderr: o NODE_OPTIONS também chega ao `node -p` que o npx usa, e o stdout dele não pode ser sujo.
import { appendFileSync } from "node:fs"
import http from "node:http"

const nome = process.env.E2E_NOME ?? "?"
const acessos = process.env.E2E_LOGS ? `${process.env.E2E_LOGS}/${nome}-acessos.log` : null
const hora = () => new Date().toTimeString().slice(0, 8)
const abertas = new Map()
const emitir = http.Server.prototype.emit
http.Server.prototype.emit = function (evento, req, res) {
  if (evento === "request") {
    const inicio = Date.now()
    const rotulo = `${req.method} ${req.url?.split("?")[0]}`
    abertas.set(res, { rotulo, inicio })
    const fim = (como) => {
      if (!abertas.delete(res)) return
      const ms = Date.now() - inicio
      if (acessos) appendFileSync(acessos, `${hora()} ${res.statusCode} ${ms}ms ${como} ${rotulo}\n`)
      if (ms > 3000) console.error(`[lento ${nome}] ${rotulo} ${como} em ${ms} ms`)
    }
    res.once("finish", () => fim("respondeu"))
    res.once("close", () => fim("fechou"))
  }
  return emitir.apply(this, arguments)
}
setInterval(() => {
  for (const { rotulo, inicio } of abertas.values()) {
    const s = Math.round((Date.now() - inicio) / 1000)
    if (s >= 5 && s % 5 === 0) console.error(`[lento ${nome}] ${rotulo} aberta há ${s} s`)
  }
}, 1000).unref()
process.on("exit", (codigo) => console.error(`[lento ${nome}] ${hora()} saiu com ${codigo}`))
console.error(`[lento ${nome}] ${hora()} ligado, pid ${process.pid}`)
