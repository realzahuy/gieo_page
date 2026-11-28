import { execFileSync, spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { createServer } from 'node:net';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { config } from 'dotenv';
import { checkDatabase } from './check-database.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
config({ path: resolve(root, '.env'), quiet: true });
const apiRequire = createRequire(resolve(root, 'apps/api/package.json'));
const webRequire = createRequire(resolve(root, 'apps/web/package.json'));
const workers = [];
let stopping = false;

function running(worker) {
  return worker.child.pid && worker.child.exitCode === null && worker.child.signalCode === null;
}

function start(name, args, cwd) {
  // Separate process groups keep Ctrl+C in the launcher; no child batch files are involved.
  const child = spawn(process.execPath, args, {
    cwd,
    env: process.env,
    stdio: ['ignore', 'pipe', 'pipe'],
    detached: true,
    windowsHide: true,
    shell: false,
  });
  child.stdout.pipe(process.stdout, { end: false });
  child.stderr.pipe(process.stderr, { end: false });
  const worker = { name, child, closed: new Promise((done) => child.once('close', done)) };
  workers.push(worker);
  child.on('error', (error) => {
    console.error('[dev] ' + name + ': ' + error.message);
    void shutdown(1);
  });
  child.on('exit', (code) => {
    if (!stopping) {
      console.error('[dev] ' + name + ' exited with code ' + code + '.');
      void shutdown(code ?? 1);
    }
  });
  return worker;
}

async function waitForExit(worker, milliseconds) {
  let timer;
  await Promise.race([
    worker.closed,
    new Promise((done) => {
      timer = setTimeout(done, milliseconds);
    }),
  ]);
  clearTimeout(timer);
}

async function stopTree(worker) {
  if (!running(worker)) return;
  try {
    if (process.platform === 'win32') {
      execFileSync('taskkill.exe', ['/PID', String(worker.child.pid), '/T', '/F'], {
        stdio: 'ignore',
        windowsHide: true,
      });
    } else {
      process.kill(-worker.child.pid, 'SIGTERM');
    }
  } catch (error) {
    if (running(worker) && error.code !== 'ESRCH') {
      console.error('[dev] Could not stop ' + worker.name + ': ' + error.message);
      process.exitCode = 1;
    }
  }
  await waitForExit(worker, 3000);
  if (process.platform !== 'win32' && running(worker)) {
    try {
      process.kill(-worker.child.pid, 'SIGKILL');
    } catch (error) {
      if (error.code !== 'ESRCH') throw error;
    }
    await waitForExit(worker, 1000);
  }
}

async function shutdown(code = 0) {
  if (stopping) return;
  stopping = true;
  process.exitCode = code;
  console.log('\n[dev] Stopping services...');
  await Promise.all(workers.map(stopTree));
  console.log('[dev] Services stopped.');
}

function checkPort(port, host) {
  return new Promise((done, reject) => {
    const server = createServer();
    server.once('error', (error) =>
      reject(
        new Error(
          error.code === 'EADDRINUSE'
            ? 'Port ' +
                port +
                ' is already in use. Stop the existing service before running pnpm dev.'
            : error.message,
        ),
      ),
    );
    server.listen({ port, host, exclusive: true }, () => server.close(done));
  });
}

process.on('SIGINT', () => {
  void shutdown();
});
process.on('SIGTERM', () => {
  void shutdown();
});

async function main() {
  await Promise.all([
    checkPort(3000),
    checkPort(Number(process.env.API_PORT ?? 4000), '127.0.0.1'),
  ]);
  if (stopping) return;
  await checkDatabase();
  if (stopping) return;
  start(
    'api',
    [
      apiRequire.resolve('@nestjs/cli/bin/nest.js'),
      'start',
      '--watch',
      '--no-shell',
      '--exec',
      process.execPath,
    ],
    resolve(root, 'apps/api'),
  );
  start(
    'web',
    [webRequire.resolve('next/dist/bin/next'), 'dev', '--port', '3000'],
    resolve(root, 'apps/web'),
  );
}

main().catch((error) => {
  if (!stopping) {
    console.error('[dev] ' + error.message);
    void shutdown(1);
  }
});
