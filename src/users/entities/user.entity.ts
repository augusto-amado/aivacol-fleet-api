import { Column, Entity, Index } from 'typeorm'

import { BaseEntity } from '@/common/entities/base.entity'

@Entity({ name: 'users' })
export class User extends BaseEntity {
  @Index('UQ_users_nickname', { unique: true })
  @Column({ type: 'nvarchar', length: 50 })
  nickname!: string

  @Column({ type: 'nvarchar', length: 150 })
  name!: string

  @Index('UQ_users_email', { unique: true })
  @Column({ type: 'nvarchar', length: 255 })
  email!: string

  @Column({ type: 'nvarchar', length: 255, select: false })
  password!: string
}
