import 'reflect-metadata';
import { randomUUID } from 'node:crypto';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import type { NextFunction, Request, Response } from 'express';
import { AppModule } from './app.module.js';
import { HttpExceptionFilter } from './common/http-exception.filter.js';
import { environment, isAllowedOrigin } from './config/environment.js';

async function bootstrap() {
  // Keep startup output concise while retaining errors and warnings.
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    logger: ['error', 'warn'],
  });
  // Article HTML from the editor (with tables) can exceed the 100 KB default.
  app.useBodyParser('json', { limit: '1mb' });
  app.use((request: Request, response: Response, next: NextFunction) => {
    response.setHeader('x-request-id', randomUUID());
    if (request.headers.origin && !isAllowedOrigin(request.headers.origin)) {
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
    origin: [...environment.webOrigins],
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
  const host = environment.isProduction ? '0.0.0.0' : '127.0.0.1';
  await app.listen(environment.port, host);
  console.log(`GIEO API listening at http://${host}:${environment.port}/api/v1`);
}

void bootstrap();
