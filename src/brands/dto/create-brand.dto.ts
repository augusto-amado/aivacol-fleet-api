import { Transform } from 'class-transformer'
import { IsString, Length } from 'class-validator'

export class CreateBrandDto {
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value
  )
  @IsString({ message: 'O nome deve ser uma string' })
  @Length(2, 100, { message: 'O nome deve ter entre 2 e 100 caracteres' })
  name!: string
}
