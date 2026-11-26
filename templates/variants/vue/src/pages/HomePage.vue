<script setup lang="ts">
import { ref } from 'vue';
import { RouterLink } from 'vue-router';
import AppShell from '../components/AppShell.vue';
import { SWAGGER_URL } from '../lib/api';
import { loadSession } from '../lib/auth';

const session = ref(loadSession());
</script>

<template>
  <AppShell wide>
    <h1>Projen hazır.</h1>
    <p class="intro">
      Spring Boot + Vue başlangıç şablonu ayakta. JWT kimlik doğrulama, PostgreSQL, Flyway ve Admin Paneli kullanıma hazır.
    </p>

    <div class="hero-actions">
      <template v-if="session">
        <RouterLink class="primary" :to="session.role === 'ADMIN' ? '/admin' : '/account'">
          {{ session.role === 'ADMIN' ? 'Admin Paneline git' : 'Hesabıma git' }}<span aria-hidden="true">→</span>
        </RouterLink>
        <RouterLink class="ghost" to="/account">Hesabım</RouterLink>
        <a class="ghost" :href="SWAGGER_URL" target="_blank" rel="noreferrer">Swagger UI ↗</a>
      </template>
      <template v-else>
        <RouterLink class="primary" to="/login">
          Giriş yap<span aria-hidden="true">→</span>
        </RouterLink>
        <RouterLink class="ghost" to="/register">Hesap oluştur</RouterLink>
        <a class="ghost" :href="SWAGGER_URL" target="_blank" rel="noreferrer">Swagger UI ↗</a>
      </template>
    </div>

    <div class="feature-grid">
      <div class="feature-card">
        <strong>JWT &amp; Roller</strong>
        <p>BCrypt şifreleme, /login, /register, /account ve rol tabanlı /admin rotaları hazır.</p>
      </div>
      <div class="feature-card">
        <strong>PostgreSQL &amp; Flyway</strong>
        <p>Veritabanı şeması migration dosyalarıyla otomatik kurulur ve sürüm kontrollüdür.</p>
      </div>
      <div class="feature-card">
        <strong>Admin Paneli</strong>
        <p>Kullanıcı listesi, rol değiştirme, silme ve anlık API istatistikleri.</p>
      </div>
      <div class="feature-card">
        <strong>Swagger &amp; Actuator</strong>
        <p>Tüm REST endpoint'leri /swagger-ui.html üzerinden doğrudan test edilebilir.</p>
      </div>
    </div>

    <div v-if="!session" class="demo-box">
      <strong>Hazır giriş bilgisi (ADMIN):</strong>
      <code>admin@springnext.dev</code> / <code>admin123456</code>
    </div>
  </AppShell>
</template>
