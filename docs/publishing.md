# Paket dağıtımı

Paket henüz npm üzerinde yayımlanmadı. Yayıncı hesabıyla oturum açılmalı ve o hesaba ait uygun bir paket adı seçilmelidir. GitHub kullanıcı adı ile npm kullanıcı adı farklı olabilir.

1. `pnpm login` ile npm hesabına giriş yap ve `pnpm whoami` ile kullanıcı adını doğrula.
2. `package.json` içindeki adı `@NPM_KULLANICI_ADI/springnext` biçiminde ayarla. Bu örnekteki kullanıcı adını kendi npm hesabınla değiştir.
3. `pnpm test` ve `pnpm build` çalıştır. GitHub Actions kontrollerinin de geçtiğini doğrula.
4. `pnpm pack --pack-destination dist` ile arşivi oluştur ve içeriğini incele.
5. Doğrulanan değişiklikleri commit edip `pnpm publish --access public` ile ilk sürümü yayımla. Hesap iki aşamalı doğrulama isteyebilir. Sonraki sürümlerde sürüm numarasını artır.

Yayın tamamlandıktan sonra kullanıcılar `pnpm dlx @NPM_KULLANICI_ADI/springnext init` ile proje oluşturabilir. Kalıcı kurulum için `pnpm add -g @NPM_KULLANICI_ADI/springnext`, ardından `sn init` kullanılır.

Yayın öncesi yerel kurulum kökte `pnpm add -g .` komutuyla yapılır.
