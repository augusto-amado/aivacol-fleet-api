import {
  Injectable,
  Logger,
  OnApplicationShutdown,
  OnModuleInit
} from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import Redis from 'ioredis'

@Injectable()
export class RedisService implements OnModuleInit, OnApplicationShutdown {
  private readonly logger = new Logger(RedisService.name)
  private readonly client: Redis
  private readonly defaultTtl: number

  constructor(configService: ConfigService) {
    this.defaultTtl = Number(
      configService.get<string>('REDIS_CACHE_TTL', '60')
    )
    this.client = new Redis({
      host: configService.get<string>('REDIS_HOST', 'localhost'),
      port: Number(configService.get<string>('REDIS_PORT', '6379')),
      password: configService.get<string>('REDIS_PASSWORD') || undefined,
      lazyConnect: true,
      enableOfflineQueue: false,
      maxRetriesPerRequest: 1,
      retryStrategy: (attempt: number): number =>
        Math.min(attempt * 200, 2000)
    })

    this.client.on('error', (error: Error) => {
      this.logger.warn(`Redis indisponível: ${error.message}`)
    })
  }

  async onModuleInit(): Promise<void> {
    try {
      await this.client.connect()
    } catch (error) {
      this.logger.warn(
        `A aplicação seguirá sem cache: ${(error as Error).message}`
      )
    }
  }

  async onApplicationShutdown(): Promise<void> {
    if (this.client.status === 'ready') {
      await this.client.quit()
    } else {
      this.client.disconnect()
    }
  }

  async get<T>(key: string): Promise<T | null> {
    try {
      const value = await this.client.get(key)
      return value ? (JSON.parse(value) as T) : null
    } catch (error) {
      this.logOperationFailure('leitura', error)
      return null
    }
  }

  async set<T>(key: string, value: T, ttl = this.defaultTtl): Promise<void> {
    try {
      await this.client.set(key, JSON.stringify(value), 'EX', ttl)
    } catch (error) {
      this.logOperationFailure('escrita', error)
    }
  }

  async del(...keys: string[]): Promise<void> {
    if (keys.length === 0) {
      return
    }

    try {
      await this.client.del(...keys)
    } catch (error) {
      this.logOperationFailure('remoção', error)
    }
  }

  private logOperationFailure(operation: string, error: unknown): void {
    this.logger.warn(
      `Falha de ${operation} no Redis: ${(error as Error).message}`
    )
  }
}
