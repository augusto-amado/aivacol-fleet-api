import { PartialType } from '@nestjs/mapped-types'

import { CreateModelDto } from '@/models/dto/create-model.dto'

export class UpdateModelDto extends PartialType(CreateModelDto) {}
