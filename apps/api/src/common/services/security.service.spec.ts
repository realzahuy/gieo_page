import { SecurityService } from './security.service.js';

describe('SecurityService', () => {
  const service = new SecurityService();

  it('encrypts and decrypts authenticated payloads', () => {
    const encrypted = service.encrypt('GIEO-token-nhạy-cảm');
    expect(service.decrypt(encrypted)).toBe('GIEO-token-nhạy-cảm');
    expect(encrypted).not.toContain('GIEO-token');
    expect(() => service.decrypt(encrypted.slice(0, -2) + 'xx')).toThrow();
  });

  it('uses deterministic HMAC hashes without exposing tokens', () => {
    expect(service.hashToken('secret')).toBe(service.hashToken('secret'));
    expect(service.hashToken('secret')).not.toBe(service.hashToken('other'));
    expect(service.hashToken('secret')).not.toContain('secret');
  });
});
