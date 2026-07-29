import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm'

import { BaseEntity } from '@/common/entities/base.entity'
import { VehicleModel } from '@/models/entities/vehicle-model.entity'

@Entity({ name: 'vehicles' })
export class Vehicle extends BaseEntity {
  @Index('UQ_vehicles_license_plate', { unique: true })
  @Column({ name: 'license_plate', type: 'varchar', length: 7 })
  licensePlate!: string

  @Index('UQ_vehicles_chassis', { unique: true })
  @Column({ type: 'varchar', length: 17 })
  chassis!: string

  @Index('UQ_vehicles_renavam', { unique: true })
  @Column({ type: 'varchar', length: 11 })
  renavam!: string

  @Column({ type: 'smallint' })
  year!: number

  @Column({ name: 'model_id', type: 'uniqueidentifier' })
  modelId!: string

  @ManyToOne(() => VehicleModel, (model) => model.vehicles, {
    nullable: false,
    onDelete: 'NO ACTION'
  })
  @JoinColumn({ name: 'model_id', foreignKeyConstraintName: 'FK_vehicles_models' })
  model!: VehicleModel
}
