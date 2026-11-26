import { spawnSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { resolveJava, isPortOpen, loadEnvFile } from '../templates/base/scripts/dev.mjs';

function commandWorks(command, args) {
  const result = spawnSync(command, args, {
    encoding: 'utf8',
    shell: process.platform === 'win32',
    timeout: 10000,
    windowsHide: true,
  });
  return !result.error && result.status === 0;
}

export async function doctor() {
  let config = {};
  try {
    config = JSON.parse(await readFile('springnext.config.json', 'utf8'));
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  const env = await loadEnvFile('.env');
  const hasFrontend = config.frontend !== 'none';
  const [major, minor] = process.versions.node.split('.').map(Number);
  const nodeOk = major > 22 || (major === 22 && minor >= 12);
  const java = await resolveJava();
  const pnpm = commandWorks('pnpm', ['--version']);
  const docker = commandWorks('docker', ['info']);
  const compose = docker && commandWorks('docker', ['compose', 'version']);
  const dbUrl = new URL((env.DB_URL || 'jdbc:postgresql://localhost:5432/app').replace(/^jdbc:/, ''));
  const dbOpen = await isPortOpen(Number(dbUrl.port || 5432), dbUrl.hostname);
  console.log(`${nodeOk ? 'OK' : 'EKSIK'} Node.js ${process.versions.node} (en az 22.12.0)`);
  console.log(`${java?.version >= 21 ? 'OK' : 'EKSIK'} Java: ${java?.version ?? 'bulunamadi'} (en az 21)`);
  console.log(`${pnpm ? 'OK' : 'EKSIK'} pnpm${hasFrontend ? '' : ' (backend icin istege bagli)'}`);
  console.log(`${compose ? 'OK' : 'BILGI'} Docker Compose: ${compose ? 'hazir' : 'erisilemiyor'}`);
  console.log(`${dbOpen ? 'OK' : 'BILGI'} Veritabani ${dbUrl.hostname}:${dbUrl.port || 5432}: ${dbOpen ? 'TCP erisilebilir; kimlik dogrulamasi kontrol edilmedi' : 'TCP erisilemiyor'}`);
  for (const port of hasFrontend ? [3000, 8080] : [8080]) {
    console.log(`${await isPortOpen(port) ? 'UYARI dolu' : 'OK bos'} port ${port}`);
  }
  const localReady = java?.version >= 21 && (!hasFrontend || pnpm) && (dbOpen || compose);
  if (!nodeOk || !(localReady || compose)) {
    console.log('Yerel eksikleri tamamlayin veya Docker Desktop baslatip pnpm dev:docker kullanin.');
    process.exitCode = 1;
  }
}
