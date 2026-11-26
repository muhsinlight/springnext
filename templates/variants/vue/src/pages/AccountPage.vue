<script setup lang="ts">
import { computed, ref } from 'vue';
import { RouterLink, useRouter } from 'vue-router';
import AppShell from '../components/AppShell.vue';
import { SWAGGER_URL } from '../lib/api';
import { changePassword, clearSession, loadSession } from '../lib/auth';

const router = useRouter();
const session = ref(loadSession());
const status = ref('');
const pending = ref(false);
const isAdmin = computed(() => session.value?.role === 'ADMIN');

async function handlePassword(event: SubmitEvent) {
  event.preventDefault();
  if (!session.value) return;
  pending.value = true;
  const form = event.currentTarget as HTMLFormElement;
  const data = new FormData(form);
  try {
    await changePassword(
      session.value.token,
      String(data.get('currentPassword') ?? ''),
      String(data.get('newPassword') ?? ''),
    );
    form.reset();
    status.value = 'Parolan güncellendi.';
  } catch (error) {
    status.value = error instanceof Error ? error.message : 'Parola güncellenemedi.';
  } finally {
    pending.value = false;
  }
}

function handleLogout() {
  clearSession();
  void router.replace('/login');
}
</script>

<template>
  <AppShell v-if="session" wide>
    <nav class="tabs" aria-label="Bölümler">
      <RouterLink class="tab active" to="/account">Hesabım</RouterLink>
      <RouterLink v-if="isAdmin" class="tab" to="/admin">Admin Paneli</RouterLink>
      <span class="tab-spacer" />
      <a class="ghost" :href="SWAGGER_URL" target="_blank" rel="noreferrer">Swagger UI ↗</a>
      <button type="button" class="ghost" @click="handleLogout">Çıkış yap</button>
    </nav>

    <h1>Hesabım</h1>
    <p class="intro">Oturumun aktif. Profil bilgilerin ve parola ayarların aşağıda.</p>
    <div class="card">
      <div class="meta-row">
        <strong>{{ session.email }}</strong>
        <span :class="isAdmin ? 'badge admin' : 'badge'">{{ session.role }}</span>
      </div>
    </div>
    <h2>Parola değiştir</h2>
    <form @submit="handlePassword">
      <label>Mevcut parola
        <input name="currentPassword" type="password" autocomplete="current-password" required minlength="10" />
      </label>
      <label>Yeni parola
        <input name="newPassword" type="password" autocomplete="new-password" required minlength="10" />
      </label>
      <button class="primary" :disabled="pending">
        {{ pending ? 'Kaydediliyor…' : 'Parolayı güncelle' }}<span aria-hidden="true">→</span>
      </button>
    </form>
    <p role="status">{{ status }}</p>
  </AppShell>
</template>
