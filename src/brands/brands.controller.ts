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

import { BrandsService } from '@/brands/brands.service'
import { CreateBrandDto } from '@/brands/dto/create-brand.dto'
import { UpdateBrandDto } from '@/brands/dto/update-brand.dto'
import { Brand } from '@/brands/entities/brand.entity'
import { CurrentUser } from '@/common/decorators/current-user.decorator'
import { IdParamDto } from '@/common/dto/id-param.dto'
import type { AuthenticatedUser } from '@/common/types/authenticated-user.type'

@Controller('brands')
export class BrandsController {
  constructor(private readonly brandsService: BrandsService) {}

  @Post()
  create(
    @Body() dto: CreateBrandDto,
    @CurrentUser() user: AuthenticatedUser
  ): Promise<Brand> {
    return this.brandsService.create(dto, user.id)
  }

  @Get()
  findAll(): Promise<Brand[]> {
    return this.brandsService.findAll()
  }

  @Get(':id')
  findOne(@Param() params: IdParamDto): Promise<Brand> {
    return this.brandsService.findOne(params.id)
  }

  @Patch(':id')
  update(
    @Param() params: IdParamDto,
    @Body() dto: UpdateBrandDto,
    @CurrentUser() user: AuthenticatedUser
  ): Promise<Brand> {
    return this.brandsService.update(params.id, dto, user.id)
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @Param() params: IdParamDto,
    @CurrentUser() user: AuthenticatedUser
  ): Promise<void> {
    return this.brandsService.remove(params.id, user.id)
  }
}
