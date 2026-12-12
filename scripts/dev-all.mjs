#!/usr/bin/env node
/**
 * TIE PropTech Platform — Unified 1-Command 4-Service Dev Launcher
 * Khoi chay dong bo 4 dich vu trong 1 cua so CMD/Terminal duy nhat:
 *   1. Python ML Engine      (http://127.0.0.1:8000)
 *   2. NestJS Backend API    (http://localhost:3001)
 *   3. Public WebGIS Showroom(http://localhost:3000)
 *   4. Standalone Admin App  (http://localhost:3002)
 *
 * Tuy chon dong lenh:
 *   --clean      Tu dong dung cac tien trinh cu dang chiem cong 8000/3001/3000/3002
 *   --open       Tu dong mo trinh duyet sau khi 4 dich vu san sang
 *   --ml-reload  Bat uvicorn --reload cho Python ML (chi khuyen dung khi sua code ML)
 */

import { spawn, execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import readline from 'node:readline';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const args = new Set(process.argv.slice(2));
const CLEAN_PORTS = args.has('--clean');
const AUTO_OPEN = args.has('--open');
const ML_RELOAD = args.has('--ml-reload');
const IS_WIN = process.platform === 'win32';

const ANSI = {
  reset: '\x1b[0m',
  bold: '\x1b[1m',
  dim: '\x1b[2m',
  green: '\x1b[32m',
  cyan: '\x1b[36m',
  yellow: '\x1b[33m',
  magenta: '\x1b[35m',
  red: '\x1b[31m',
};

const PORTS = [
  { key: 'ML', port: 8000, label: 'Python ML Engine' },
  { key: 'API', port: 3001, label: 'NestJS Backend API' },
  { key: 'WEB', port: 3000, label: 'Public Web (@tie/web)' },
  { key: 'ADMIN', port: 3002, label: 'Admin Console (@tie/admin)' },
];

/** @type {Array<{ name: string; child: import('node:child_process').ChildProcess }>} */
const runningChildren = [];
let isShuttingDown = false;

function logInfo(message) {
  console.log(`${ANSI.bold}${ANSI.green}[TIE]${ANSI.reset} ${message}`);
}

function logWarn(message) {
  console.warn(`${ANSI.bold}${ANSI.yellow}[TIE WARN]${ANSI.reset} ${message}`);
}

function logErr(message) {
  console.error(`${ANSI.bold}${ANSI.red}[TIE ERR]${ANSI.reset} ${message}`);
}

function prefixStream(stream, tag, color) {
  if (!stream) return;
  let buffer = '';
  stream.on('data', (chunk) => {
    buffer += chunk.toString('utf8');
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() ?? '';
    for (const line of lines) {
      if (line.length === 0) continue;
      process.stdout.write(`${color}[${tag}]${ANSI.reset} ${line}\n`);
    }
  });
  stream.on('end', () => {
    if (buffer.length > 0) {
      process.stdout.write(`${color}[${tag}]${ANSI.reset} ${buffer}\n`);
      buffer = '';
    }
  });
}

function isPortListeningOnHost(port, host) {
  return new Promise((resolve) => {
    const socket = net.createConnection({ port, host });
    const done = (busy) => {
      socket.removeAllListeners();
      socket.destroy();
      resolve(busy);
    };
    socket.setTimeout(350);
    socket.once('connect', () => done(true));
    socket.once('timeout', () => done(false));
    socket.once('error', () => done(false));
  });
}

async function isPortBusy(port) {
  const [v4, v6] = await Promise.all([
    isPortListeningOnHost(port, '127.0.0.1'),
    isPortListeningOnHost(port, '::1'),
  ]);
  return v4 || v6;
}

function findWindowsListeningPids(port) {
  if (!IS_WIN) return [];
  try {
    // Use `netstat -ano` (without `-p tcp`) so both IPv4 (127.0.0.1) and IPv6 ([::] / [::1]) are included
    const out = execFileSync('netstat', ['-ano'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    });
    const pids = new Set();
    const portSuffix = `:${port}`;
    for (const rawLine of out.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line.startsWith('TCP')) continue;
      const parts = line.split(/\s+/);
      if (parts.length < 5) continue;
      const localAddr = parts[1] || '';
      const state = parts[3] || '';
      const pid = Number(parts[4]);
      if (state.toUpperCase() === 'LISTENING' && localAddr.endsWith(portSuffix) && pid > 0) {
        pids.add(pid);
      }
    }
    return Array.from(pids);
  } catch {
    return [];
  }
}

