import { Module } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'

import { VehicleModel } from '@/models/entities/vehicle-model.entity'
import { Vehicle } from '@/vehicles/entities/vehicle.entity'
import { VehiclesController } from '@/vehicles/vehicles.controller'
import { VehiclesService } from '@/vehicles/vehicles.service'

@Module({
  imports: [TypeOrmModule.forFeature([Vehicle, VehicleModel])],
  controllers: [VehiclesController],
  providers: [VehiclesService]
})
export class VehiclesModule {}
