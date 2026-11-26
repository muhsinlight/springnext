# SpringNext CLI

Spring Boot projen için Next.js, React veya Vue seç. PostgreSQL, Flyway, JWT ile kayıt ve giriş, çalışan bir hesap ekranı ve projeye özel `AGENTS.md` hazır gelsin. Üretilen kodu kendi depona alıp geliştirebilirsin.

![Vue seçimiyle proje oluşturma ve ilk giriş](docs/demo.gif)

## İlk projeni oluştur

Node.js 22.12.0+ gerekir. Yerel geliştirme için Java 21+ (kuruluysa otomatik seçilir), `pnpm` ve yerel PostgreSQL yeterlidir; istersen tamamen Docker Compose ile de çalıştırabilirsin.

Bu deponun kökünde (veya projenin oluşmasını istediğin klasörde tam yol vererek) çalıştır:

```sh
# Etkileşimli (proje adı ve framework'ü sorar)
node bin/springnext.js init

# Tek komutta (sorusuz)
node bin/springnext.js init randevu-app --frontend next   # none (0) | next | react | vue
node bin/springnext.js init randevu-app --frontend 2 --package com.muhsin.randevu
```

Önce proje adını yaz (küçük harf, rakam ve tire; örneğin `randevu-app`), ardından **0) Frontend yok (Spring Boot API)**, **1) Next.js**, **2) React (Vite)** veya **3) Vue (Vite)** seç. CLI, projeyi verdiğin adla yeni bir klasörde oluşturur. Java paketi proje adından türetilir. Örneğin `randevu-app` için `com.randevuapp` kullanılır. Kendi adını veya alan adını kullanmak için `--package com.muhsin.randevu` seçeneğini ekleyebilirsin. Frontend sorusunda Enter, Next.js'i seçer; `0` veya `--frontend none` ile yalnızca Spring Boot backend ve PostgreSQL kurulumu yapılır.

```sh
cd randevu-app
pnpm dev
```

