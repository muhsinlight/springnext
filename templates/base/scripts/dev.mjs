#!/usr/bin/env node
import { spawn, spawnSync } from 'node:child_process';
import { access, readdir, readFile } from 'node:fs/promises';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { createInterface } from 'node:readline/promises';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const isWin = process.platform === 'win32';
const javaExe = isWin ? 'java.exe' : 'java';

async function exists(filePath) {
  try {
    await access(filePath);
    return true;
  } catch {
    return false;
  }
}

function parseJavaMajor(output) {
  const match = output.match(/version\s+"(\d+)(?:\.(\d+))?/i);
  if (!match) return null;
  const first = Number(match[1]);
  return first === 1 && match[2] ? Number(match[2]) : first;
}

function parseJavaHome(output) {
  const match = output.match(/^\s*java\.home\s*=\s*(.+)$/m);
  return match ? match[1].trim() : null;
}

function inspectJava(javaBin = 'java') {
  const result = spawnSync(javaBin, ['-XshowSettings:properties', '-version'], { encoding: 'utf8', timeout: 10000 });
  if (result.error || result.status !== 0) return null;
  const output = (result.stderr || '') + '\n' + (result.stdout || '');
  const version = parseJavaMajor(output);
  if (version === null) return null;
  return { version, home: parseJavaHome(output) };
}

function detectJavaVersion() {
  return inspectJava('java')?.version ?? null;
}

async function listJdkHomes() {
  const homes = [];
  const roots = isWin
    ? [
        'C:\\Program Files\\Java',
        'C:\\Program Files\\Eclipse Adoptium',
        'C:\\Program Files\\Microsoft',
        'C:\\Program Files\\Zulu',
        'C:\\Program Files\\Amazon Corretto',
        'C:\\Program Files\\BellSoft',
        path.join(os.homedir(), '.jdks'),
      ]
    : process.platform === 'darwin'
      ? ['/Library/Java/JavaVirtualMachines', path.join(os.homedir(), 'Library/Java/JavaVirtualMachines'), path.join(os.homedir(), '.jdks')]
      : ['/usr/lib/jvm', path.join(os.homedir(), '.jdks')];

  for (const root of roots) {
    let entries;
    try {
      entries = await readdir(root, { withFileTypes: true });
    } catch {
      continue;
    }
    for (const entry of entries) {
      if (!entry.isDirectory() && !entry.isSymbolicLink()) continue;
      const full = path.join(root, entry.name);
      const macHome = path.join(full, 'Contents', 'Home');
      if (process.platform === 'darwin' && (await exists(path.join(macHome, 'bin', javaExe)))) {
        homes.push(macHome);
      } else if (await exists(path.join(full, 'bin', javaExe))) {
        homes.push(full);
      }
    }
  }
  return homes;
}

export async function resolveJava() {
  const seen = new Set();
  const candidates = [];
  const addCandidate = (info, priority) => {
    if (!info) return;
    const key = (info.home || '').toLowerCase() || `ver:${info.version}`;
    if (seen.has(key)) return;
    seen.add(key);
    candidates.push({ ...info, priority });
  };

  const envHome = process.env.JAVA_HOME?.trim();
  if (envHome && (await exists(path.join(envHome, 'bin', javaExe)))) {
    const info = inspectJava(path.join(envHome, 'bin', javaExe));
    if (info) addCandidate({ version: info.version, home: info.home || envHome }, 0);
  }

  for (const home of await listJdkHomes()) {
    const info = inspectJava(path.join(home, 'bin', javaExe));
    if (info) addCandidate({ version: info.version, home: info.home || home }, 1);
  }

  const pathJava = inspectJava('java');
  if (pathJava) addCandidate(pathJava, 2);

  if (!candidates.length) return null;
  const java21 = candidates.find(c => c.version === 21);
  if (java21) return java21;
  const envOrPathValid = candidates.find(c => (c.priority === 0 || c.priority === 2) && c.version >= 21);
  if (envOrPathValid) return envOrPathValid;
  const newer = candidates.filter(c => c.version > 21).sort((a, b) => a.version - b.version);
  if (newer.length) return newer[0];
  return candidates.sort((a, b) => b.version - a.version)[0];
}

function hasCommand(command, args = ['--version']) {
  const result = spawnSync(command, args, { encoding: 'utf8', shell: isWin });
  return !result.error && result.status === 0;
}

export function isPortOpen(port, host = '127.0.0.1') {
  return new Promise(resolve => {
    const socket = net.createConnection({ port, host });
    const done = open => {
      socket.destroy();
      resolve(open);
    };
    socket.setTimeout(500);
    socket.once('connect', () => done(true));
    socket.once('timeout', () => done(false));
    socket.once('error', () => done(false));
  });
}

export async function loadEnvFile(filePath) {
  const values = {};
  if (!(await exists(filePath))) return values;
  const content = await readFile(filePath, 'utf8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq === -1) continue;
    const value = line.slice(eq + 1).trim();
    const quoted = value.length >= 2 && (value[0] === '"' || value[0] === "'") && value.at(-1) === value[0];
    values[line.slice(0, eq).trim()] = quoted ? value.slice(1, -1) : value;
  }
  return values;
}

async function findPsql() {
  if (hasCommand('psql', ['--version'])) return 'psql';
  if (!isWin) return null;
  const pgRoot = 'C:\\Program Files\\PostgreSQL';
  try {
    const versions = (await readdir(pgRoot, { withFileTypes: true }))
      .filter(entry => entry.isDirectory())
      .map(entry => entry.name)
      .sort((a, b) => Number(b) - Number(a));
    for (const ver of versions) {
      const candidate = path.join(pgRoot, ver, 'bin', 'psql.exe');
      if (await exists(candidate)) return candidate;
    }
  } catch {
    return null;
  }
  return null;
}

async function ensureLocalDatabase(dbUrl, dbUsername, dbPassword) {
  const match = dbUrl.match(/^jdbc:postgresql:\/\/([^/:]+)(?::(\d+))?\/([a-zA-Z0-9_-]+)/);
  if (!match) return;
  const [, host, port = '5432', dbName] = match;
  if (host !== 'localhost' && host !== '127.0.0.1') return;
  const psql = await findPsql();
  if (!psql) return;
  const env = { ...process.env, PGPASSWORD: dbPassword };
  const check = spawnSync(psql, ['-h', host, '-p', port, '-U', dbUsername, '-d', 'postgres', '-tAc', `SELECT 1 FROM pg_database WHERE datname = '${dbName}'`], {
    encoding: 'utf8',
    env,
  });
  if (check.status !== 0 || check.stdout.trim() === '1') return;
  console.log(`Yerel PostgreSQL'de "${dbName}" veritabanı bulunamadı; otomatik oluşturuluyor...`);
  spawnSync(psql, ['-h', host, '-p', port, '-U', dbUsername, '-d', 'postgres', '-c', `CREATE DATABASE "${dbName}"`], {
    stdio: 'inherit',
    env,
  });
}

async function resolveMaven(backendDir) {
  if (hasCommand('mvn', ['-v'])) return 'mvn';
  const wrapper = path.join(backendDir, isWin ? 'mvnw.cmd' : 'mvnw');
  if (await exists(wrapper)) return wrapper;
  return null;
}

function watchReadyBanner(getAlive, hasFrontend = true) {
  let stopped = false;
  let checking = false;
  const timer = setInterval(async () => {
    if (stopped || checking) return;
    if (!getAlive()) {
      stopped = true;
      clearInterval(timer);
      return;
    }
    checking = true;
    try {
      const [frontReady, backReady] = await Promise.all([
        hasFrontend ? isPortOpen(3000) : Promise.resolve(true),
        isPortOpen(8080),
      ]);
      if (frontReady && backReady && !stopped) {
        stopped = true;
        clearInterval(timer);
        console.log('\n============================================================');
        console.log('Uygulama hazır!');
        if (hasFrontend) console.log('Frontend : http://localhost:3000');
        console.log('Backend  : http://localhost:8080');
        console.log('Swagger  : http://localhost:8080/swagger-ui.html');
        console.log('============================================================\n');
      }
    } finally {
      checking = false;
    }
  }, 1000);
  timer.unref?.();
  return () => {
    stopped = true;
    clearInterval(timer);
  };
}

function startDockerAll(hasFrontend = true) {
  let alive = true;
  const child = spawn('docker', ['compose', 'up', '--build'], { stdio: 'inherit', shell: isWin });
  const stopBanner = watchReadyBanner(() => alive, hasFrontend);
  child.once('error', error => {
    alive = false;
    stopBanner();
    console.error(error.message);
    process.exitCode = 1;
  });
  child.once('exit', code => {
    alive = false;
    stopBanner();
    process.exitCode = code ?? 1;
  });
}

export async function dev({ local = false, docker = false } = {}) {
  if (local && docker) throw new Error('--local ve --docker birlikte kullanılamaz.');
  const config = JSON.parse(await readFile('springnext.config.json', 'utf8'));
  const hasFrontend = config.frontend !== 'none';
  if (docker) {
    startDockerAll(hasFrontend);
    return;
  }

  const backendDir = path.resolve('backend');
  const frontendDir = path.resolve('frontend');
  const javaInfo = await resolveJava();
  const javaVersion = javaInfo?.version ?? null;
  const mavenCmd = await resolveMaven(backendDir);
  const hasPnpm = hasCommand('pnpm', ['-v']);

  const fallbackOrFail = async reason => {
    if (local) throw new Error(reason);
    console.warn('⚠ ' + reason);
    if (!process.stdin.isTTY || !process.stdout.isTTY) {
      throw new Error('Yerel gereksinimler eksik. Docker ile çalıştırmak için: pnpm dev:docker');
    }
    const terminal = createInterface({ input: process.stdin, output: process.stdout });
    try {
      const answer = (await terminal.question('Docker ile devam etmek ister misiniz? (e/H): ')).trim().toLowerCase();
      if (answer === 'e' || answer === 'evet' || answer === 'y' || answer === 'yes') {
        console.log('Docker moduna geçiliyor (docker compose up --build)...');
        startDockerAll(hasFrontend);
      } else {
        console.log('İptal edildi. Hazır olduğunda Java 21 kurabilir veya "pnpm dev:docker" çalıştırabilirsin.');
      }
    } finally {
      terminal.close();
    }
  };

  if (javaVersion === null) {
    await fallbackOrFail('Java bulunamadı. Bu proje varsayılan olarak Java 21 gerektirir.');
    return;
  }
  if (javaVersion < 21) {
    await fallbackOrFail(`Sistemde Java ${javaVersion} bulundu. Bu proje varsayılan olarak Java 21 gerektirir (Java ${javaVersion} ile derlenemez).`);
    return;
  }
  if (javaVersion > 21) {
    console.warn(`⚠ Uyarı: Sistemde Java ${javaVersion} bulundu. Varsayılan hedef sürüm Java 21; uyumsuzluk görürsen "pnpm dev:docker" kullanabilirsin.`);
  }
  if (!mavenCmd) {
    await fallbackOrFail('Maven (mvn) veya backend/mvnw bulunamadı.');
    return;
  }
  if (hasFrontend && !hasPnpm) {
    await fallbackOrFail('pnpm bulunamadı.');
    return;
  }

  const envVars = await loadEnvFile(path.resolve('.env'));
  const dbName = envVars.DB_NAME || (config.name ? config.name.replace(/-/g, '_') : 'app');
  const dbUrl = envVars.DB_URL || `jdbc:postgresql://localhost:5432/${dbName}`;
  const dbUsername = envVars.DB_USERNAME || 'postgres';
  const dbPassword = envVars.DB_PASSWORD || 'root';

  if (!envVars.DB_URL && !(await isPortOpen(5432))) {
    if (hasCommand('docker', ['info'])) {
      console.log('PostgreSQL (localhost:5432) yerelde çalışmıyor; sadece veritabanı konteyneri başlatılıyor...');
      const dbResult = spawnSync('docker', ['compose', 'up', '-d', '--wait', 'db'], { stdio: 'inherit', shell: isWin });
      if (dbResult.status !== 0) {
        throw new Error('PostgreSQL konteyneri başlatılamadı.');
      }
    } else {
      throw new Error('PostgreSQL (localhost:5432) çalışmıyor ve Docker erişilebilir değil. Yerel PostgreSQL veya Docker Desktop başlatın.');
    }
  } else {
    await ensureLocalDatabase(dbUrl, dbUsername, dbPassword);
  }

  if (hasFrontend && !(await exists(path.join(frontendDir, 'node_modules')))) {
    console.log('Frontend bağımlılıkları kuruluyor (pnpm install)...');
    const install = spawnSync('pnpm', ['install', '--frozen-lockfile'], { cwd: frontendDir, stdio: 'inherit', shell: isWin });
    if (install.status !== 0) throw new Error('Frontend bağımlılıkları kurulamadı.');
  }

  console.log(`Yerel geliştirme başlatılıyor (Java ${javaVersion}, varsayılan hedef: Java 21)...`);

  const backendEnv = { ...process.env, ...envVars, DB_URL: dbUrl, DB_USERNAME: dbUsername, DB_PASSWORD: dbPassword };
  if (javaInfo?.home) {
    backendEnv.JAVA_HOME = javaInfo.home;
    const pathKey = Object.keys(backendEnv).find(k => k.toLowerCase() === 'path') || 'PATH';
    backendEnv[pathKey] = `${path.join(javaInfo.home, 'bin')}${path.delimiter}${backendEnv[pathKey] || ''}`;
  }

  let alive = true;
  const backend = spawn(mavenCmd, ['spring-boot:run'], {
    cwd: backendDir,
    stdio: 'inherit',
    shell: isWin,
    env: backendEnv,
  });
  const frontend = hasFrontend
    ? spawn('pnpm', ['dev'], {
        cwd: frontendDir,
        stdio: 'inherit',
        shell: isWin,
      })
    : null;
  const stopBanner = watchReadyBanner(() => alive, hasFrontend);

  const stopAll = () => {
    alive = false;
    stopBanner();
    backend.kill();
    frontend?.kill();
  };
  process.once('SIGINT', stopAll);
  process.once('SIGTERM', stopAll);

  const onExit = code => {
    stopAll();
    if (code && !process.exitCode) process.exitCode = code;
  };
  backend.once('exit', onExit);
  frontend?.once('exit', onExit);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const { values } = parseArgs({
      args: process.argv.slice(2),
      options: { local: { type: 'boolean', default: false }, docker: { type: 'boolean', default: false } },
      allowPositionals: false,
    });
    await dev(values);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
