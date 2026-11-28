import { randomUUID } from 'node:crypto';
import { unlink } from 'node:fs/promises';
import { resolve } from 'node:path';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { INestApplication } from '@nestjs/common';
import cookieParser from 'cookie-parser';
import argon2 from 'argon2';
import { PrismaClient } from '@gieo/database';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { environment } from '../src/config/environment';

const origin = 'http://localhost:3000';

describe('Password authentication and authorization HTTP flow', () => {
  let app: INestApplication;
  let agent: ReturnType<typeof request.agent>;
  const prisma = new PrismaClient();
  const memberEmail = 'auth-member-' + randomUUID() + '@test.local';
  const memberPassword = 'Auth-Member-Test-123';
  let mediaId: string | undefined;

  beforeAll(async () => {
    app = await NestFactory.create(AppModule, { logger: false });
    app.use(cookieParser());
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
    );
    await app.init();
    agent = request.agent(app.getHttpServer());
    await prisma.session.deleteMany({ where: { user: { email: process.env.SEED_ADMIN_EMAIL! } } });
    const role = await prisma.role.findUniqueOrThrow({ where: { code: 'MEMBER' } });
    await prisma.user.create({
      data: {
        email: memberEmail,
        fullName: 'Authentication test member',
        passwordHash: await argon2.hash(memberPassword, { type: argon2.argon2id }),
        emailVerifiedAt: new Date(),
        roles: { create: { roleId: role.id, scopeType: 'SELF', scopeId: '' } },
      },
    });
  });

  afterAll(async () => {
    if (mediaId) {
      await prisma.media.delete({ where: { id: mediaId } });
      await unlink(resolve(environment.mediaRoot, mediaId + '.png'));
    }
    await prisma.user.deleteMany({ where: { email: memberEmail } });
    await prisma.$disconnect();
    await app.close();
  });

  it('rejects unauthenticated admin requests and incorrect passwords', async () => {
    await request(app.getHttpServer()).get('/api/v1/admin/dashboard').expect(401);
    await agent
      .post('/api/v1/auth/login')
      .send({ email: process.env.SEED_ADMIN_EMAIL, password: 'Incorrect-Password-123' })
      .expect(401);
  });

  it('opens the CMS with email and password while retaining file permissions and CSRF', async () => {
    const login = await agent
      .post('/api/v1/auth/login')
      .send({ email: process.env.SEED_ADMIN_EMAIL, password: process.env.SEED_ADMIN_PASSWORD })
      .expect(201);
    const csrf = login.body.csrfToken as string;
    expect(login.body.user.email).toBe(process.env.SEED_ADMIN_EMAIL);
    await agent.get('/api/v1/admin/dashboard').expect(200);
    await agent.get('/api/v1/admin/access').expect(200);

    const upload = await agent
      .post('/api/v1/media/upload')
      .set('Origin', origin)
      .set('X-CSRF-Token', csrf)
      .attach(
        'file',
        Buffer.from(
          'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jz1kAAAAASUVORK5CYII=',
          'base64',
        ),
        'auth-test.png',
      )
      .expect(201);
    expect(upload.body.id).toEqual(expect.any(String));
    mediaId = upload.body.id as string;
    await agent.get('/api/v1/media/files/' + mediaId).expect(200);
    await request(app.getHttpServer())
      .get('/api/v1/media/files/' + mediaId)
      .expect(401);

    await agent.post('/api/v1/auth/logout').set('Origin', origin).expect(403);
    await agent
      .post('/api/v1/auth/logout')
      .set('Origin', origin)
      .set('X-CSRF-Token', 'invalid-token')
      .expect(403);
    await agent
      .post('/api/v1/auth/logout')
      .set('Origin', 'https://untrusted.example')
      .set('X-CSRF-Token', csrf)
      .expect(403);
    await agent
      .post('/api/v1/auth/logout')
      .set('Origin', origin)
      .set('X-CSRF-Token', csrf)
      .expect(201);
    await agent.get('/api/v1/auth/me').expect(401);
  });

  it('keeps ordinary members out of admin modules and media management', async () => {
    const member = request.agent(app.getHttpServer());
    const login = await member
      .post('/api/v1/auth/login')
      .send({ email: memberEmail, password: memberPassword })
      .expect(201);
    await member.get('/api/v1/admin/dashboard').expect(403);
    await member.get('/api/v1/admin/access').expect(403);
    await member
      .post('/api/v1/media/upload')
      .set('Origin', origin)
      .set('X-CSRF-Token', login.body.csrfToken)
      .expect(403);
    if (mediaId) await member.get('/api/v1/media/files/' + mediaId).expect(403);
  });
});