function killProcessTree(pid) {
  if (!pid || pid === process.pid) return;
  try {
    if (IS_WIN) {
      execFileSync('taskkill', ['/PID', String(pid), '/T', '/F'], {
        stdio: 'ignore',
      });
    } else {
      process.kill(pid, 'SIGTERM');
    }
  } catch {
    // Process may have already exited
  }
}

async function ensurePortsFree() {
  const busyList = [];
  for (const item of PORTS) {
    if (await isPortBusy(item.port)) {
      busyList.push(item);
    }
  }

  if (busyList.length === 0) return true;

  if (!CLEAN_PORTS) {
    logErr('Phat hien cong mang dang bi chiem boi tien trinh khac:');
    for (const item of busyList) {
      const pids = findWindowsListeningPids(item.port);
      const pidHint = pids.length > 0 ? ` (PID: ${pids.join(', ')})` : '';
      console.error(`  - Cong ${item.port} (${item.label})${pidHint}`);
    }
    console.error('');
    console.error('Cach xu ly nhanh:');
    console.error('  - Chay lai voi co tu dong don cong cu:  start-tie --clean');
    console.error('  - Hoac bang npm:                       npm run dev:all:clean');
    return false;
  }

  logWarn('Dang chay che do --clean: tu dong dung cac tien trinh chiem cong cu...');
  for (const item of busyList) {
    const pids = findWindowsListeningPids(item.port);
    for (const pid of pids) {
      logWarn(`Dung PID ${pid} dang giu cong ${item.port} (${item.label})...`);
      killProcessTree(pid);
    }
  }

  await new Promise((r) => setTimeout(r, 900));

  for (const item of busyList) {
    if (await isPortBusy(item.port)) {
      logErr(`Khong the giai phong cong ${item.port} (${item.label}). Hay dong thu cong cua so dang chay cong nay.`);
      return false;
    }
  }

  logInfo('Da giai phong sach cac cong 8000 / 3001 / 3000 / 3002.');
  return true;
}

function resolvePythonExecutable() {
  const winVenv = path.join(ROOT_DIR, 'services', 'ml', '.venv', 'Scripts', 'python.exe');
  const posixVenv = path.join(ROOT_DIR, 'services', 'ml', '.venv', 'bin', 'python');
  if (IS_WIN && fs.existsSync(winVenv)) return winVenv;
  if (!IS_WIN && fs.existsSync(posixVenv)) return posixVenv;
  logWarn('Khong tim thay moi truong ao services/ml/.venv — dung python mac dinh cua he thong.');
  return IS_WIN ? 'python' : 'python3';
}

function runNpmSync(npmArgs, label) {
  logInfo(`Chuan bi ${label}...`);
  const res = IS_WIN
    ? spawnSync('cmd.exe', ['/d', '/s', '/c', 'npm', ...npmArgs], {
        cwd: ROOT_DIR,
        stdio: 'inherit',
      })
    : spawnSync('npm', npmArgs, {
        cwd: ROOT_DIR,
        stdio: 'inherit',
      });
  if (res.status !== 0) {
    throw new Error(`Lenh "npm ${npmArgs.join(' ')}" that bai voi ma ${res.status}`);
  }
}

function ensureBuildPrerequisites() {
  const sharedDist = path.join(ROOT_DIR, 'packages', 'shared', 'dist', 'index.js');
  if (!fs.existsSync(sharedDist)) {
    runNpmSync(['run', 'build', '--workspace=@tie/shared'], '@tie/shared');
  }

  const prismaClientEntry = path.join(ROOT_DIR, 'node_modules', '.prisma', 'client', 'index.js');
  if (!fs.existsSync(prismaClientEntry)) {
    runNpmSync(['run', 'db:generate'], 'Prisma Client');
  }
}

