#!/usr/bin/env node
import { randomBytes } from 'node:crypto';
import { chmod, cp, mkdir, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createInterface } from 'node:readline/promises';
import { parseArgs } from 'node:util';
import { doctor } from './doctor.js';
import { projectReadme } from './project-readme.js';
import { dev } from '../templates/base/scripts/dev.mjs';

const template = fileURLToPath(new URL('../templates/base/', import.meta.url));
const usage = 'sn doctor\nsn init [proje-adi] [--frontend none|next|react|vue|0|1|2|3] [--package com.example.app]\nsn dev [--local|--docker]  (veya proje içinde: pnpm dev)';
const labels = new Map([['none', 'Frontend yok (Spring Boot API)'], ['next', 'Next.js'], ['react', 'React'], ['vue', 'Vue']]);
const ignored = new Set([
  'node_modules', '.next', 'dist', 'target', '.env', '.npmignore', 'tsconfig.tsbuildinfo',
  'template-dev.d.ts', 'api.d.ts', 'auth.d.ts', 'draw-spring.d.ts',
]);
const copyOptions = { recursive: true, filter: source => !ignored.has(path.basename(source)) };

function validProjectName(name) {
  return typeof name === 'string' && /^[a-z][a-z0-9-]{0,62}$/.test(name) &&
    !/^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/.test(name);
}

async function selectOptions(name, value) {
  const terminal = process.stdin.isTTY && process.stdout.isTTY
    ? createInterface({ input: process.stdin, output: process.stdout })
    : undefined;
  try {
    while (!validProjectName(name)) {
      if (name !== undefined) console.error('Proje adi kucuk harf, rakam ve tire icermeli, harfle baslamali.');
      if (!terminal) throw new Error('Gecerli proje adi belirtin. Ornek: sn init randevu-app');
      name = (await terminal.question('Proje adi: ')).trim();
    }
    while (true) {
      if (value === undefined) {
        value = terminal
          ? (await terminal.question('Frontend: 0) Frontend yok (Spring Boot API)  1) Next.js  2) React  3) Vue [1]: ')).trim().toLowerCase() || 'next'
          : 'next';
      }
      value = ({ '0': 'none', '1': 'next', '2': 'react', '3': 'vue' })[value] ?? value;
      if (labels.has(value)) return { name, framework: value };
      if (!terminal) throw new Error('Frontend secenekleri: 0/none, 1/next, 2/react, 3/vue.');
      console.error('Gecersiz secim. 0, 1, 2 veya 3 yazin.');
      value = undefined;
    }
  } finally {
    terminal?.close();
  }
}

async function copyFrontend(destination, framework) {
  const base = path.join(template, 'frontend');
  if (framework === 'next') {
    await cp(base, destination, copyOptions);
    return;
  }
  const variants = path.resolve(template, '../variants');
  await cp(path.join(variants, 'vite-common'), destination, copyOptions);
  await cp(path.join(variants, framework), destination, copyOptions);
  await cp(path.join(base, 'src/lib'), path.join(destination, 'src/lib'), {
    recursive: true,
    filter: source => path.basename(source) !== 'frontend-name.ts',
  });
  const app = path.join(destination, 'src/app');
  await mkdir(app, { recursive: true });
  await cp(path.join(base, 'src/app/auth.css'), path.join(app, 'auth.css'));
  if (framework === 'react') {
    const components = path.join(destination, 'src/components');
    await mkdir(components, { recursive: true });
    await cp(path.join(base, 'src/app/spring-art.tsx'), path.join(app, 'spring-art.tsx'));
    await cp(path.join(base, 'src/components/app-shell.tsx'), path.join(components, 'app-shell.tsx'));
    await writeFile(path.join(destination, 'src/lib/frontend-name.ts'), "export const frontendName = 'React';\n");
  }
}

const reservedPackageParts = new Set(
  ('abstract assert boolean break byte case catch char class const continue default do double else enum ' +
   'extends final finally float for goto if implements import instanceof int interface long native new ' +
   'package private protected public return short static strictfp super switch synchronized this throw ' +
   'throws transient try void volatile while true false null _').split(' ')
);

function resolvePackage(name, requestedPackage) {
  let projectPart = name.replace(/-/g, '');
  if (reservedPackageParts.has(projectPart)) projectPart += 'app';
  const packageName = requestedPackage ?? 'com.' + projectPart;
  if (typeof packageName !== 'string' ||
      !/^[a-z][a-z0-9_]*(?:\.[a-z][a-z0-9_]*)+$/.test(packageName) ||
      packageName.split('.').some(part =>
        reservedPackageParts.has(part) || /^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/.test(part)
      )) {
    throw new Error('Invalid Java package. Example: com.muhsin.randevu');
  }
  return packageName;
}

