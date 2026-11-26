<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { RouterLink, useRoute, useRouter } from 'vue-router';
import AppShell from '../components/AppShell.vue';
import { login } from '../lib/auth';

const router = useRouter();
const route = useRoute();
const status = ref('');
const pending = ref(false);

onMounted(() => {
  if (route.query.registered === 'admin') {
    status.value = 'İlk hesap ADMIN olarak oluşturuldu. Giriş yapabilirsiniz.';
  } else if (route.query.registered === '1') {
    status.value = 'Hesap oluşturuldu. Giriş yapabilirsiniz.';
  }
});

async function handleSubmit(event: SubmitEvent) {
  event.preventDefault();
  pending.value = true;
  status.value = '';
  try {
    const session = await login(event.currentTarget as HTMLFormElement);
    await router.replace(session.role === 'ADMIN' ? '/admin' : '/account');
  } catch (error) {
    status.value = error instanceof Error ? error.message : 'Bağlantı kurulamadı.';
  } finally {
    pending.value = false;
  }
}
</script>

<template>
  <AppShell>
    <h1>Hoş geldin.</h1>
    <p class="intro">Devam etmek için hesabına giriş yap.</p>
    <form @submit="handleSubmit">
      <label>E-posta adresi
        <input name="email" type="email" placeholder="sen@ornek.com" autocomplete="email" required />
      </label>
      <label>Parola
        <input name="password" type="password" autocomplete="current-password" required />
      </label>
      <button class="primary" :disabled="pending">
        {{ pending ? 'Lütfen bekle…' : 'Giriş yap' }}<span aria-hidden="true">→</span>
      </button>
    </form>
    <p class="switch">
      Hesabın yok mu? <RouterLink to="/register">Hesap oluştur</RouterLink>
    </p>
    <p role="status">{{ status }}</p>
  </AppShell>
</template>