function spawnService({ name, tag, color, command, args: cmdArgs, env = {} }) {
  const child = spawn(command, cmdArgs, {
    cwd: ROOT_DIR,
    env: {
      ...process.env,
      FORCE_COLOR: '1',
      ...env,
    },
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true,
  });

  prefixStream(child.stdout, tag, color);
  prefixStream(child.stderr, tag, color);

  child.on('exit', (code, signal) => {
    if (!isShuttingDown) {
      logWarn(`Dich vu ${name} da dung dot ngot (code=${code ?? 'null'}, signal=${signal ?? 'null'}).`);
    }
  });

  runningChildren.push({ name, child });
  return child;
}

function spawnNpmScript(scriptName, meta) {
  if (IS_WIN) {
    return spawnService({
      ...meta,
      command: 'cmd.exe',
      args: ['/d', '/s', '/c', 'npm', 'run', scriptName],
    });
  }
  return spawnService({
    ...meta,
    command: 'npm',
    args: ['run', scriptName],
  });
}

async function waitForHttpReady(url, timeoutMs, label) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    if (isShuttingDown) return false;
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(1500) });
      if (res.ok) {
        return true;
      }
    } catch {
      // Service is still booting
    }
    await new Promise((r) => setTimeout(r, 450));
  }
  logWarn(`Qua thoi gian cho ${label} (${Math.round(timeoutMs / 1000)}s) — he thong van tiep tuc khoi chay.`);
  return false;
}

function openBrowserUrl(url) {
  try {
    if (IS_WIN) {
      spawn('cmd.exe', ['/d', '/s', '/c', 'start', '', url], {
        detached: true,
        stdio: 'ignore',
      }).unref();
    } else if (process.platform === 'darwin') {
      spawn('open', [url], { detached: true, stdio: 'ignore' }).unref();
    } else {
      spawn('xdg-open', [url], { detached: true, stdio: 'ignore' }).unref();
    }
  } catch {
    // Ignore browser launch errors
  }
}

function shutdownAll(exitCode = 0) {
  if (isShuttingDown) return;
  isShuttingDown = true;
  console.log('');
  logInfo('Dang dung dong bo ca 4 dich vu TIE (ML / API / WEB / ADMIN)...');

  for (const item of [...runningChildren].reverse()) {
    if (item.child) {
      if (item.child.pid) {
        killProcessTree(item.child.pid);
      }
      try {
        item.child.kill('SIGTERM');
      } catch {
        // Already exited
      }
    }
  }

  // Fallback sweep on our 4 dev ports in case uvicorn/nest spawned detached workers
  if (IS_WIN) {
    for (const p of PORTS) {
      for (const pid of findWindowsListeningPids(p.port)) {
        killProcessTree(pid);
      }
    }
  }

  logInfo('Da tat sach toan bo tien trinh va giai phong cong 8000 / 3001 / 3000 / 3002.');
  process.exit(exitCode);
}

function registerShutdownHandlers() {
  process.on('SIGINT', () => shutdownAll(0));
  process.on('SIGTERM', () => shutdownAll(0));
  process.on('SIGHUP', () => shutdownAll(0));

  if (IS_WIN && process.stdin.isTTY) {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    });
    rl.on('SIGINT', () => {
      rl.close();
      shutdownAll(0);
    });
  }
}

