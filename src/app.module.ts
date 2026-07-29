import { Module } from '@nestjs/common'
import { ConfigModule, ConfigService } from '@nestjs/config'
import { APP_FILTER, APP_GUARD } from '@nestjs/core'
import { TypeOrmModule } from '@nestjs/typeorm'

import { AuthModule } from '@/auth/auth.module'
import { JwtAuthGuard } from '@/auth/jwt-auth.guard'
import { BrandsModule } from '@/brands/brands.module'
import { TypeOrmExceptionFilter } from '@/common/filters/typeorm-exception.filter'
import { validateEnvironment } from '@/config/environment'
import { createTypeOrmOptions } from '@/config/typeorm.config'
import { HealthModule } from '@/health/health.module'
import { AuditModule } from '@/infrastructure/audit/audit.module'
import { CacheModule } from '@/infrastructure/cache/cache.module'
import { MessagingModule } from '@/infrastructure/messaging/messaging.module'
import { ModelsModule } from '@/models/models.module'
import { UsersModule } from '@/users/users.module'
import { VehiclesModule } from '@/vehicles/vehicles.module'

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      validate: validateEnvironment
    }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: createTypeOrmOptions
    }),
    AuditModule,
    CacheModule,
    MessagingModule,
    AuthModule,
    UsersModule,
    BrandsModule,
    ModelsModule,
    VehiclesModule,
    HealthModule
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard
    },
    {
      provide: APP_FILTER,
      useClass: TypeOrmExceptionFilter
    }
  ]
})
export class AppModule {}
