const { resolve } = require('node:path');
const { config } = require('dotenv');

config({ path: resolve(__dirname, '../../../.env'), quiet: true });
const url = new URL(process.env.DATABASE_URL);
url.pathname = '/gieo_test';
process.env.DATABASE_URL = url.toString();
process.env.NODE_ENV = 'test';
process.env.WEB_ORIGIN = 'http://localhost:3000';
