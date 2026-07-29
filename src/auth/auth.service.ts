import { Injectable, UnauthorizedException } from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import bcrypt from 'bcrypt'

import { LoginDto } from '@/auth/dto/login.dto'
import type { JwtPayload } from '@/auth/types/jwt-payload.type'
import { UsersService } from '@/users/users.service'

type LoginResponse = {
  access_token: string
}

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService
  ) {}

  async login(dto: LoginDto): Promise<LoginResponse> {
    const user = await this.usersService.findByEmailWithPassword(dto.email)

    if (!user || !(await bcrypt.compare(dto.password, user.password))) {
      throw new UnauthorizedException('E-mail ou senha inválidos')
    }

    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      nickname: user.nickname
    }

    return {
      access_token: await this.jwtService.signAsync(payload)
    }
  }
}
