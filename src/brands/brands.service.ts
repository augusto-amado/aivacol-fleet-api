import {
  ConflictException,
  Injectable,
  NotFoundException
} from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { Repository } from 'typeorm'

import { CreateBrandDto } from '@/brands/dto/create-brand.dto'
import { UpdateBrandDto } from '@/brands/dto/update-brand.dto'
import { Brand } from '@/brands/entities/brand.entity'
import { AuditService } from '@/infrastructure/audit/audit.service'

@Injectable()
export class BrandsService {
  constructor(
    @InjectRepository(Brand)
    private readonly brandsRepository: Repository<Brand>,
    private readonly auditService: AuditService
  ) {}

  async create(dto: CreateBrandDto, createdBy: string): Promise<Brand> {
    await this.ensureNameIsUnique(dto.name)
    const brand = this.brandsRepository.create({ ...dto, createdBy })
    const savedBrand = await this.brandsRepository.save(brand)
    await this.auditService.record({
      action: 'create',
      entity: 'brand',
      entityId: savedBrand.id,
      performedBy: createdBy,
      data: dto
    })
    return savedBrand
  }

  async findAll(): Promise<Brand[]> {
    return this.brandsRepository.find({
      order: { name: 'ASC' }
    })
  }

  async findOne(id: string): Promise<Brand> {
    const brand = await this.brandsRepository.findOne({
      where: { id },
      relations: { models: true }
    })
    if (!brand) {
      throw new NotFoundException('Marca não encontrada')
    }
    return brand
  }

  async update(
    id: string,
    dto: UpdateBrandDto,
    performedBy: string
  ): Promise<Brand> {
    const brand = await this.findOne(id)
    if (dto.name && dto.name.toLowerCase() !== brand.name.toLowerCase()) {
      await this.ensureNameIsUnique(dto.name)
    }
    const savedBrand = await this.brandsRepository.save(
      this.brandsRepository.merge(brand, dto)
    )
    await this.auditService.record({
      action: 'update',
      entity: 'brand',
      entityId: id,
      performedBy,
      data: dto
    })
    return savedBrand
  }

  async remove(id: string, performedBy: string): Promise<void> {
    const brand = await this.findOne(id)
    if (brand.models.length > 0) {
      throw new ConflictException(
        'Não é possível remover uma marca com modelos associados'
      )
    }
    await this.brandsRepository.remove(brand)
    await this.auditService.record({
      action: 'remove',
      entity: 'brand',
      entityId: id,
      performedBy
    })
  }

  private async ensureNameIsUnique(name: string): Promise<void> {
    const existing = await this.brandsRepository
      .createQueryBuilder('brand')
      .where('LOWER(brand.name) = LOWER(:name)', { name })
      .getOne()
    if (existing) {
      throw new ConflictException('Já existe uma marca com este nome')
    }
  }
}
