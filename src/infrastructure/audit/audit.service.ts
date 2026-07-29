import {
  Injectable,
  Logger,
  OnApplicationShutdown,
  OnModuleInit
} from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import mongoose, { Connection, Model, Schema } from 'mongoose'

export type AuditEntry = {
  action: 'create' | 'update' | 'remove'
  entity: 'brand' | 'model' | 'vehicle'
  entityId: string
  performedBy: string
  data?: unknown
}

type AuditDocument = AuditEntry & {
  createdAt: Date
}

const auditSchema = new Schema<AuditDocument>(
  {
    action: { type: String, required: true },
    entity: { type: String, required: true },
    entityId: { type: String, required: true },
    performedBy: { type: String, required: true },
    data: { type: Schema.Types.Mixed }
  },
  {
    collection: 'audit_logs',
    timestamps: { createdAt: true, updatedAt: false },
    versionKey: false,
    bufferCommands: false
  }
)

@Injectable()
export class AuditService implements OnModuleInit, OnApplicationShutdown {
  private readonly logger = new Logger(AuditService.name)
  private readonly uri: string
  private readonly connectionTimeout: number
  private connection: Connection | null = null
  private auditModel: Model<AuditDocument> | null = null
  private connectionAttempt: Promise<void> | null = null

  constructor(configService: ConfigService) {
    this.uri = configService.get<string>(
      'MONGODB_URI',
      'mongodb://localhost:27017/aivacol_audit'
    )
    this.connectionTimeout = Number(
      configService.get<string>(
        'MONGODB_CONNECTION_TIMEOUT_MS',
        '1500'
      )
    )
  }

  async onModuleInit(): Promise<void> {
    await this.connect()
  }

  async onApplicationShutdown(): Promise<void> {
    await this.connection?.close().catch(() => undefined)
  }

  async record(entry: AuditEntry): Promise<void> {
    if (!this.auditModel) {
      await this.connect()
    }

    if (!this.auditModel) {
      this.logger.warn(
        `Auditoria ${entry.entity}.${entry.action} ignorada: MongoDB indisponível`
      )
      return
    }

    try {
      await this.auditModel.create(entry)
    } catch (error) {
      this.logger.warn(
        `Falha ao registrar auditoria: ${(error as Error).message}`
      )
    }
  }

  private async connect(): Promise<void> {
    if (this.auditModel) {
      return
    }
    if (this.connectionAttempt) {
      return this.connectionAttempt
    }

    this.connectionAttempt = this.openConnection()
    try {
      await this.connectionAttempt
    } finally {
      this.connectionAttempt = null
    }
  }

  private async openConnection(): Promise<void> {
    let pendingConnection: Connection | null = null
    try {
      pendingConnection = mongoose.createConnection(this.uri, {
        serverSelectionTimeoutMS: this.connectionTimeout
      })
      this.connection = await pendingConnection.asPromise()
      this.auditModel = this.connection.model<AuditDocument>(
        'AuditLog',
        auditSchema
      )
    } catch (error) {
      await pendingConnection?.close().catch(() => undefined)
      this.connection = null
      this.auditModel = null
      this.logger.warn(
        `A aplicação seguirá sem auditoria: ${(error as Error).message}`
      )
    }
  }
}
