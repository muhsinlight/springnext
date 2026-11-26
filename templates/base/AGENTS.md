# Proje çalışma düzeni
Backend Java 21 ve Spring Boot, frontend Next.js ve TypeScript, veritabanı PostgreSQL kullanır.
Yeni iş alanlarını backend/src/main/java/com/springnext/app/module altında ayrı paket olarak oluştur.
Controller, service, DTO ve repository sınıflarını ait oldukları modülde tut.
Ortak güvenlik, OpenAPI ve hata davranışları için common paketindeki sınıfları kullan.
API yanıtlarında mevcut ApiResponse sözleşmesini ve doğrulama hatalarının alan adlarını koru.
İlk kayıt olan kullanıcı otomatik ADMIN rolü alır; `/api/admin/**` uçları yalnız `ROLE_ADMIN` yetkisine açıktır.
`GET /api/admin/users`, sıfır tabanlı `page` (varsayılan `0`) ve `size` (varsayılan `20`, üst sınır `100`) parametreleriyle sayfalı sonuç döndürür.
Swagger UI `/swagger-ui.html`, sağlık kontrolü `/actuator/health` altında sunulur.
Şema değişikliklerini backend/src/main/resources/db/migration altında yeni Flyway migration olarak ekle.
Frontend isteklerinde src/lib/api.ts yardımcısını kullan. Paket komutlarını pnpm ile çalıştır.
Yerel ortamı proje kökünde `springnext dev` (önce yerel Java/pnpm, gerekirse Docker) veya `springnext dev --docker` ile başlat. Varsayılan Java sürümü 21'dir.
Backend testleri için backend içinde `mvn test`, frontend için frontend içinde `pnpm build` çalıştır.
.env yerel sırlar içerir ve Git dışında tutulur.
