<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { RouterLink, useRouter } from 'vue-router';
import AppShell from '../components/AppShell.vue';
import { SWAGGER_URL } from '../lib/api';
import {
  clearSession,
  deleteUser,
  getAdminStats,
  listUsers,
  loadSession,
  updateUserRole,
  type AdminStats,
  type Role,
  type UserProfile,
  type UserPage,
} from '../lib/auth';

const router = useRouter();
const session = ref(loadSession());
const stats = ref<AdminStats | null>(null);
const usersPage = ref<UserPage | null>(null);
const status = ref('');
const pending = ref(false);
const loadingAdmin = ref(false);

async function refreshAdmin(token: string, page = usersPage.value?.number ?? 0) {
  loadingAdmin.value = true;
  try {
    const [nextStats, nextUsers] = await Promise.all([getAdminStats(token), listUsers(token, page)]);
    stats.value = nextStats;
    usersPage.value = nextUsers;
  } catch (error) {
    status.value = error instanceof Error ? error.message : 'Admin verileri yüklenemedi.';
  } finally {
    loadingAdmin.value = false;
  }
}

onMounted(() => {
  if (session.value?.role === 'ADMIN') {
    void refreshAdmin(session.value.token);
  }
});

async function handleRoleChange(user: UserProfile) {
  if (!session.value) return;
  const nextRole: Role = user.role === 'ADMIN' ? 'USER' : 'ADMIN';
  pending.value = true;
  try {
    await updateUserRole(session.value.token, user.id, nextRole);
    status.value = user.email + ' rolü ' + nextRole + ' yapıldı.';
    await refreshAdmin(session.value.token, usersPage.value?.number ?? 0);
  } catch (error) {
    status.value = error instanceof Error ? error.message : 'Rol güncellenemedi.';
  } finally {
    pending.value = false;
  }
}

async function handleDelete(user: UserProfile) {
  if (!session.value) return;
  pending.value = true;
  try {
    await deleteUser(session.value.token, user.id);
    status.value = user.email + ' silindi.';
    await refreshAdmin(session.value.token, usersPage.value?.number ?? 0);
  } catch (error) {
    status.value = error instanceof Error ? error.message : 'Kullanıcı silinemedi.';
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
      <RouterLink class="tab" to="/account">Hesabım</RouterLink>
      <RouterLink class="tab active" to="/admin">Admin Paneli</RouterLink>
      <span class="tab-spacer" />
      <a class="ghost" :href="SWAGGER_URL" target="_blank" rel="noreferrer">Swagger UI ↗</a>
      <button type="button" class="ghost" @click="handleLogout">Çıkış yap</button>
    </nav>

    <div class="meta-row">
      <h1>Admin Paneli</h1>
      <button type="button" class="ghost" :disabled="loadingAdmin" @click="refreshAdmin(session.token)">
        {{ loadingAdmin ? 'Yenileniyor…' : 'Yenile' }}
      </button>
    </div>
    <p class="intro">Kullanıcıları, rolleri ve API durumunu buradan yönetebilirsin.</p>

    <div class="stats-grid">
      <div class="stat-card">
        <span>Toplam Kullanıcı</span>
        <strong>{{ stats?.totalUsers ?? '—' }}</strong>
      </div>
      <div class="stat-card">
        <span>Admin</span>
        <strong>{{ stats?.adminCount ?? '—' }}</strong>
      </div>
      <div class="stat-card">
        <span>API Durumu</span>
        <strong>{{ stats?.status ?? '—' }}</strong>
      </div>
    </div>

    <div class="table-wrap">
      <table class="user-table">
        <thead>
          <tr>
            <th>E-posta</th>
            <th>Rol</th>
            <th>Kayıt Tarihi</th>
            <th>İşlem</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="user in usersPage?.content ?? []" :key="user.id">
            <td>{{ user.email }}{{ user.id === session.id ? ' (sen)' : '' }}</td>
            <td>
              <span :class="user.role === 'ADMIN' ? 'badge admin' : 'badge'">{{ user.role }}</span>
            </td>
            <td>{{ new Date(user.createdAt).toLocaleDateString('tr-TR') }}</td>
            <td>
              <span v-if="user.id === session.id" style="color: var(--muted)">Aktif oturum</span>
              <div v-else class="row-actions">
                <button type="button" class="ghost" :disabled="pending" @click="handleRoleChange(user)">
                  {{ user.role === 'ADMIN' ? 'USER yap' : 'ADMIN yap' }}
                </button>
                <button type="button" class="danger" :disabled="pending" @click="handleDelete(user)">
                  Sil
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
      <div class="meta-row" aria-label="Kullanıcı sayfaları">
        <span>{{ usersPage?.totalElements ?? 0 }} kullanıcı · Sayfa {{ (usersPage?.number ?? 0) + 1 }} / {{ Math.max(usersPage?.totalPages ?? 0, 1) }}</span>
        <div class="row-actions">
          <button type="button" class="ghost" :disabled="!usersPage || usersPage.number === 0 || loadingAdmin" @click="refreshAdmin(session.token, (usersPage?.number ?? 0) - 1)">Önceki</button>
          <button type="button" class="ghost" :disabled="!usersPage || usersPage.number + 1 >= usersPage.totalPages || loadingAdmin" @click="refreshAdmin(session.token, (usersPage?.number ?? 0) + 1)">Sonraki</button>
        </div>
      </div>
    <p role="status">{{ status }}</p>
  </AppShell>
</template>
