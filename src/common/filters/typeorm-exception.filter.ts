import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpStatus,
  Logger
} from '@nestjs/common'
import type { Response } from 'express'
import { QueryFailedError } from 'typeorm'

type SqlServerError = {
  number?: number
  message?: string
}

@Catch(QueryFailedError)
export class TypeOrmExceptionFilter
  implements ExceptionFilter<QueryFailedError>
{
  private readonly logger = new Logger(TypeOrmExceptionFilter.name)

  catch(exception: QueryFailedError, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>()
    const databaseError = exception.driverError as SqlServerError

    if (databaseError.number === 2601 || databaseError.number === 2627) {
      response.status(HttpStatus.CONFLICT).json({
        statusCode: HttpStatus.CONFLICT,
        message: 'Já existe um registro com os dados informados',
        error: 'Conflict'
      })
      return
    }

    if (databaseError.number === 547) {
      response.status(HttpStatus.CONFLICT).json({
        statusCode: HttpStatus.CONFLICT,
        message: 'A operação viola um relacionamento entre registros',
        error: 'Conflict'
      })
      return
    }

    this.logger.error('Falha inesperada ao acessar o SQL Server', exception.stack)
    response.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      message: 'Erro interno ao processar a operação',
      error: 'Internal Server Error'
    })
  }
}