async function configureJavaPackage(target, packageName, name) {
  for (const sourceRoot of ['main/java', 'test/java']) {
    const javaRoot = path.join(target, 'backend/src', sourceRoot);
    const oldPackage = path.join(javaRoot, 'com/springnext/app');
    for (const file of await readdir(oldPackage, { recursive: true })) {
      if (!file.endsWith('.java')) continue;
      const fullPath = path.join(oldPackage, file);
      const source = await readFile(fullPath, 'utf8');
      await writeFile(fullPath, source.replaceAll('com.springnext.app', packageName));
    }
    const newPackage = path.join(javaRoot, ...packageName.split('.'));
    if (newPackage !== oldPackage) {
      // Stage outside the package tree so parent/child package names also work.
      const staging = path.join(target, 'backend/src', sourceRoot.split('/')[0], 'package-staging');
      await rename(oldPackage, staging);
      await mkdir(newPackage, { recursive: true });
      await cp(staging, newPackage, { recursive: true });
      await rm(staging, { recursive: true, force: true });
    }
  }
  const pomPath = path.join(target, 'backend/pom.xml');
  const pom = await readFile(pomPath, 'utf8');
  await writeFile(pomPath, pom
    .replace('<groupId>com.springnext</groupId>', '<groupId>' + packageName + '</groupId>')
    .replace('<artifactId>backend</artifactId>', '<artifactId>' + name + '</artifactId>')
    .replace('<name>springnext-backend</name>', '<name>' + name + '</name>'));
}

async function init(requestedName, requestedFrontend, requestedPackage) {
  const { name, framework } = await selectOptions(requestedName, requestedFrontend);
  const packageName = resolvePackage(name, requestedPackage);
  const target = path.resolve(name);
  await mkdir(target);
  try {
    await cp(template, target, {
      ...copyOptions,
      filter: source => path.relative(template, source) !== 'frontend' && copyOptions.filter(source),
    });
    if (process.platform !== 'win32') {
      await chmod(path.join(target, 'backend/mvnw'), 0o755);
    }
    await rename(path.join(target, 'gitignore.template'), path.join(target, '.gitignore'));
    await configureJavaPackage(target, packageName, name);
    if (framework !== 'none') {
      const frontend = path.join(target, 'frontend');
      await copyFrontend(frontend, framework);
      await rename(path.join(frontend, 'pnpm-lock.template.yaml'), path.join(frontend, 'pnpm-lock.yaml'));
    } else {
      const composePath = path.join(target, 'compose.yaml');
      const compose = await readFile(composePath, 'utf8');
      const backendOnlyCompose = compose
        .replace(/\r?\n  frontend:[\s\S]*?(?=\r?\nvolumes:)/, '')
        .replace(/\r?\n  frontend-deps:.*(?:\r?\n)?$/, '\n');
      await writeFile(composePath, backendOnlyCompose);
    }
    const example = await readFile(path.join(target, '.env.example'), 'utf8');
    const dbName = name.replace(/-/g, '_');
    const env = example.replace('CHANGE_DB_NAME', dbName)
      .replace('CHANGE_JWT_SECRET', randomBytes(32).toString('hex'));
    await writeFile(path.join(target, '.env'), env, { mode: 0o600 });
    const rootPkgPath = path.join(target, 'package.json');
    const rootPkg = JSON.parse(await readFile(rootPkgPath, 'utf8'));
    rootPkg.name = name;
    await writeFile(rootPkgPath, JSON.stringify(rootPkg, null, 2) + '\n');
    const guidePath = path.join(target, 'AGENTS.md');
    let guide = (await readFile(guidePath, 'utf8'))
      .replaceAll('com/springnext/app', packageName.replaceAll('.', '/'));
    if (framework === 'none') {
      guide = guide
        .replace('Backend Java 21 ve Spring Boot, frontend Next.js ve TypeScript, veritabanı PostgreSQL kullanır.', 'Backend Java 21 ve Spring Boot, veritabanı PostgreSQL kullanır (frontend yok).')
        .replace(/^Frontend isteklerinde.*\r?\n/m, '')
        .replace('(önce yerel Java/pnpm, gerekirse Docker)', '(önce yerel Java, gerekirse Docker)')
        .replace('Backend testleri için backend içinde `mvn test`, frontend için frontend içinde `pnpm build` çalıştır.', 'Backend testleri için backend içinde `mvn test` çalıştır.');
    } else {
      guide = guide.replace('Next.js', labels.get(framework));
    }
    await writeFile(guidePath, guide);
    await writeFile(path.join(target, 'README.md'), projectReadme(name, framework, packageName, dbName));
    await writeFile(path.join(target, 'springnext.config.json'), JSON.stringify({ name, frontend: framework, packageName }, null, 2) + '\n');
  } catch (error) {
    await rm(target, { recursive: true, force: true });
    throw error;
  }
  console.log(labels.get(framework) + ' projesi hazır.\ncd ' + name + '\npnpm dev  (veya: npm run dev / sn dev)');
}

const [command, ...args] = process.argv.slice(2);
try {
  if (command === 'init') {
    const initArgs = args.filter((arg, i) => !(['--frontend', '-f'].includes(arg) && (i === args.length - 1 || args[i + 1].startsWith('-'))));
    const { values, positionals } = parseArgs({ args: initArgs, options: { frontend: { type: 'string', short: 'f' }, package: { type: 'string', short: 'p' } }, allowPositionals: true });
    if (positionals.length > 1) throw new Error(usage);
    await init(positionals[0], values.frontend, values.package);
  } else if (command === 'doctor') {
    if (args.length) throw new Error('Usage: sn doctor');
    await doctor();
  } else if (command === 'dev' || command === 'serve') {
    const { values, positionals } = parseArgs({
      args,
      options: { local: { type: 'boolean', default: false }, docker: { type: 'boolean', default: false } },
      allowPositionals: false,
    });
    if (positionals.length) throw new Error(usage);
    await dev(values);
  } else if (!command || command === '--help' || command === '-h') console.log(usage);
  else throw new Error(usage);
} catch (error) {
  console.error(error.code === 'EEXIST' ? 'Hedef dizin zaten var.' : error.message);
  process.exitCode = 1;
}

