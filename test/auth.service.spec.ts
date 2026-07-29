import { UnauthorizedException } from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import bcrypt from 'bcrypt'

import { AuthService } from '@/auth/auth.service'
import { User } from '@/users/entities/user.entity'
import { UsersService } from '@/users/users.service'

describe('AuthService', () => {
  let service: AuthService
  let usersService: {
    findByEmailWithPassword: jest.Mock
  }
  let jwtService: {
    signAsync: jest.Mock
  }
  let user: User

  beforeAll(async () => {
    user = {
      id: '10000000-0000-4000-8000-000000000001',
      nickname: 'aivacol',
      name: 'Usuário Aivacol',
      email: 'aivacol@aivacol.com',
      password: await bcrypt.hash('aivacol123', 4),
      createdBy: '10000000-0000-4000-8000-000000000001',
      createdAt: new Date(),
      updatedAt: new Date()
    } as User
  })

  beforeEach(() => {
    usersService = {
      findByEmailWithPassword: jest.fn()
    }
    jwtService = {
      signAsync: jest.fn().mockResolvedValue('signed.jwt.token')
    }
    service = new AuthService(
      usersService as unknown as UsersService,
      jwtService as unknown as JwtService
    )
  })

  it('retorna JWT com identidade mínima para credenciais válidas', async () => {
    usersService.findByEmailWithPassword.mockResolvedValue(user)

    await expect(
      service.login({
        email: user.email,
        password: 'aivacol123'
      })
    ).resolves.toEqual({ access_token: 'signed.jwt.token' })
    expect(jwtService.signAsync).toHaveBeenCalledWith({
      sub: user.id,
      email: user.email,
      nickname: user.nickname
    })
  })

  it('não revela se o e-mail existe quando a senha está errada', async () => {
    usersService.findByEmailWithPassword.mockResolvedValue(user)

    await expect(
      service.login({
        email: user.email,
        password: 'senha-incorreta'
      })
    ).rejects.toThrow('E-mail ou senha inválidos')
    expect(jwtService.signAsync).not.toHaveBeenCalled()
  })

  it('rejeita usuário inexistente com UnauthorizedException', async () => {
    usersService.findByEmailWithPassword.mockResolvedValue(null)

    await expect(
      service.login({
        email: 'unknown@aivacol.com',
        password: 'aivacol123'
      })
    ).rejects.toBeInstanceOf(UnauthorizedException)
  })
})
