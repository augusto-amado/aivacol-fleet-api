import {
  ConflictException,
  NotFoundException
} from '@nestjs/common'
import { Repository } from 'typeorm'

import { Brand } from '@/brands/entities/brand.entity'
import { AuditService } from '@/infrastructure/audit/audit.service'
import { VehicleModel } from '@/models/entities/vehicle-model.entity'
import { ModelsService } from '@/models/models.service'
import { Vehicle } from '@/vehicles/entities/vehicle.entity'

type QueryBuilderMock = {
  where: jest.Mock
  andWhere: jest.Mock
  getOne: jest.Mock
}

describe('ModelsService', () => {
  const userId = '10000000-0000-4000-8000-000000000001'
  const brandId = '20000000-0000-4000-8000-000000000001'
  const modelId = '30000000-0000-4000-8000-000000000001'

  let service: ModelsService
  let modelsRepository: {
    create: jest.Mock
    save: jest.Mock
    find: jest.Mock
    findOne: jest.Mock
    remove: jest.Mock
    merge: jest.Mock
    createQueryBuilder: jest.Mock
  }
  let brandsRepository: {
    existsBy: jest.Mock
  }
  let auditService: {
    record: jest.Mock
  }
  let queryBuilder: QueryBuilderMock
  let model: VehicleModel

  beforeEach(() => {
    model = {
      id: modelId,
      name: 'Onix',
      brandId,
      brand: { id: brandId, name: 'Chevrolet' } as Brand,
      vehicles: [],
      createdBy: userId,
      createdAt: new Date(),
      updatedAt: new Date()
    } as VehicleModel

    queryBuilder = {
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      getOne: jest.fn().mockResolvedValue(null)
    }
    modelsRepository = {
      create: jest.fn((value: object) => value),
      save: jest.fn(),
      find: jest.fn(),
      findOne: jest.fn(),
      remove: jest.fn(),
      merge: jest.fn((entity: VehicleModel, dto: object) =>
        Object.assign(entity, dto)
      ),
      createQueryBuilder: jest.fn().mockReturnValue(queryBuilder)
    }
    brandsRepository = {
      existsBy: jest.fn().mockResolvedValue(true)
    }
    auditService = {
      record: jest.fn().mockResolvedValue(undefined)
    }

    service = new ModelsService(
      modelsRepository as unknown as Repository<VehicleModel>,
      brandsRepository as unknown as Repository<Brand>,
      auditService as unknown as AuditService
    )
  })

  it('cria modelo com o usuário autenticado e registra auditoria', async () => {
    modelsRepository.save.mockResolvedValue(model)
    modelsRepository.findOne.mockResolvedValue(model)

    const result = await service.create(
      { name: 'Onix', brandId },
      userId
    )

    expect(modelsRepository.create).toHaveBeenCalledWith({
      name: 'Onix',
      brandId,
      createdBy: userId
    })
    expect(auditService.record).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'create',
        entityId: modelId,
        performedBy: userId
      })
    )
    expect(result).toBe(model)
  })

  it('rejeita modelo quando a marca não existe', async () => {
    brandsRepository.existsBy.mockResolvedValue(false)

    await expect(
      service.create({ name: 'Onix', brandId }, userId)
    ).rejects.toBeInstanceOf(NotFoundException)
    expect(modelsRepository.save).not.toHaveBeenCalled()
  })

  it('rejeita nome duplicado dentro da mesma marca', async () => {
    queryBuilder.getOne.mockResolvedValue(model)

    await expect(
      service.create({ name: 'Onix', brandId }, userId)
    ).rejects.toBeInstanceOf(ConflictException)
  })

  it('lista modelos com suas marcas', async () => {
    modelsRepository.find.mockResolvedValue([model])

    await expect(service.findAll()).resolves.toEqual([model])
    expect(modelsRepository.find).toHaveBeenCalledWith({
      relations: { brand: true },
      order: { name: 'ASC' }
    })
  })

  it('lança 404 ao consultar modelo inexistente', async () => {
    modelsRepository.findOne.mockResolvedValue(null)

    await expect(service.findOne(modelId)).rejects.toBeInstanceOf(
      NotFoundException
    )
  })

  it('atualiza modelo e registra o autor da alteração', async () => {
    modelsRepository.findOne.mockResolvedValue(model)
    modelsRepository.save.mockResolvedValue({ ...model, name: 'Onix Plus' })

    const result = await service.update(
      modelId,
      { name: 'Onix Plus' },
      userId
    )

    expect(modelsRepository.save).toHaveBeenCalled()
    expect(auditService.record).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'update',
        entityId: modelId,
        performedBy: userId
      })
    )
    expect(result.name).toBe('Onix Plus')
  })

  it('impede remoção de modelo com veículos', async () => {
    model.vehicles = [{ id: 'vehicle-id' } as Vehicle]
    modelsRepository.findOne.mockResolvedValue(model)

    await expect(service.remove(modelId, userId)).rejects.toBeInstanceOf(
      ConflictException
    )
    expect(modelsRepository.remove).not.toHaveBeenCalled()
  })

  it('remove modelo sem veículos e audita a operação', async () => {
    modelsRepository.findOne.mockResolvedValue(model)
    modelsRepository.remove.mockResolvedValue(model)

    await service.remove(modelId, userId)

    expect(modelsRepository.remove).toHaveBeenCalledWith(model)
    expect(auditService.record).toHaveBeenCalledWith({
      action: 'remove',
      entity: 'model',
      entityId: modelId,
      performedBy: userId
    })
  })
})
