import { IsUUID } from 'class-validator'

export class IdParamDto {
  @IsUUID(undefined, { message: 'O id deve ser um UUID válido' })
  id!: string
}
