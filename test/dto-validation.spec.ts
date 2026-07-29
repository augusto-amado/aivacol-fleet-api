import { plainToInstance } from 'class-transformer'
import { validate } from 'class-validator'

import { LoginDto } from '@/auth/dto/login.dto'
import { CreateBrandDto } from '@/brands/dto/create-brand.dto'
import { UpdateBrandDto } from '@/brands/dto/update-brand.dto'
import { IdParamDto } from '@/common/dto/id-param.dto'
import { CreateModelDto } from '@/models/dto/create-model.dto'
import { UpdateModelDto } from '@/models/dto/update-model.dto'
import { CreateVehicleDto } from '@/vehicles/dto/create-vehicle.dto'
import { UpdateVehicleDto } from '@/vehicles/dto/update-vehicle.dto'

describe('Validação dos DTOs', () => {
  it('normaliza placa, chassi e Renavam válidos', async () => {
    const dto = plainToInstance(CreateVehicleDto, {
      licensePlate: 'bra2e19',
      chassis: '9bwzzz377vt004251',
      renavam: '001.234.567-89',
      year: 2023,
      modelId: '30000000-0000-1000-8000-000000000001'
    })

    await expect(validate(dto)).resolves.toHaveLength(0)
    expect(dto.licensePlate).toBe('BRA2E19')
    expect(dto.chassis).toBe('9BWZZZ377VT004251')
    expect(dto.renavam).toBe('00123456789')
  })

  it('rejeita placa, chassi, ano e modelId inválidos', async () => {
    const dto = plainToInstance(CreateVehicleDto, {
      licensePlate: 'INVALIDA',
      chassis: 'CURTO',
      renavam: '123',
      year: 1800,
      modelId: 'nao-e-uuid'
    })

    const errors = await validate(dto)
    expect(errors.map((error) => error.property)).toEqual(
      expect.arrayContaining([
        'licensePlate',
        'chassis',
        'renavam',
        'year',
        'modelId'
      ])
    )
  })

  it('rejeita login com e-mail inválido e senha curta', async () => {
    const dto = plainToInstance(LoginDto, {
      email: 'invalido',
      password: '123'
    })

    const errors = await validate(dto)
    expect(errors.map((error) => error.property)).toEqual([
      'email',
      'password'
    ])
  })

  it('normaliza o e-mail antes de validar o login', async () => {
    const dto = plainToInstance(LoginDto, {
      email: '  AIVACOL@AIVACOL.COM  ',
      password: 'aivacol123'
    })

    await expect(validate(dto)).resolves.toHaveLength(0)
    expect(dto.email).toBe('aivacol@aivacol.com')
  })

  it('normaliza e valida o nome da marca', async () => {
    const dto = plainToInstance(CreateBrandDto, {
      name: '  Toyota  '
    })

    await expect(validate(dto)).resolves.toHaveLength(0)
    expect(dto.name).toBe('Toyota')
  })

  it('remove espaços do nome do modelo', async () => {
    const dto = plainToInstance(CreateModelDto, {
      name: '  Onix  ',
      brandId: '20000000-0000-1000-8000-000000000001'
    })

    await expect(validate(dto)).resolves.toHaveLength(0)
    expect(dto.name).toBe('Onix')
  })

  it('aceita UUID v1 sequencial gerado pelo SQL Server nos parâmetros', async () => {
    const dto = plainToInstance(IdParamDto, {
      id: '9a8c433e-f36b-1410-87c7-00c2ce03bb71'
    })

    await expect(validate(dto)).resolves.toHaveLength(0)
  })

  it('permite atualizações parciais sem exigir os demais campos', async () => {
    const brandDto = plainToInstance(UpdateBrandDto, { name: 'Honda' })
    const modelDto = plainToInstance(UpdateModelDto, { name: 'City' })
    const vehicleDto = plainToInstance(UpdateVehicleDto, { year: 2025 })

    await expect(validate(brandDto)).resolves.toHaveLength(0)
    await expect(validate(modelDto)).resolves.toHaveLength(0)
    await expect(validate(vehicleDto)).resolves.toHaveLength(0)
  })
})
