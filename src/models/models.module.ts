import { Module } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'

import { Brand } from '@/brands/entities/brand.entity'
import { VehicleModel } from '@/models/entities/vehicle-model.entity'
import { ModelsController } from '@/models/models.controller'
import { ModelsService } from '@/models/models.service'

@Module({
  imports: [TypeOrmModule.forFeature([VehicleModel, Brand])],
  controllers: [ModelsController],
  providers: [ModelsService],
  exports: [ModelsService]
})
export class ModelsModule {}
