import 'reflect-metadata';
import { randomUUID } from 'node:crypto';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import type { NextFunction, Request, Response } from 'express';
import { AppModule } from './app.module';
import { HttpExceptionFilter } from './common/http-exception.filter';
import { environment } from './config/environment';

async function bootstrap() {
  // Keep startup output concise while retaining errors and warnings.
  const app = await NestFactory.create(AppModule, { logger: ['error', 'warn'] });
  app.use((request: Request, response: Response, next: NextFunction) => {
    response.setHeader('x-request-id', randomUUID());
    if (request.headers.origin && request.headers.origin !== environment.webOrigin) {
      response.status(403).json({ code: 'ORIGIN_DENIED', message: 'Nguồn request không hợp lệ.' });
      return;
    }
    next();
  });
  app.use(
    helmet({ contentSecurityPolicy: false, crossOriginResourcePolicy: { policy: 'same-site' } }),
  );
  app.use(cookieParser());
  app.enableCors({
    origin: environment.webOrigin,
    credentials: true,
    allowedHeaders: ['Content-Type', 'X-CSRF-Token', 'X-Request-Id'],
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
  });
  app.setGlobalPrefix('api/v1');
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      forbidUnknownValues: true,
    }),
  );
  app.useGlobalFilters(new HttpExceptionFilter());
  app.enableShutdownHooks();
  if (!environment.isProduction) {
    const document = SwaggerModule.createDocument(
      app,
      new DocumentBuilder().setTitle('GIEO API').setVersion('1.0').build(),
    );
    SwaggerModule.setup('api/v1/docs', app, document);
  }
  await app.listen(environment.port, '127.0.0.1');
  console.log(`GIEO API listening at http://127.0.0.1:${environment.port}/api/v1`);
}

void bootstrap();
