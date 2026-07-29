import { Transform } from 'class-transformer'
import {
  IsInt,
  IsString,
  IsUUID,
  Matches,
  Max,
  Min
} from 'class-validator'

const normalizeUppercase = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim().toUpperCase() : value

const normalizeDigits = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.replace(/\D/g, '') : value

export class CreateVehicleDto {
  @Transform(normalizeUppercase)
  @IsString({ message: 'A placa deve ser uma string' })
  @Matches(/^[A-Z]{3}[0-9][A-Z0-9][0-9]{2}$/, {
    message: 'A placa deve estar no formato brasileiro, sem hífen'
  })
  licensePlate!: string

  @Transform(normalizeUppercase)
  @IsString({ message: 'O chassi deve ser uma string' })
  @Matches(/^[A-HJ-NPR-Z0-9]{17}$/, {
    message: 'O chassi deve conter 17 caracteres válidos'
  })
  chassis!: string

  @Transform(normalizeDigits)
  @IsString({ message: 'O Renavam deve ser uma string' })
  @Matches(/^\d{9,11}$/, {
    message: 'O Renavam deve conter entre 9 e 11 dígitos'
  })
  renavam!: string

  @IsInt({ message: 'O ano deve ser um número inteiro' })
  @Min(1900, { message: 'O ano deve ser maior ou igual a 1900' })
  @Max(new Date().getFullYear() + 1, {
    message: 'O ano não pode ser superior ao próximo ano'
  })
  year!: number

  @IsUUID(undefined, { message: 'O modelId deve ser um UUID válido' })
  modelId!: string
}
