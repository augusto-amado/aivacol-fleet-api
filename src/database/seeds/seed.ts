import 'dotenv/config'
import 'reflect-metadata'

import { randomUUID } from 'crypto'
import { readFile } from 'fs/promises'
import { join } from 'path'

import bcrypt from 'bcrypt'

import { Brand } from '@/brands/entities/brand.entity'
import dataSource from '@/database/data-source'
import { VehicleModel } from '@/models/entities/vehicle-model.entity'
import { User } from '@/users/entities/user.entity'
import { Vehicle } from '@/vehicles/entities/vehicle.entity'

type VehicleSeed = {
  licensePlate: string
  chassis: string
  renavam: string
  year: number
  brand: string
  model: string
}

async function runSeed(): Promise<void> {
  await dataSource.initialize()

  try {
    await dataSource.transaction(async (manager) => {
      const users = manager.getRepository(User)
      const brands = manager.getRepository(Brand)
      const models = manager.getRepository(VehicleModel)
      const vehicles = manager.getRepository(Vehicle)

      let user = await users.findOne({ where: { email: 'aivacol@aivacol.com' } })
      if (!user) {
        const seedUserId = randomUUID()
        user = users.create({
          id: seedUserId,
          nickname: 'aivacol',
          name: 'Usuário Aivacol',
          email: 'aivacol@aivacol.com',
          password: await bcrypt.hash('aivacol123', 12),
          createdBy: seedUserId
        })
        await users.save(user)
      }

      const seedPath = join(process.cwd(), 'seed_vehicles.json')
      const seedData = JSON.parse(
        await readFile(seedPath, 'utf8')
      ) as VehicleSeed[]

      for (const item of seedData) {
        let brand = await brands.findOne({ where: { name: item.brand } })
        if (!brand) {
          brand = await brands.save(
            brands.create({ name: item.brand, createdBy: user.id })
          )
        }

        let model = await models.findOne({
          where: { name: item.model, brandId: brand.id }
        })
        if (!model) {
          model = await models.save(
            models.create({
              name: item.model,
              brandId: brand.id,
              createdBy: user.id
            })
          )
        }

        const existingVehicle = await vehicles.findOne({
          where: { licensePlate: item.licensePlate }
        })
        if (!existingVehicle) {
          await vehicles.save(
            vehicles.create({
              licensePlate: item.licensePlate,
              chassis: item.chassis,
              renavam: item.renavam,
              year: item.year,
              modelId: model.id,
              createdBy: user.id
            })
          )
        }
      }
    })

    console.log('Seed executado com sucesso')
  } finally {
    await dataSource.destroy()
  }
}

runSeed().catch((error: unknown) => {
  console.error('Falha ao executar seed:', error)
  process.exitCode = 1
})
