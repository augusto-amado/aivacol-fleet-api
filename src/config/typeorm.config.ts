import { ConfigService } from '@nestjs/config'
import { TypeOrmModuleOptions } from '@nestjs/typeorm'

export const createTypeOrmOptions = (
  configService: ConfigService
): TypeOrmModuleOptions => ({
  type: 'mssql',
  host: configService.get<string>('DB_HOST', 'localhost'),
  port: Number(configService.get<string>('DB_PORT', '1433')),
  username: configService.get<string>('DB_USERNAME', 'sa'),
  password: configService.getOrThrow<string>('DB_PASSWORD'),
  database: configService.get<string>('DB_DATABASE', 'aivacol_fleet'),
  autoLoadEntities: true,
  synchronize: false,
  logging: configService.get<string>('NODE_ENV') === 'development',
  options: {
    encrypt: configService.get<string>('DB_ENCRYPT', 'false') === 'true',
    trustServerCertificate:
      configService.get<string>('DB_TRUST_SERVER_CERTIFICATE', 'true') ===
      'true'
  }
})
