import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Prisma } from '@gieo/database';
import type { Request, Response } from 'express';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const request = host.switchToHttp().getRequest<Request>();
    const response = host.switchToHttp().getResponse<Response>();
    const requestId = response.getHeader('x-request-id') ?? '';
    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let body: unknown = {
      code: 'INTERNAL_ERROR',
      message: 'Đã có lỗi hệ thống. Vui lòng thử lại sau.',
    };
    if (exception instanceof HttpException) {
      status = exception.getStatus();
      body = exception.getResponse();
    } else if (
      exception instanceof Prisma.PrismaClientKnownRequestError &&
      exception.code === 'P2002'
    ) {
      status = HttpStatus.CONFLICT;
      body = { code: 'DUPLICATE_RESOURCE', message: 'Dữ liệu đã tồn tại hoặc đã được xử lý.' };
    } else {
      this.logger.error(
        `Unexpected error at ${request.method} ${request.url}`,
        exception instanceof Error ? exception.stack : String(exception),
      );
    }
    const detail = typeof body === 'string' ? { message: body } : (body as Record<string, unknown>);
    response.status(status).json({ ...detail, requestId, timestamp: new Date().toISOString() });
  }
}
