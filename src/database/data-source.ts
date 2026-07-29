import 'dotenv/config'
import 'reflect-metadata'

import { DataSource } from 'typeorm'

import { Brand } from '@/brands/entities/brand.entity'
import { InitialSchema1738000000000 } from '@/database/migrations/1738000000000-InitialSchema'
import { VehicleModel } from '@/models/entities/vehicle-model.entity'
import { User } from '@/users/entities/user.entity'
import { Vehicle } from '@/vehicles/entities/vehicle.entity'

const dataSource = new DataSource({
  type: 'mssql',
  host: process.env.DB_HOST ?? 'localhost',
  port: Number(process.env.DB_PORT ?? 1433),
  username: process.env.DB_USERNAME ?? 'sa',
  password: process.env.DB_PASSWORD,
  database: process.env.DB_DATABASE ?? 'aivacol_fleet',
  entities: [User, Brand, VehicleModel, Vehicle],
  migrations: [InitialSchema1738000000000],
  synchronize: false,
  logging: process.env.NODE_ENV === 'development',
  options: {
    encrypt: process.env.DB_ENCRYPT === 'true',
    trustServerCertificate:
      process.env.DB_TRUST_SERVER_CERTIFICATE !== 'false'
  }
})

export default dataSource