async function main() {
  console.log(`${ANSI.bold}${ANSI.green}========================================================================${ANSI.reset}`);
  console.log(`${ANSI.bold}  TIE PROPTECH PLATFORM — KHOI CHAY 4 DICH VU TRONG 1 TERMINAL DUY NHAT${ANSI.reset}`);
  console.log(`${ANSI.bold}${ANSI.green}========================================================================${ANSI.reset}`);

  registerShutdownHandlers();

  const portsOk = await ensurePortsFree();
  if (!portsOk) {
    process.exit(1);
  }

  ensureBuildPrerequisites();

  // 1. Python ML Engine (Port 8000)
  const pythonExe = resolvePythonExecutable();
  const mlDir = path.join(ROOT_DIR, 'services', 'ml');
  const mlArgs = [
    '-m',
    'uvicorn',
    'app.main:app',
    '--app-dir',
    'services/ml',
    '--host',
    '127.0.0.1',
    '--port',
    '8000',
    ...(ML_RELOAD ? ['--reload'] : []),
  ];
  logInfo('1/4 Dang khoi dong Python ML Engine (cong 8000)...');
  spawnService({
    name: 'Python ML Engine',
    tag: 'ML:8000',
    color: ANSI.magenta,
    command: pythonExe,
    args: mlArgs,
    env: {
      PYTHONPATH: mlDir,
      PYTHONIOENCODING: 'utf-8',
    },
  });

  const mlReady = await waitForHttpReady('http://127.0.0.1:8000/health', 25000, 'Python ML :8000');
  if (mlReady) {
    logInfo('Python ML Engine san sang tai http://127.0.0.1:8000/health');
  }

  if (isShuttingDown) return;

  // 2. NestJS Backend API (Port 3001)
  logInfo('2/4 Dang khoi dong Backend API NestJS + PostGIS (cong 3001)...');
  spawnNpmScript('dev:api', {
    name: 'NestJS Backend API',
    tag: 'API:3001',
    color: ANSI.cyan,
    env: {
      PORT: '3001',
      ML_SERVICE_URL: 'http://127.0.0.1:8000',
    },
  });

  const apiReady = await waitForHttpReady(
    'http://127.0.0.1:3001/api/v1/solutions',
    45000,
    'NestJS API :3001'
  );
  if (apiReady) {
    logInfo('Backend API san sang tai http://localhost:3001/api/v1 (Swagger: /api/docs)');
  }

  if (isShuttingDown) return;

  // 3 & 4. Frontend Showroom (@tie/web :3000) + Admin Console (@tie/admin :3002)
  logInfo('3/4 Dang khoi dong Public Web & WebGIS (@tie/web — cong 3000)...');
  spawnNpmScript('dev:web', {
    name: 'Public Web (@tie/web)',
    tag: 'WEB:3000',
    color: ANSI.green,
  });

  logInfo('4/4 Dang khoi dong Operations Admin Console (@tie/admin — cong 3002)...');
  spawnNpmScript('dev:admin', {
    name: 'Admin Console (@tie/admin)',
    tag: 'ADMIN:3002',
    color: ANSI.yellow,
  });

  await Promise.all([
    waitForHttpReady('http://localhost:3000/', 25000, '@tie/web :3000'),
    waitForHttpReady('http://localhost:3002/', 25000, '@tie/admin :3002'),
  ]);

  if (isShuttingDown) return;

  console.log('');
  console.log(`${ANSI.bold}${ANSI.green}================ HE THONG TIE DA SAN SANG (4/4 DICH VU) ================${ANSI.reset}`);
  console.log(`  Public Showroom : ${ANSI.cyan}http://localhost:3000${ANSI.reset}`);
  console.log(`  AI & GIS Tool   : ${ANSI.cyan}http://localhost:3000/tools/land-evaluator${ANSI.reset}`);
  console.log(`  Tu ho so ca nhan: ${ANSI.cyan}http://localhost:3000/my-evaluations${ANSI.reset}`);
  console.log(`  Admin Console   : ${ANSI.yellow}http://localhost:3002${ANSI.reset}  (admin@tie.vn / TieAdmin@2026!)`);
  console.log(`  Swagger API Docs: ${ANSI.cyan}http://localhost:3001/api/docs${ANSI.reset}`);
  console.log(`  Python ML Health: ${ANSI.magenta}http://127.0.0.1:8000/health${ANSI.reset}`);
  console.log(`${ANSI.dim}  Nhan Ctrl + C trong cua so nay de tat sach ca 4 dich vu cung luc.${ANSI.reset}`);
  console.log(`${ANSI.bold}${ANSI.green}========================================================================${ANSI.reset}`);
  console.log('');

  if (AUTO_OPEN) {
    openBrowserUrl('http://localhost:3000/tools/land-evaluator');
  }
}

main().catch((err) => {
  logErr(err instanceof Error ? err.message : String(err));
  shutdownAll(1);
});
