import {
  ConflictException,
  NotFoundException
} from '@nestjs/common'
import { Repository } from 'typeorm'

import { Brand } from '@/brands/entities/brand.entity'
import { BrandsService } from '@/brands/brands.service'
import { AuditService } from '@/infrastructure/audit/audit.service'
import { VehicleModel } from '@/models/entities/vehicle-model.entity'

describe('BrandsService', () => {
  const userId = '10000000-0000-4000-8000-000000000001'
  const brandId = '20000000-0000-4000-8000-000000000001'

  let service: BrandsService
  let brandsRepository: {
    create: jest.Mock
    save: jest.Mock
    find: jest.Mock
    findOne: jest.Mock
    remove: jest.Mock
    merge: jest.Mock
    createQueryBuilder: jest.Mock
  }
  let auditService: {
    record: jest.Mock
  }
  let uniqueQuery: {
    where: jest.Mock
    getOne: jest.Mock
  }
  let brand: Brand

  beforeEach(() => {
    brand = {
      id: brandId,
      name: 'Toyota',
      models: [],
      createdBy: userId,
      createdAt: new Date(),
      updatedAt: new Date()
    } as Brand
    uniqueQuery = {
      where: jest.fn().mockReturnThis(),
      getOne: jest.fn().mockResolvedValue(null)
    }
    brandsRepository = {
      create: jest.fn((value: object) => value),
      save: jest.fn(),
      find: jest.fn(),
      findOne: jest.fn(),
      remove: jest.fn(),
      merge: jest.fn((entity: Brand, dto: object) =>
        Object.assign(entity, dto)
      ),
      createQueryBuilder: jest.fn().mockReturnValue(uniqueQuery)
    }
    auditService = {
      record: jest.fn().mockResolvedValue(undefined)
    }
    service = new BrandsService(
      brandsRepository as unknown as Repository<Brand>,
      auditService as unknown as AuditService
    )
  })

  it('cria marca com createdBy do token e registra auditoria', async () => {
    brandsRepository.save.mockResolvedValue(brand)

    await expect(service.create({ name: 'Toyota' }, userId)).resolves.toBe(
      brand
    )
    expect(brandsRepository.create).toHaveBeenCalledWith({
      name: 'Toyota',
      createdBy: userId
    })
    expect(auditService.record).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'create',
        entity: 'brand',
        performedBy: userId
      })
    )
  })

  it('rejeita marca com nome duplicado', async () => {
    uniqueQuery.getOne.mockResolvedValue(brand)

    await expect(
      service.create({ name: 'Toyota' }, userId)
    ).rejects.toBeInstanceOf(ConflictException)
  })

  it('lista marcas em ordem alfabética', async () => {
    brandsRepository.find.mockResolvedValue([brand])

    await expect(service.findAll()).resolves.toEqual([brand])
    expect(brandsRepository.find).toHaveBeenCalledWith({
      order: { name: 'ASC' }
    })
  })

  it('lança 404 para marca inexistente', async () => {
    brandsRepository.findOne.mockResolvedValue(null)

    await expect(service.findOne(brandId)).rejects.toBeInstanceOf(
      NotFoundException
    )
  })

  it('atualiza e audita marca existente', async () => {
    brandsRepository.findOne.mockResolvedValue(brand)
    brandsRepository.save.mockResolvedValue({ ...brand, name: 'Toyota Motors' })

    const result = await service.update(
      brandId,
      { name: 'Toyota Motors' },
      userId
    )

    expect(result.name).toBe('Toyota Motors')
    expect(auditService.record).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'update',
        entityId: brandId,
        performedBy: userId
      })
    )
  })

  it('impede remoção quando existem modelos associados', async () => {
    brand.models = [{ id: 'model-id' } as VehicleModel]
    brandsRepository.findOne.mockResolvedValue(brand)

    await expect(service.remove(brandId, userId)).rejects.toBeInstanceOf(
      ConflictException
    )
    expect(brandsRepository.remove).not.toHaveBeenCalled()
  })

  it('remove marca sem modelos e registra auditoria', async () => {
    brandsRepository.findOne.mockResolvedValue(brand)
    brandsRepository.remove.mockResolvedValue(brand)

    await service.remove(brandId, userId)

    expect(brandsRepository.remove).toHaveBeenCalledWith(brand)
    expect(auditService.record).toHaveBeenCalledWith({
      action: 'remove',
      entity: 'brand',
      entityId: brandId,
      performedBy: userId
    })
  })
})
