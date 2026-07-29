import { validateEnvironment } from '@/config/environment'

describe('Validação das variáveis de ambiente', () => {
  const validEnvironment = {
    DB_PASSWORD: 'YourStrong!Passw0rd',
    JWT_SECRET: 'a-secure-local-secret-with-32-characters'
  }

  it('aceita a configuração mínima válida', () => {
    expect(validateEnvironment(validEnvironment)).toBe(validEnvironment)
  })

  it('rejeita variáveis obrigatórias ausentes', () => {
    expect(() =>
      validateEnvironment({ JWT_SECRET: validEnvironment.JWT_SECRET })
    ).toThrow('Variáveis de ambiente obrigatórias ausentes: DB_PASSWORD')
  })

  it('rejeita segredo JWT curto', () => {
    expect(() =>
      validateEnvironment({
        ...validEnvironment,
        JWT_SECRET: 'segredo-curto'
      })
    ).toThrow('JWT_SECRET deve ter ao menos 32 caracteres')
  })

  it('rejeita valores numéricos inválidos', () => {
    expect(() =>
      validateEnvironment({
        ...validEnvironment,
        REDIS_CACHE_TTL: '0'
      })
    ).toThrow('REDIS_CACHE_TTL deve ser um número inteiro positivo')
  })
})
