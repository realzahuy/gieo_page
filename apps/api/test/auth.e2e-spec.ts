import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import type { Server } from 'node:http';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { INestApplication } from '@nestjs/common';
import cookieParser from 'cookie-parser';
import argon2 from 'argon2';
import { createPrismaAdapter, PrismaClient } from '@gieo/database';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';

const requireFixture = createRequire(resolve(process.cwd(), 'package.json'));
const { createS3Fixture } = requireFixture('../../scripts/test-s3.cjs') as {
  createS3Fixture: () => Server;
};

const origin = 'http://localhost:3000';
const png = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jz1kAAAAASUVORK5CYII=',
  'base64',
);

describe('Password authentication and authorization HTTP flow', () => {
  let app: INestApplication;
  let agent: ReturnType<typeof request.agent>;
  const prisma = new PrismaClient({ adapter: createPrismaAdapter() });
  const accountEmail = 'auth-member-' + randomUUID() + '@test.local';
  const accountPassword = 'Auth-Member-Test-123';
  let mediaId: string | undefined;
  const s3 = createS3Fixture();

  beforeAll(async () => {
    await once(s3.listen(0, '127.0.0.1'), 'listening');
    const address = s3.address();
    if (!address || typeof address === 'string') throw new Error('Missing fixture endpoint.');
    process.env.MEDIA_R2_ENDPOINT = 'http://127.0.0.1:' + address.port;
    app = await NestFactory.create(AppModule, { logger: false });
    app.use(cookieParser());
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
    );
    await app.init();
    agent = request.agent(app.getHttpServer());
    await prisma.session.deleteMany({ where: { user: { email: process.env.SEED_ADMIN_EMAIL! } } });
    await prisma.user.create({
      data: {
        email: accountEmail,
        fullName: 'Authentication test member',
        passwordHash: await argon2.hash(accountPassword, { type: argon2.argon2id }),
        emailVerifiedAt: new Date(),
      },
    });
  });

  afterAll(async () => {
    if (mediaId) {
      await prisma.media.delete({ where: { id: mediaId } });
    }
    await prisma.user.deleteMany({ where: { email: accountEmail } });
    await prisma.$disconnect();
    await app.close();
    s3.closeAllConnections();
    await new Promise<void>((done) => s3.close(() => done()));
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
    const sessions = await agent.get('/api/v1/auth/sessions').expect(200);
    expect(sessions.body).toEqual([
      {
        id: expect.any(String),
        createdAt: expect.any(String),
        expiresAt: expect.any(String),
        current: true,
      },
    ]);
    await agent.get('/api/v1/admin/dashboard').expect(200);
    await agent.get('/api/v1/admin/access/users').expect(200);
    await agent.get('/api/v1/admin/members').expect(404);

    const upload = await agent
      .post('/api/v1/media/images')
      .set('Origin', origin)
      .set('X-CSRF-Token', csrf)
      .field('purpose', 'content')
      .attach('file', png, 'auth-test.png')
      .expect(201);
    expect(upload.body.id).toEqual(expect.any(String));
    expect(upload.body.storageId).toBe('r2');
    expect(upload.body.objectKey).toBe('content-images/' + upload.body.id + '.png');
    mediaId = upload.body.id as string;
    const fileUrl = '/api/v1/media/files/' + mediaId;
    const file = await agent.get(fileUrl).expect(200).expect('Cache-Control', 'private, no-store');
    const part = await agent.get(fileUrl).set('Range', 'bytes=0-7').expect(206);
    expect(part.headers['content-range']).toBe('bytes 0-7/' + file.body.length);
    expect(part.body).toEqual(file.body.subarray(0, 8));
    await agent.head(fileUrl).expect(200).expect('Content-Length', String(file.body.length));
    await agent.get(fileUrl).set('Range', 'bytes=9999-').expect(416);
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

  it('keeps ordinary accounts out of admin modules and media management', async () => {
    const member = request.agent(app.getHttpServer());
    const login = await member
      .post('/api/v1/auth/login')
      .send({ email: accountEmail, password: accountPassword })
      .expect(201);
    await member.get('/api/v1/admin/dashboard').expect(403);
    await member.get('/api/v1/admin/access/users').expect(403);
    await member.get('/api/v1/portal/card').expect(404);
    await member.get('/api/v1/public/verify/old-member-card').expect(404);
    await member
      .post('/api/v1/media/images')
      .set('Origin', origin)
      .set('X-CSRF-Token', login.body.csrfToken)
      .field('purpose', 'content')
      .expect(403);
    if (mediaId) await member.get('/api/v1/media/files/' + mediaId).expect(403);
  });

  it('uploads CMS images without metadata and serves them from published content', async () => {
    const editor = request.agent(app.getHttpServer());
    const user = await prisma.user.findUniqueOrThrow({ where: { email: accountEmail } });
    const role = await prisma.role.findUniqueOrThrow({ where: { code: 'PROJECT_ADMIN' } });
    await prisma.userRole.create({ data: { userId: user.id, roleId: role.id } });
    const login = await editor
      .post('/api/v1/auth/login')
      .send({ email: accountEmail, password: accountPassword })
      .expect(201);
    const upload = () =>
      editor
        .post('/api/v1/media/images')
        .set('Origin', origin)
        .set('X-CSRF-Token', login.body.csrfToken)
        .field('purpose', 'content');
    await upload().attach('file', Buffer.from('%PDF-1.7'), 'document.pdf').expect(400);
    const result = await upload().attach('file', png, 'inline-image.png').expect(201);
    const { id, url } = result.body as { id: string; url: string };
    expect(result.body).toEqual({
      id,
      url,
      storageId: 'r2',
      objectKey: 'content-images/' + id + '.png',
      mimeType: 'image/png',
      size: png.length,
    });
    expect(url).toBe('/api/v1/media/files/' + id);
    const anonymous = request(app.getHttpServer());
    const home = await prisma.page.findUniqueOrThrow({ where: { slug: 'home' } });
    const props = home.props as { pillars: { items: Array<{ image?: string }> } };
    const [first, ...rest] = props.pillars.items;
    if (!first) throw new Error('The seeded homepage has no pillars.');
    try {
      await editor.get(url).expect(200);
      await anonymous.get(url).expect(401);
      await prisma.page.update({
        where: { id: home.id },
        data: {
          props: {
            ...props,
            pillars: { ...props.pillars, items: [{ ...first, image: url }, ...rest] },
          },
        },
      });
      const published = await anonymous
        .get(url)
        .expect(200)
        .expect('Cache-Control', 'private, no-store');
      expect(published.body).toEqual(png);
      await prisma.page.update({ where: { id: home.id }, data: { props: home.props! } });
      await anonymous.get(url).expect(401);
    } finally {
      await prisma.page.update({ where: { id: home.id }, data: { props: home.props! } });
      await prisma.media.delete({ where: { id } });
    }
  });

  it('serves an existing avatar only while its standalone profile is public', async () => {
    const id = randomUUID();
    const objectKey = 'avatars/' + id + '.png';
    const address = s3.address();
    if (!address || typeof address === 'string') throw new Error('Missing fixture endpoint.');
    const object = await fetch(
      'http://127.0.0.1:' + address.port + '/gieo-media-test/' + objectKey,
      {
        method: 'PUT',
        headers: { 'Content-Type': 'image/png' },
        body: Uint8Array.from(png),
      },
    );
    expect(object.ok).toBe(true);
    const media = await prisma.media.create({
      data: {
        id,
        url: '/api/v1/media/files/' + id,
        objectKey,
        storageId: 'r2',
        mimeType: 'image/png',
        size: png.length,
      },
    });
    try {
      const profile = await prisma.member.create({
        data: {
          fullName: 'Standalone member',
          memberCode: 'TEST-' + id,
          avatarUrl: media.url,
        },
      });
      const anonymous = request(app.getHttpServer());
      try {
        await anonymous.get(media.url).expect(401);
        await prisma.member.update({ where: { id: profile.id }, data: { publicProfile: true } });
        await anonymous.get(media.url).expect(200).expect('Cache-Control', 'private, no-store');
      } finally {
        await prisma.member.delete({ where: { id: profile.id } });
      }
    } finally {
      await prisma.media.delete({ where: { id } });
    }
  });
});