`pnpm dev` (veya `npm run dev` / `sn dev`) önce yerel ortamı kontrol eder:
- Bilgisayarda **Java 21** kuruluysa (sistem `PATH`'inde başka bir Java sürümü önde olsa bile) otomatik olarak Java 21'i seçer ve `JAVA_HOME` değişkenini Maven'a aktarır.
- Yerel PostgreSQL `5432` portunda çalışıyorsa doğrudan ona bağlanır; `.env` içindeki `DB_NAME` (proje adından otomatik türetilir, örn. `randevu_app`) veritabanı yoksa `psql` ile otomatik oluşturur. Yerel PostgreSQL çalışmıyorsa yalnızca `db` Docker konteynerini açar.
- Varsayılan veritabanı bilgileri `.env` dosyasında `DB_USERNAME=postgres` ve `DB_PASSWORD=root` olarak gelir (`JWT_SECRET` her proje için rastgele üretilir).
- Tamamını Docker'da çalıştırmak istersen `pnpm dev:docker` veya `docker compose up` kullanabilirsin.

İlk açılışta bağımlılıklar indirilir. Frontend ve backend hazır olduğunda [localhost:3000](http://localhost:3000) seni otomatik olarak `/login` sayfasına yönlendirir. [localhost:3000/register](http://localhost:3000/register) üzerinden ilk kaydı oluştur; ilk kayıt olan kullanıcı otomatik **ADMIN** rolü alır. Varsayılan kurulumda sabit admin hesabı oluşturulmaz. İsteğe bağlı seed hesabı için `SEED_DEFAULT_ADMIN=true`, `SEED_ADMIN_EMAIL` ve `SEED_ADMIN_PASSWORD` ortam değişkenlerini açıkça ayarla. Giriş yaptıktan sonra `/account` (**Hesabım** — parola güncelleme), `/admin` (**Admin Paneli** — sayfalı kullanıcı listesi, rol değiştirme, silme ve istatistikler) ve [localhost:8080/swagger-ui.html](http://localhost:8080/swagger-ui.html) üzerinde **Swagger UI** hazır gelir. API varsayılan olarak `localhost:8080` üzerinde çalışır.

Projeyi tekrar başlatmak için üretilen klasörde `docker compose up`, kapatmak için `docker compose down` kullan. PostgreSQL verileri Compose volume'ünde saklanır.

## CLI'yi bilgisayara kur

`sn init` hatalı proje adı veya frontend seçiminde tekrar sorar. `sn init randevu-app --frontend` komutu terminalde frontend menüsünü açar. Etkileşimsiz kullanımda değeri belirtmek için örneğin `--frontend 2` kullan.

`sn doctor` Node.js, Java, pnpm, Docker Compose, veritabanı erişimi ve 3000/8080 portlarını kontrol eder. Oluşturulan proje klasöründe çalıştırıldığında backend-only seçimini ve `.env` içindeki veritabanı adresini dikkate alır. Veritabanı kontrolü TCP erişimini ölçer.

Her projeye çalıştırma komutlarını ve seçilen Java paketini içeren README eklenir. GitHub Actions, push ve pull request olaylarında CLI testlerini ve paket arşivinden üretilen projelerin backend testleri ile frontend build'lerini çalıştırır.

npm yayını henüz yapılmadı. Yayın adımları [paket dağıtımı belgesinde](docs/publishing.md) açıklanmıştır.

GitHub'dan bu depoyu indirdikten sonra depo klasöründe CMD, PowerShell veya Bash açıp çalıştır:

```sh
pnpm add -g .
```

Artık herhangi bir klasörde proje oluşturabilirsin:

```sh
sn init randevu-app --frontend next
```

Etkileşimli seçim için yalnızca `sn init` çalıştır. Ardından `cd randevu-app` ve `pnpm dev` ile oluşturduğun projeyi başlat. Geliştirme ortamında Java 21 ve PostgreSQL veya Docker da gerekir. npm'deki kapsamsız `springnext` adı başka bir yayına ait olduğu için `pnpm dlx springnext` bu CLI'yi çalıştırmaz.

CLI'yi bilgisayara kurmadan denemek için indirilen deponun kökünde `node bin/springnext.js init randevu-app --frontend next` çalıştırabilirsin. `pnpm pack --pack-destination dist` komutu yerel bir paket arşivi oluşturur; arşiv Git'e eklenmez.

## Projeye neler geliyor?

| Konum | İçerik |
| --- | --- |
| `backend/` | Java 21, Spring Security, BCrypt, JWT (rol destekli), Admin API, Swagger UI (`/swagger-ui.html`), Actuator (`/actuator/health`) ve ortak `ApiResponse<T>` |
| `backend/src/main/resources/db/migration/` | PostgreSQL kullanıcı tablosu ve rol kolonunu kuran Flyway migration dosyaları |
| `frontend/` | Seçtiğin framework'ün router'ı (Next.js App Router, React Router veya Vue Router) ile `/login`, `/register`, `/account` ve `/admin` sayfaları. Üç seçenekte de aynı auth/admin istemcisi ve stiller |
| `compose.yaml` ve `.env` | PostgreSQL, backend ve frontend servisleri. CLI proje adına göre `DB_NAME`, varsayılan `postgres`/`root` bilgileri ve her proje için ayrı `JWT_SECRET` üretir |
| `AGENTS.md` | Seçilen teknoloji, modül düzeni, API sözleşmesi, migration ve test komutları |

## Bir sonraki modülü eklemek

Örneğin üretilen proje içinde kodlama ajanına şu isteği verebilirsin:

> Rezervasyon modülü ekle. Başlangıç zamanı ve müşteri adı zorunlu olsun. Rezervasyon oluşturma endpoint'i ve frontend formunu ekle.

Projeyle gelen `AGENTS.md`, bu istekte tekrar tarif etmen gereken kararları azaltır:

- Backend kodu, `com.randevuapp.module.reservation` altında controller, service, DTO ve repository katmanlarına ayrılır. Mevcut `module/auth` paketi örnek alınabilir.
- Tablo, `backend/src/main/resources/db/migration/V3__create_reservations.sql` ile eklenebilir. Başarı yanıtı mevcut `ApiResponse<T>` biçimini kullanır. Geçersiz alanları global handler `VALIDATION_ERROR` ve `data` içinde alan adı → mesaj eşlemesiyle döndürür.
- Form, `frontend/src/lib/api.ts` üzerinden aynı API'ye bağlanır. Backend için `mvn test`, seçilen frontend için `pnpm build` çalıştırılır.

Rezervasyon burada örnek bir geliştirme isteğidir. Başlangıç şablonundaki iş modülleri `auth` ve `user` modülleridir.

## CLI geliştirme ve yol haritası

CLI testleri için depo kökünde `pnpm test` çalıştır. Mevcut komutlar `init`, `dev` ve `doctor`; `dev` üretilen projeyi yerel Java/PostgreSQL ile (veya `--docker` ile Docker Compose üzerinden) başlatır.

Planlanan çalışmalar arasında Java DTO'larından TypeScript üretimi (`sync`), MySQL seçeneği ve numaralı Flyway migration oluşturma komutu bulunuyor.


