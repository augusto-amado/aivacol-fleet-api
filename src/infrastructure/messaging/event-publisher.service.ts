import {
  Injectable,
  Logger,
  OnApplicationShutdown,
  OnModuleInit
} from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import amqp, { Channel, ChannelModel } from 'amqplib'

type DomainEvent = {
  eventId: string
  occurredAt: string
  actorId: string
  data: unknown
}

@Injectable()
export class EventPublisherService
  implements OnModuleInit, OnApplicationShutdown
{
  private readonly logger = new Logger(EventPublisherService.name)
  private readonly url: string
  private readonly exchange: string
  private readonly connectionTimeout: number
  private connection: ChannelModel | null = null
  private channel: Channel | null = null

  constructor(configService: ConfigService) {
    this.url = configService.get<string>(
      'RABBITMQ_URL',
      'amqp://guest:guest@localhost:5672'
    )
    this.exchange = configService.get<string>(
      'RABBITMQ_EXCHANGE',
      'fleet.events'
    )
    this.connectionTimeout = Number(
      configService.get<string>(
        'RABBITMQ_CONNECTION_TIMEOUT_MS',
        '1500'
      )
    )
  }

  async onModuleInit(): Promise<void> {
    await this.connect()
  }

  async onApplicationShutdown(): Promise<void> {
    await this.channel?.close().catch(() => undefined)
    await this.connection?.close().catch(() => undefined)
  }

  async publish(routingKey: string, event: DomainEvent): Promise<void> {
    try {
      if (!this.channel) {
        await this.connect()
      }

      if (!this.channel) {
        return
      }

      this.channel.publish(
        this.exchange,
        routingKey,
        Buffer.from(JSON.stringify(event)),
        {
          contentType: 'application/json',
          persistent: true
        }
      )
    } catch (error) {
      this.channel = null
      this.connection = null
      this.logger.warn(
        `Evento ${routingKey} não publicado: ${(error as Error).message}`
      )
    }
  }

  private async connect(): Promise<void> {
    try {
      this.connection = await amqp.connect(this.url, {
        timeout: this.connectionTimeout
      })
      this.channel = await this.connection.createChannel()
      await this.channel.assertExchange(this.exchange, 'topic', {
        durable: true
      })
      this.connection.on('close', () => {
        this.channel = null
        this.connection = null
      })
      this.connection.on('error', (error: Error) => {
        this.logger.warn(`RabbitMQ indisponível: ${error.message}`)
      })
    } catch (error) {
      this.channel = null
      this.connection = null
      this.logger.warn(
        `A aplicação seguirá sem mensageria: ${(error as Error).message}`
      )
    }
  }
}
