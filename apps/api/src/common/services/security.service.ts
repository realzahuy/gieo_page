import {
  createCipheriv,
  createDecipheriv,
  createHmac,
  randomBytes,
  timingSafeEqual,
} from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { environment } from '../../config/environment.js';

@Injectable()
export class SecurityService {
  token() {
    return randomBytes(32).toString('base64url');
  }

  hashToken(token: string) {
    return createHmac('sha256', environment.sessionSecret).update(token).digest('hex');
  }

  equal(left: string, right: string) {
    const a = Buffer.from(left);
    const b = Buffer.from(right);
    return a.length === b.length && timingSafeEqual(a, b);
  }

  encrypt(value: string) {
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', this.key(), iv);
    const encrypted = Buffer.concat([cipher.update(value, 'utf8'), cipher.final()]);
    return [iv, cipher.getAuthTag(), encrypted].map((part) => part.toString('base64url')).join('.');
  }

  decrypt(payload: string) {
    const [iv, tag, encrypted] = payload.split('.').map((part) => Buffer.from(part, 'base64url'));
    if (!iv || !tag || !encrypted) throw new Error('Invalid encrypted payload.');
    const decipher = createDecipheriv('aes-256-gcm', this.key(), iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(encrypted), decipher.final()]).toString('utf8');
  }

  private key() {
    const key = Buffer.from(environment.masterKey, 'base64');
    if (key.length !== 32) throw new Error('MASTER_KEY must decode to exactly 32 bytes.');
    return key;
  }
}
