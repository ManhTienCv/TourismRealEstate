import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { Response } from 'express';

@Catch(Prisma.PrismaClientKnownRequestError)
export class PrismaExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(PrismaExceptionFilter.name);

  catch(exception: Prisma.PrismaClientKnownRequestError, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    let statusCode = HttpStatus.BAD_REQUEST;
    let error = 'Bad Request';
    let message = 'Database request could not be completed.';

    switch (exception.code) {
      case 'P2002': {
        statusCode = HttpStatus.CONFLICT;
        error = 'Conflict';
        const target = Array.isArray(exception.meta?.target)
          ? (exception.meta?.target as string[]).join(', ')
          : String(exception.meta?.target || 'unique field');
        message = `A record with the same ${target} already exists.`;
        break;
      }
      case 'P2025': {
        statusCode = HttpStatus.NOT_FOUND;
        error = 'Not Found';
        message = 'The requested record was not found.';
        break;
      }
      case 'P2003': {
        statusCode = HttpStatus.BAD_REQUEST;
        error = 'Bad Request';
        message = 'Referenced parent record does not exist.';
        break;
      }
      default: {
        this.logger.warn(`Unhandled Prisma known error ${exception.code}: ${exception.message}`);
        statusCode = HttpStatus.BAD_REQUEST;
        error = 'Bad Request';
        message = 'Invalid database operation or constraint violation.';
        break;
      }
    }

    response.status(statusCode).json({
      statusCode,
      error,
      message,
    });
  }
}
