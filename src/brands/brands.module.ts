import { Module } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'

import { BrandsController } from '@/brands/brands.controller'
import { BrandsService } from '@/brands/brands.service'
import { Brand } from '@/brands/entities/brand.entity'

@Module({
  imports: [TypeOrmModule.forFeature([Brand])],
  controllers: [BrandsController],
  providers: [BrandsService],
  exports: [BrandsService]
})
export class BrandsModule {}
