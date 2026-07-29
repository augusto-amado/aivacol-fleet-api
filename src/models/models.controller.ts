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
import { CreateModelDto } from '@/models/dto/create-model.dto'
import { UpdateModelDto } from '@/models/dto/update-model.dto'
import { VehicleModel } from '@/models/entities/vehicle-model.entity'
import { ModelsService } from '@/models/models.service'

@Controller('models')
export class ModelsController {
  constructor(private readonly modelsService: ModelsService) {}

  @Post()
  create(
    @Body() dto: CreateModelDto,
    @CurrentUser() user: AuthenticatedUser
  ): Promise<VehicleModel> {
    return this.modelsService.create(dto, user.id)
  }

  @Get()
  findAll(): Promise<VehicleModel[]> {
    return this.modelsService.findAll()
  }

  @Get(':id')
  findOne(@Param() params: IdParamDto): Promise<VehicleModel> {
    return this.modelsService.findOne(params.id)
  }

  @Patch(':id')
  update(
    @Param() params: IdParamDto,
    @Body() dto: UpdateModelDto,
    @CurrentUser() user: AuthenticatedUser
  ): Promise<VehicleModel> {
    return this.modelsService.update(params.id, dto, user.id)
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @Param() params: IdParamDto,
    @CurrentUser() user: AuthenticatedUser
  ): Promise<void> {
    return this.modelsService.remove(params.id, user.id)
  }
}
