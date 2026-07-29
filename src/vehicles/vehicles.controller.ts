import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post
} from '@nestjs/common'

import { CurrentUser } from '@/common/decorators/current-user.decorator'
import { IdParamDto } from '@/common/dto/id-param.dto'
import type { AuthenticatedUser } from '@/common/types/authenticated-user.type'
import { CreateVehicleDto } from '@/vehicles/dto/create-vehicle.dto'
import { UpdateVehicleDto } from '@/vehicles/dto/update-vehicle.dto'
import { Vehicle } from '@/vehicles/entities/vehicle.entity'
import { VehiclesService } from '@/vehicles/vehicles.service'

@Controller('vehicles')
export class VehiclesController {
  constructor(private readonly vehiclesService: VehiclesService) {}

  @Post()
  create(
    @Body() dto: CreateVehicleDto,
    @CurrentUser() user: AuthenticatedUser
  ): Promise<Vehicle> {
    return this.vehiclesService.create(dto, user.id)
  }

  @Get()
  findAll(): Promise<Vehicle[]> {
    return this.vehiclesService.findAll()
  }

  @Get(':id')
  findOne(@Param() params: IdParamDto): Promise<Vehicle> {
    return this.vehiclesService.findOne(params.id)
  }

  @Patch(':id')
  update(
    @Param() params: IdParamDto,
    @Body() dto: UpdateVehicleDto,
    @CurrentUser() user: AuthenticatedUser
  ): Promise<Vehicle> {
    return this.vehiclesService.update(params.id, dto, user.id)
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @Param() params: IdParamDto,
    @CurrentUser() user: AuthenticatedUser
  ): Promise<void> {
    return this.vehiclesService.remove(params.id, user.id)
  }
}
