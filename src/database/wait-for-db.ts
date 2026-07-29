import { createConnection } from 'net'

/**
 * Aguarda o banco de dados aceitar conexões TCP antes de prosseguir.
 *
 * Evita uma condição de corrida no boot em que as migrations rodam antes do
 * DNS/banco estarem prontos (ex.: `docker compose up`, onde o resolvedor de DNS
 * interno pode não estar disponível nos primeiros instantes do container).
 * O CLI do TypeORM (`migration:run`) não tem retry, então garantimos a
 * disponibilidade aqui antes de migrar.
 */
const host = process.env.DB_HOST ?? 'localhost'
const port = Number(process.env.DB_PORT ?? 1433)
const timeoutMs = Number(process.env.DB_WAIT_TIMEOUT_MS ?? 60000)
const retryDelayMs = 2000
const deadline = Date.now() + timeoutMs

function attempt(): void {
  const socket = createConnection({ host, port })
  socket.setTimeout(3000)

  socket.once('connect', () => {
    socket.end()
    console.log(`[wait-for-db] ${host}:${port} está acessível`)
    process.exit(0)
  })

  const retry = (reason: string): void => {
    socket.destroy()
    if (Date.now() > deadline) {
      console.error(
        `[wait-for-db] timeout aguardando ${host}:${port} (${reason})`
      )
      process.exit(1)
    }
    setTimeout(attempt, retryDelayMs)
  }

  socket.once('error', (err: NodeJS.ErrnoException) =>
    retry(err.code ?? err.message)
  )
  socket.once('timeout', () => retry('timeout'))
}

console.log(`[wait-for-db] aguardando ${host}:${port}...`)
attempt()
