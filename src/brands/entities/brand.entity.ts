import { Column, Entity, Index, OneToMany } from 'typeorm'

import { BaseEntity } from '@/common/entities/base.entity'
import { VehicleModel } from '@/models/entities/vehicle-model.entity'

@Entity({ name: 'brands' })
export class Brand extends BaseEntity {
  @Index('UQ_brands_name', { unique: true })
  @Column({ type: 'nvarchar', length: 100 })
  name!: string

  @OneToMany(() => VehicleModel, (model) => model.brand)
  models!: VehicleModel[]
}
