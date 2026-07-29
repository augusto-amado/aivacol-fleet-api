import {
  ConflictException,
  NotFoundException
} from '@nestjs/common'
import { Repository } from 'typeorm'

import { AuditService } from '@/infrastructure/audit/audit.service'
import { RedisService } from '@/infrastructure/cache/redis.service'
import { EventPublisherService } from '@/infrastructure/messaging/event-publisher.service'
import { VehicleModel } from '@/models/entities/vehicle-model.entity'
import { Vehicle } from '@/vehicles/entities/vehicle.entity'
import { VehiclesService } from '@/vehicles/vehicles.service'

describe('VehiclesService', () => {
  const userId = '10000000-0000-4000-8000-000000000001'
  const modelId = '30000000-0000-4000-8000-000000000001'
  const vehicleId = '40000000-0000-4000-8000-000000000001'
  const dto = {
    licensePlate: 'BRA2E19',
    chassis: '9BWZZZ377VT004251',
    renavam: '00123456789',
    year: 2023,
    modelId
  }

  let service: VehiclesService
  let vehiclesRepository: {
    create: jest.Mock
    save: jest.Mock
    find: jest.Mock
    findOne: jest.Mock
    remove: jest.Mock
    merge: jest.Mock
  }
  let modelsRepository: {
    existsBy: jest.Mock
  }
  let redisService: {
    get: jest.Mock
    set: jest.Mock
    del: jest.Mock
  }
  let eventPublisher: {
    publish: jest.Mock
  }
  let auditService: {
    record: jest.Mock
  }
  let vehicle: Vehicle

  beforeEach(() => {
    vehicle = {
      id: vehicleId,
      ...dto,
      model: { id: modelId, name: 'T-Cross' } as VehicleModel,
      createdBy: userId,
      createdAt: new Date(),
      updatedAt: new Date()
    } as Vehicle
    vehiclesRepository = {
      create: jest.fn((value: object) => value),
      save: jest.fn(),
      find: jest.fn(),
      findOne: jest.fn(),
      remove: jest.fn(),
      merge: jest.fn((entity: Vehicle, value: object) =>
        Object.assign(entity, value)
      )
    }
    modelsRepository = {
      existsBy: jest.fn().mockResolvedValue(true)
    }
    redisService = {
      get: jest.fn().mockResolvedValue(null),
      set: jest.fn().mockResolvedValue(undefined),
      del: jest.fn().mockResolvedValue(undefined)
    }
    eventPublisher = {
      publish: jest.fn().mockResolvedValue(undefined)
    }
    auditService = {
      record: jest.fn().mockResolvedValue(undefined)
    }

    service = new VehiclesService(
      vehiclesRepository as unknown as Repository<Vehicle>,
      modelsRepository as unknown as Repository<VehicleModel>,
      redisService as unknown as RedisService,
      eventPublisher as unknown as EventPublisherService,
      auditService as unknown as AuditService
    )
  })

  it('cria veículo, invalida cache, publica evento e audita', async () => {
    vehiclesRepository.findOne
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(vehicle)
    vehiclesRepository.save.mockResolvedValue(vehicle)

    const result = await service.create(dto, userId)

    expect(redisService.del).toHaveBeenCalledWith(
      'vehicles:list',
      `vehicles:${vehicleId}`
    )
    expect(eventPublisher.publish).toHaveBeenCalledWith(
      'vehicle.created',
      expect.objectContaining({ actorId: userId, data: vehicle })
    )
    expect(auditService.record).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'create',
        entity: 'vehicle',
        entityId: vehicleId
      })
    )
    expect(result).toBe(vehicle)
  })

  it('rejeita criação com modelo inexistente', async () => {
    modelsRepository.existsBy.mockResolvedValue(false)

    await expect(service.create(dto, userId)).rejects.toBeInstanceOf(
      NotFoundException
    )
    expect(vehiclesRepository.save).not.toHaveBeenCalled()
  })

  it('rejeita placa duplicada', async () => {
    vehiclesRepository.findOne.mockResolvedValue(vehicle)

    await expect(service.create(dto, userId)).rejects.toBeInstanceOf(
      ConflictException
    )
  })

  it('retorna lista do cache sem consultar o banco', async () => {
    redisService.get.mockResolvedValue([vehicle])

    await expect(service.findAll()).resolves.toEqual([vehicle])
    expect(vehiclesRepository.find).not.toHaveBeenCalled()
  })

  it('consulta e armazena lista quando ocorre cache miss', async () => {
    vehiclesRepository.find.mockResolvedValue([vehicle])

    await expect(service.findAll()).resolves.toEqual([vehicle])
    expect(redisService.set).toHaveBeenCalledWith('vehicles:list', [vehicle])
  })

  it('retorna veículo por id do cache', async () => {
    redisService.get.mockResolvedValue(vehicle)

    await expect(service.findOne(vehicleId)).resolves.toBe(vehicle)
    expect(vehiclesRepository.findOne).not.toHaveBeenCalled()
  })

  it('consulta banco e popula cache por id quando ocorre cache miss', async () => {
    vehiclesRepository.findOne.mockResolvedValue(vehicle)

    await expect(service.findOne(vehicleId)).resolves.toBe(vehicle)
    expect(redisService.set).toHaveBeenCalledWith(
      `vehicles:${vehicleId}`,
      vehicle
    )
  })

  it('lança 404 ao consultar veículo inexistente', async () => {
    vehiclesRepository.findOne.mockResolvedValue(null)

    await expect(service.findOne(vehicleId)).rejects.toBeInstanceOf(
      NotFoundException
    )
    expect(redisService.set).not.toHaveBeenCalled()
  })

  it('atualiza veículo e invalida lista e item em cache', async () => {
    vehiclesRepository.findOne
      .mockResolvedValueOnce(vehicle)
      .mockResolvedValueOnce({ ...vehicle, year: 2024 })
    vehiclesRepository.save.mockResolvedValue({ ...vehicle, year: 2024 })

    const result = await service.update(vehicleId, { year: 2024 }, userId)

    expect(result.year).toBe(2024)
    expect(redisService.del).toHaveBeenCalledWith(
      'vehicles:list',
      `vehicles:${vehicleId}`
    )
    expect(eventPublisher.publish).toHaveBeenCalledWith(
      'vehicle.updated',
      expect.any(Object)
    )
  })

  it('permite manter identificador pertencente ao próprio veículo', async () => {
    vehiclesRepository.findOne
      .mockResolvedValueOnce(vehicle)
      .mockResolvedValueOnce(vehicle)
      .mockResolvedValueOnce(vehicle)
    vehiclesRepository.save.mockResolvedValue(vehicle)

    await expect(
      service.update(vehicleId, { licensePlate: dto.licensePlate }, userId)
    ).resolves.toBe(vehicle)
  })

  it('remove veículo e invalida cache antes de publicar evento', async () => {
    vehiclesRepository.findOne.mockResolvedValue(vehicle)
    vehiclesRepository.remove.mockImplementation(
      async (removedVehicle: Vehicle) => {
        Object.assign(removedVehicle, { id: undefined })
        return removedVehicle
      }
    )

    await service.remove(vehicleId, userId)

    expect(vehiclesRepository.remove).toHaveBeenCalledWith(vehicle)
    expect(redisService.del).toHaveBeenCalledWith(
      'vehicles:list',
      `vehicles:${vehicleId}`
    )
    expect(eventPublisher.publish).toHaveBeenCalledWith(
      'vehicle.removed',
      expect.objectContaining({
        data: expect.objectContaining({ id: vehicleId })
      })
    )
    expect(auditService.record).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'remove', entityId: vehicleId })
    )
  })
})
