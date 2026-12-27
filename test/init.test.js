import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { constants } from 'node:fs';
import { access, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { loadEnvFile } from '../templates/base/scripts/dev.mjs';

const cli = fileURLToPath(new URL('../bin/springnext.js', import.meta.url));

test('env values lose only matching outer quotes', async t => {
  const cwd = await mkdtemp(path.join(tmpdir(), 'springnext-env-'));
  t.after(() => rm(cwd, { recursive: true, force: true }));
  const file = path.join(cwd, '.env');
  await writeFile(file, [
    'DB_PASSWORD="a=b#c"',
    "DB_USERNAME=' my user '",
    'EMPTY=""',
    'PLAIN=value',
    'PARTIAL="unfinished',
  ].join('\r\n'));
  assert.deepEqual(await loadEnvFile(file), {
    DB_PASSWORD: 'a=b#c', DB_USERNAME: ' my user ', EMPTY: '', PLAIN: 'value', PARTIAL: '"unfinished',
  });
});

test('init creates an isolated project and preserves existing projects', async t => {
  const cwd = await mkdtemp(path.join(tmpdir(), 'springnext-'));
  t.after(() => rm(cwd, { recursive: true, force: true }));
  const init = (...args) => spawnSync(process.execPath, [cli, 'init', ...args], { cwd, encoding: 'utf8' });
  const read = name => readFile(path.join(cwd, name), 'utf8');

  assert.equal(init('../outside').status, 1);
  assert.equal(init('bad-option', '--unknown').status, 1);
  assert.equal(init('missing-package', '--package').status, 1);
  const first = init('demo');
  assert.equal(first.status, 0, first.stderr);
  if (process.platform !== 'win32') {
    await access(path.join(cwd, 'demo/backend/mvnw'), constants.X_OK);
  }
  const env = await read('demo/.env');
  assert.match(env, /^DB_NAME=demo$/m);
  assert.match(env, /^DB_USERNAME=postgres$/m);
  assert.match(env, /^DB_PASSWORD=root$/m);
  assert.match(env, /JWT_SECRET=[a-f0-9]{64}/);
  assert.match(await read('demo/.gitignore'), /^\.env$/m);
  assert.match(await read('demo/AGENTS.md'), /ApiResponse/);
  assert.match(await read('demo/README.md'), /com\.demo/);
  assert.match(await read('demo/README.md'), /localhost:3000/);
  assert.match(await read('demo/backend/src/main/resources/db/migration/V2__add_user_role.sql'), /ADD COLUMN role/);
  assert.match(await read('demo/backend/src/main/java/com/demo/module/admin/controller/AdminController.java'), /\/api\/admin/);
  assert.match(await read('demo/backend/.mvn/wrapper/maven-wrapper.properties'), /distributionUrl/);
  assert.equal(JSON.parse(await read('demo/package.json')).name, 'demo');
  assert.match(await read('demo/scripts/dev.mjs'), /detectJavaVersion/);
  assert.match(await read('demo/frontend/src/app/login/page.tsx'), /Giriş yap/);
  assert.match(await read('demo/frontend/src/app/register/page.tsx'), /Hesap oluştur/);
  assert.match(await read('demo/frontend/src/app/account/page.tsx'), /Hesabım/);
  assert.match(await read('demo/frontend/src/app/admin/page.tsx'), /Admin Paneli/);
  assert.equal(JSON.parse(await read('demo/springnext.config.json')).frontend, 'next');
  assert.equal(JSON.parse(await read('demo/springnext.config.json')).packageName, 'com.demo');
  assert.match(await read('demo/backend/src/main/java/com/demo/SpringNextApplication.java'), /package com\.demo;/);
  assert.equal(init('demo').status, 1);
  assert.equal(await read('demo/.env'), env);
  assert.equal(init('other').status, 0);
  assert.notEqual(await read('other/.env'), env);
  assert.equal(init('invalid', '--frontend', 'angular').status, 1);
  for (const [index, packageName] of ['io.muhsin.booking', 'com.springnext', 'com.springnext.app', 'com.springnext.app.booking'].entries()) {
    const project = 'custom-' + index;
    const result = init(project, '--frontend', 'none', '--package', packageName);
    assert.equal(result.status, 0, result.stderr);
    const packagePath = packageName.replaceAll('.', '/');
    const source = await read(project + '/backend/src/main/java/' + packagePath + '/SpringNextApplication.java');
    assert.ok(source.includes('package ' + packageName + ';'));
    const testSource = await read(project + '/backend/src/test/java/' + packagePath + '/module/auth/AuthServiceTest.java');
    assert.ok(testSource.includes('import ' + packageName + '.module.auth.service.AuthService;'));
    assert.ok((await read(project + '/AGENTS.md')).includes(packagePath + '/module'));
    assert.ok((await read(project + '/backend/pom.xml')).includes('<groupId>' + packageName + '</groupId>'));
  }
  for (const packageName of ['com.class', '../outside', 'com.123bad', 'com.con']) {
    assert.equal(init('bad-package', '--package', packageName).status, 1);
    await assert.rejects(read('bad-package/.env'), { code: 'ENOENT' });
  }
  await assert.rejects(read('invalid/.env'), { code: 'ENOENT' });
  for (const framework of ['react', 'vue']) {
    const result = init(framework, '--frontend', framework);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(JSON.parse(await read(framework + '/springnext.config.json')).frontend, framework);
    const manifest = JSON.parse(await read(framework + '/frontend/package.json'));
    assert.ok(manifest.dependencies[framework]);
    for (const file of ['lib/auth.ts', 'app/auth.css']) {
      assert.equal(await read(framework + '/frontend/src/' + file), await read('demo/frontend/src/' + file));
    }
    assert.equal(manifest.dependencies.next, undefined);
    assert.match(await read(framework + '/frontend/pnpm-lock.yaml'), /lockfileVersion/);
    if (framework === 'react') {
      assert.ok(manifest.dependencies['react-router-dom']);
      assert.match(await read('react/frontend/src/pages/LoginPage.tsx'), /Giriş yap/);
      assert.match(await read('react/frontend/src/pages/RegisterPage.tsx'), /Hesap oluştur/);
    } else {
      assert.ok(manifest.dependencies['vue-router']);
      assert.match(await read('vue/frontend/src/router/index.ts'), /\/register/);
      assert.match(await read('vue/frontend/src/pages/LoginPage.vue'), /Giriş yap/);
      assert.match(await read('vue/frontend/src/pages/RegisterPage.vue'), /Hesap oluştur/);
    }
    await assert.rejects(read(framework + '/frontend/src/app/layout.tsx'), { code: 'ENOENT' });
    await assert.rejects(read(framework + '/frontend/src/template-dev.d.ts'), { code: 'ENOENT' });
  }
  for (const [projectName, flag] of [['api-only', 'none'], ['api-zero', '0']]) {
    const result = init(projectName, '--frontend', flag);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(JSON.parse(await read(projectName + '/springnext.config.json')).frontend, 'none');
    await assert.rejects(read(projectName + '/frontend/package.json'), { code: 'ENOENT' });
    assert.match(await read(projectName + '/backend/pom.xml'), /spring-boot-starter-parent/);
    const compose = await read(projectName + '/compose.yaml');
    assert.match(compose, /^  db:/m);
    assert.match(compose, /^  backend:/m);
    assert.doesNotMatch(compose, /^  frontend:/m);
    assert.doesNotMatch(compose, /frontend-deps/);
    const guide = await read(projectName + '/AGENTS.md');
    assert.match(guide, /frontend yok/);
    assert.doesNotMatch(await read(projectName + '/README.md'), /localhost:3000|Frontend build/);
    assert.doesNotMatch(guide, /Next\.js|pnpm build/);
  }
  for (const [projectName, flag, expected] of [
    ['number-next', '1', 'next'],
    ['number-react', '2', 'react'],
    ['number-vue', '3', 'vue'],
  ]) {
    const result = init(projectName, '--frontend', flag);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(JSON.parse(await read(projectName + '/springnext.config.json')).frontend, expected);
  }
});

