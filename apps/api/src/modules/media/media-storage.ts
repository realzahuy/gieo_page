import { S3Client } from '@aws-sdk/client-s3';
import { Injectable, type OnModuleDestroy, ServiceUnavailableException } from '@nestjs/common';
import { type ObjectStorage, S3ObjectStorage } from './object-storage.js';

function required(name: string) {
  const value = process.env[name]?.trim();
  if (!value) throw new Error('Missing environment variable: ' + name);
  return value;
}

@Injectable()
export class MediaStorage implements OnModuleDestroy {
  readonly defaultId = required('MEDIA_STORAGE_DEFAULT');
  private readonly stores = new Map<string, ObjectStorage>();

  constructor() {
    const names = (process.env.MEDIA_S3_STORES ?? '').split(',').map((name) => name.trim());
    for (const id of names.filter(Boolean)) {
      if (!/^[a-z][a-z0-9_]*$/u.test(id) || id === 'local' || this.stores.has(id)) {
        throw new Error('Invalid or duplicate media storage ID: ' + id);
      }
      const prefix = 'MEDIA_' + id.toUpperCase();
      const endpoint = process.env[prefix + '_ENDPOINT']?.trim();
      const client = new S3Client({
        region: required(prefix + '_REGION'),
        ...(endpoint ? { endpoint, forcePathStyle: true } : {}),
        credentials: {
          accessKeyId: required(prefix + '_ACCESS_KEY_ID'),
          secretAccessKey: required(prefix + '_SECRET_ACCESS_KEY'),
        },
        requestChecksumCalculation: 'WHEN_REQUIRED',
        responseChecksumValidation: 'WHEN_REQUIRED',
      });
      this.stores.set(id, new S3ObjectStorage(client, required(prefix + '_BUCKET')));
    }
    if (!this.stores.has(this.defaultId)) {
      throw new Error('MEDIA_STORAGE_DEFAULT is not a configured storage ID: ' + this.defaultId);
    }
  }

  onModuleDestroy() {
    for (const store of this.stores.values()) store.close?.();
  }

  get(id: string) {
    const store = this.stores.get(id);
    if (!store) throw new ServiceUnavailableException('Kho tệp chưa được cấu hình.');
    return store;
  }
}
