import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany
} from 'typeorm'

import { Brand } from '@/brands/entities/brand.entity'
import { BaseEntity } from '@/common/entities/base.entity'
import { Vehicle } from '@/vehicles/entities/vehicle.entity'

@Entity({ name: 'models' })
@Index('UQ_models_brand_name', ['brandId', 'name'], { unique: true })
export class VehicleModel extends BaseEntity {
  @Column({ type: 'nvarchar', length: 100 })
  name!: string

  @Column({ name: 'brand_id', type: 'uniqueidentifier' })
  brandId!: string

  @ManyToOne(() => Brand, (brand) => brand.models, {
    nullable: false,
    onDelete: 'NO ACTION'
  })
  @JoinColumn({ name: 'brand_id', foreignKeyConstraintName: 'FK_models_brands' })
  brand!: Brand

  @OneToMany(() => Vehicle, (vehicle) => vehicle.model)
  vehicles!: Vehicle[]
}
