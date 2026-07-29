type Environment = Record<string, string | undefined>

const requiredVariables = ['DB_PASSWORD', 'JWT_SECRET'] as const

export const validateEnvironment = (environment: Environment): Environment => {
  const missing = requiredVariables.filter((name) => !environment[name])
  if (missing.length > 0) {
    throw new Error(
      `Variáveis de ambiente obrigatórias ausentes: ${missing.join(', ')}`
    )
  }

  if ((environment.JWT_SECRET?.length ?? 0) < 32) {
    throw new Error('JWT_SECRET deve ter ao menos 32 caracteres')
  }

  const numericVariables = [
    'PORT',
    'DB_PORT',
    'REDIS_PORT',
    'REDIS_CACHE_TTL',
    'RABBITMQ_CONNECTION_TIMEOUT_MS',
    'MONGODB_CONNECTION_TIMEOUT_MS'
  ]
  for (const name of numericVariables) {
    const value = environment[name]
    if (value !== undefined && (!Number.isInteger(Number(value)) || Number(value) <= 0)) {
      throw new Error(`${name} deve ser um número inteiro positivo`)
    }
  }

  return environment
}
