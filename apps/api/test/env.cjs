const { resolve } = require('node:path');
const { config } = require('dotenv');

config({ path: resolve(__dirname, '../../../.env'), quiet: true });
const url = new URL(process.env.DATABASE_URL);
url.pathname = '/gieo_test';
process.env.DATABASE_URL = url.toString();
process.env.NODE_ENV = 'test';
process.env.EMAIL_DELIVERY_MODE = 'database';
process.env.MEDIA_STORAGE_DEFAULT = 'r2';
process.env.MEDIA_S3_STORES = 'r2';
process.env.MEDIA_R2_ENDPOINT = 'http://127.0.0.1:1';
process.env.MEDIA_R2_REGION = 'auto';
process.env.MEDIA_R2_BUCKET = 'gieo-media-test';
process.env.MEDIA_R2_ACCESS_KEY_ID = 'local-test';
process.env.MEDIA_R2_SECRET_ACCESS_KEY = 'local-test';
process.env.WEB_ORIGIN = 'http://localhost:3000';
