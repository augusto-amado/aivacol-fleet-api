import { randomUUID } from 'crypto'

import {
  ConflictException,
  Injectable,
  NotFoundException
} from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { Repository } from 'typeorm'

import { AuditService } from '@/infrastructure/audit/audit.service'
import { RedisService } from '@/infrastructure/cache/redis.service'
import { EventPublisherService } from '@/infrastructure/messaging/event-publisher.service'
import { VehicleModel } from '@/models/entities/vehicle-model.entity'
import { CreateVehicleDto } from '@/vehicles/dto/create-vehicle.dto'
import { UpdateVehicleDto } from '@/vehicles/dto/update-vehicle.dto'
import { Vehicle } from '@/vehicles/entities/vehicle.entity'

const VEHICLES_LIST_CACHE_KEY = 'vehicles:list'
const vehicleCacheKey = (id: string): string => `vehicles:${id}`

@Injectable()
export class VehiclesService {
  constructor(
    @InjectRepository(Vehicle)
    private readonly vehiclesRepository: Repository<Vehicle>,
    @InjectRepository(VehicleModel)
    private readonly modelsRepository: Repository<VehicleModel>,
    private readonly redisService: RedisService,
    private readonly eventPublisher: EventPublisherService,
    private readonly auditService: AuditService
  ) {}

  async create(dto: CreateVehicleDto, createdBy: string): Promise<Vehicle> {
    await this.ensureModelExists(dto.modelId)
    await this.ensureIdentifiersAreUnique(dto)
    const vehicle = this.vehiclesRepository.create({ ...dto, createdBy })
    const savedVehicle = await this.vehiclesRepository.save(vehicle)

    await this.invalidateCache(savedVehicle.id)
    await this.publishAndAudit('created', savedVehicle, createdBy, dto)
    return this.findOneFromDatabase(savedVehicle.id)
  }

  async findAll(): Promise<Vehicle[]> {
    const cached = await this.redisService.get<Vehicle[]>(
      VEHICLES_LIST_CACHE_KEY
    )
    if (cached) {
      return cached
    }

    const vehicles = await this.vehiclesRepository.find({
      relations: { model: { brand: true } },
      order: { createdAt: 'DESC' }
    })
    await this.redisService.set(VEHICLES_LIST_CACHE_KEY, vehicles)
    return vehicles
  }

  async findOne(id: string): Promise<Vehicle> {
    const cached = await this.redisService.get<Vehicle>(vehicleCacheKey(id))
    if (cached) {
      return cached
    }

    const vehicle = await this.findOneFromDatabase(id)
    await this.redisService.set(vehicleCacheKey(id), vehicle)
    return vehicle
  }

  async update(
    id: string,
    dto: UpdateVehicleDto,
    performedBy: string
  ): Promise<Vehicle> {
    const vehicle = await this.findOneFromDatabase(id)
    if (dto.modelId) {
      await this.ensureModelExists(dto.modelId)
    }
    await this.ensureIdentifiersAreUnique(dto, id)

    const savedVehicle = await this.vehiclesRepository.save(
      this.vehiclesRepository.merge(vehicle, dto)
    )
    await this.invalidateCache(id)
    await this.publishAndAudit('updated', savedVehicle, performedBy, dto)
    return this.findOneFromDatabase(id)
  }

  async remove(id: string, performedBy: string): Promise<void> {
    const vehicle = await this.findOneFromDatabase(id)
    const removedVehicle: Vehicle = { ...vehicle }
    await this.vehiclesRepository.remove(vehicle)
    await this.invalidateCache(id)
    await this.publishAndAudit('removed', removedVehicle, performedBy)
  }

  private async findOneFromDatabase(id: string): Promise<Vehicle> {
    const vehicle = await this.vehiclesRepository.findOne({
      where: { id },
      relations: { model: { brand: true } }
    })
    if (!vehicle) {
      throw new NotFoundException('Veículo não encontrado')
    }
    return vehicle
  }

  private async ensureModelExists(modelId: string): Promise<void> {
    if (!(await this.modelsRepository.existsBy({ id: modelId }))) {
      throw new NotFoundException('Modelo não encontrado')
    }
  }

  private async ensureIdentifiersAreUnique(
    dto: UpdateVehicleDto,
    ignoredId?: string
  ): Promise<void> {
    const checks: Array<{
      field: 'licensePlate' | 'chassis' | 'renavam'
      value: string | undefined
      label: string
    }> = [
      {
        field: 'licensePlate',
        value: dto.licensePlate,
        label: 'placa'
      },
      { field: 'chassis', value: dto.chassis, label: 'chassi' },
      { field: 'renavam', value: dto.renavam, label: 'Renavam' }
    ]

    for (const check of checks) {
      if (!check.value) {
        continue
      }
      const existing = await this.vehiclesRepository.findOne({
        where: { [check.field]: check.value }
      })
      if (existing && existing.id !== ignoredId) {
        throw new ConflictException(
          `Já existe um veículo com esta ${check.label}`
        )
      }
    }
  }

  private async invalidateCache(vehicleId: string): Promise<void> {
    await this.redisService.del(
      VEHICLES_LIST_CACHE_KEY,
      vehicleCacheKey(vehicleId)
    )
  }

  private async publishAndAudit(
    operation: 'created' | 'updated' | 'removed',
    vehicle: Vehicle,
    performedBy: string,
    data?: unknown
  ): Promise<void> {
    await Promise.all([
      this.eventPublisher.publish(`vehicle.${operation}`, {
        eventId: randomUUID(),
        occurredAt: new Date().toISOString(),
        actorId: performedBy,
        data: vehicle
      }),
      this.auditService.record({
        action:
          operation === 'created'
            ? 'create'
            : operation === 'updated'
              ? 'update'
              : 'remove',
        entity: 'vehicle',
        entityId: vehicle.id,
        performedBy,
        data
      })
    ])
  }
}
