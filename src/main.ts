import { ValidationPipe } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { NestFactory } from '@nestjs/core'
import helmet from 'helmet'

import { AppModule } from '@/app.module'

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule)
  const configService = app.get(ConfigService)
  const corsOrigin = configService.get<string>('CORS_ORIGIN', '*')

  app.use(helmet())
  app.enableCors({
    origin:
      corsOrigin === '*'
        ? '*'
        : corsOrigin.split(',').map((origin) => origin.trim())
  })
  app.enableShutdownHooks()
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true
    })
  )

  await app.listen(Number(configService.get<string>('PORT', '3000')))
}

void bootstrap()
