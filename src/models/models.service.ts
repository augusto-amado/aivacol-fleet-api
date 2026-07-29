import {
  ConflictException,
  Injectable,
  NotFoundException
} from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { Repository } from 'typeorm'

import { Brand } from '@/brands/entities/brand.entity'
import { AuditService } from '@/infrastructure/audit/audit.service'
import { CreateModelDto } from '@/models/dto/create-model.dto'
import { UpdateModelDto } from '@/models/dto/update-model.dto'
import { VehicleModel } from '@/models/entities/vehicle-model.entity'

@Injectable()
export class ModelsService {
  constructor(
    @InjectRepository(VehicleModel)
    private readonly modelsRepository: Repository<VehicleModel>,
    @InjectRepository(Brand)
    private readonly brandsRepository: Repository<Brand>,
    private readonly auditService: AuditService
  ) {}

  async create(dto: CreateModelDto, createdBy: string): Promise<VehicleModel> {
    await this.ensureBrandExists(dto.brandId)
    await this.ensureNameIsUniqueForBrand(dto.name, dto.brandId)
    const model = this.modelsRepository.create({ ...dto, createdBy })
    const savedModel = await this.modelsRepository.save(model)
    await this.auditService.record({
      action: 'create',
      entity: 'model',
      entityId: savedModel.id,
      performedBy: createdBy,
      data: dto
    })
    return this.findOne(savedModel.id)
  }

  async findAll(): Promise<VehicleModel[]> {
    return this.modelsRepository.find({
      relations: { brand: true },
      order: { name: 'ASC' }
    })
  }

  async findOne(id: string): Promise<VehicleModel> {
    const model = await this.modelsRepository.findOne({
      where: { id },
      relations: { brand: true, vehicles: true }
    })
    if (!model) {
      throw new NotFoundException('Modelo não encontrado')
    }
    return model
  }

  async update(
    id: string,
    dto: UpdateModelDto,
    performedBy: string
  ): Promise<VehicleModel> {
    const model = await this.findOne(id)
    const brandId = dto.brandId ?? model.brandId
    const name = dto.name ?? model.name

    if (dto.brandId) {
      await this.ensureBrandExists(dto.brandId)
    }
    if (
      name.toLowerCase() !== model.name.toLowerCase() ||
      brandId !== model.brandId
    ) {
      await this.ensureNameIsUniqueForBrand(name, brandId)
    }

    await this.modelsRepository.save(this.modelsRepository.merge(model, dto))
    await this.auditService.record({
      action: 'update',
      entity: 'model',
      entityId: id,
      performedBy,
      data: dto
    })
    return this.findOne(id)
  }

  async remove(id: string, performedBy: string): Promise<void> {
    const model = await this.findOne(id)
    if (model.vehicles.length > 0) {
      throw new ConflictException(
        'Não é possível remover um modelo com veículos associados'
      )
    }
    await this.modelsRepository.remove(model)
    await this.auditService.record({
      action: 'remove',
      entity: 'model',
      entityId: id,
      performedBy
    })
  }

  private async ensureBrandExists(brandId: string): Promise<void> {
    if (!(await this.brandsRepository.existsBy({ id: brandId }))) {
      throw new NotFoundException('Marca não encontrada')
    }
  }

  private async ensureNameIsUniqueForBrand(
    name: string,
    brandId: string
  ): Promise<void> {
    const existing = await this.modelsRepository
      .createQueryBuilder('model')
      .where('model.brand_id = :brandId', { brandId })
      .andWhere('LOWER(model.name) = LOWER(:name)', { name })
      .getOne()
    if (existing) {
      throw new ConflictException(
        'Já existe um modelo com este nome para a marca'
      )
    }
  }
}
