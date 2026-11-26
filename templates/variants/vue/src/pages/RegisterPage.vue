<script setup lang="ts">
import { ref } from 'vue';
import { RouterLink, useRouter } from 'vue-router';
import AppShell from '../components/AppShell.vue';
import { register } from '../lib/auth';

const router = useRouter();
const status = ref('');
const pending = ref(false);

async function handleSubmit(event: SubmitEvent) {
  event.preventDefault();
  pending.value = true;
  status.value = '';
  try {
    const created = await register(event.currentTarget as HTMLFormElement);
    await router.replace(created.role === 'ADMIN' ? '/login?registered=admin' : '/login?registered=1');
  } catch (error) {
    status.value = error instanceof Error ? error.message : 'Bağlantı kurulamadı.';
  } finally {
    pending.value = false;
  }
}
</script>

<template>
  <AppShell>
    <h1>Hesap oluştur</h1>
    <p class="intro">Başlamak için e-posta adresini ve parolanı belirle. İlk kayıt otomatik ADMIN olur.</p>
    <form @submit="handleSubmit">
      <label>E-posta adresi
        <input name="email" type="email" placeholder="sen@ornek.com" autocomplete="email" required />
      </label>
      <label>Parola
        <input name="password" type="password" autocomplete="new-password" required minlength="10" aria-describedby="password-hint" />
      </label>
      <small id="password-hint">En az 10 karakter kullan.</small>
      <button class="primary" :disabled="pending">
        {{ pending ? 'Lütfen bekle…' : 'Hesap oluştur' }}<span aria-hidden="true">→</span>
      </button>
    </form>
    <p class="switch">
      Zaten hesabın var mı? <RouterLink to="/login">Giriş yap</RouterLink>
    </p>
    <p role="status">{{ status }}</p>
  </AppShell>
</template>
