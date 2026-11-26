export function projectReadme(name, frontend, packageName, dbName) {
  const hasFrontend = frontend !== 'none';
  return `# ${name}

Java paketi: \`${packageName}\`. Frontend: ${hasFrontend ? frontend : 'yok'}.

## Çalıştırma

Node.js 22.12.0+, Java 21 ve pnpm gerekir. PostgreSQL yerelde çalışmalı veya Docker erişilebilir olmalıdır.

\`pnpm dev\` yerel ortamı başlatır. \`pnpm dev:docker\` tüm servisleri Docker Compose ile başlatır.
Docker servislerini durdurmak için \`docker compose down\` kullan.

${hasFrontend ? 'Frontend http://localhost:3000 üzerinde açılır. /register ile hesap oluşturup /login ile giriş yapabilirsin.\n' : ''}
API http://localhost:8080, Swagger http://localhost:8080/swagger-ui.html ve sağlık kontrolü /actuator/health adresindedir.
İlk kayıt olan kullanıcı ADMIN olur. /api/admin/** uçları ADMIN yetkisi gerektirir.

## Veritabanı ve ayarlar

Veritabanı adı \`${dbName}\`. Yerel kullanıcı adı ve parolayı kökteki \`.env\` dosyasında düzenle.
JWT_SECRET proje oluşturulurken rastgele üretilir. .env dosyasını paylaşma veya Git'e ekleme.
Docker kurulumu verileri bir volume içinde saklar.

## Geliştirme

Java kaynakları \`backend/src/main/java/${packageName.replaceAll('.', '/')}\` altındadır.
Yeni şema değişikliklerini \`backend/src/main/resources/db/migration\` altında yeni sürüm numarasıyla ekle.
Backend testleri için backend klasöründe Windows'ta \`mvnw.cmd test\`, Linux/macOS'ta \`./mvnw test\` çalıştır.
${hasFrontend ? 'Frontend build için frontend klasöründe `pnpm build` çalıştır.\n' : ''}
CLI kuruluysa \`sn doctor\` ortam gereksinimlerini kontrol eder. Proje çalışma kuralları AGENTS.md dosyasındadır.
`;
}
