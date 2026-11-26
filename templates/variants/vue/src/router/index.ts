import { createRouter, createWebHistory } from 'vue-router';
import { loadSession } from '../lib/auth';
import HomePage from '../pages/HomePage.vue';
import LoginPage from '../pages/LoginPage.vue';
import RegisterPage from '../pages/RegisterPage.vue';
import AccountPage from '../pages/AccountPage.vue';
import AdminPage from '../pages/AdminPage.vue';

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', component: HomePage },
    { path: '/login', component: LoginPage, meta: { guestOnly: true } },
    { path: '/register', component: RegisterPage, meta: { guestOnly: true } },
    { path: '/account', component: AccountPage, meta: { requiresAuth: true } },
    { path: '/admin', component: AdminPage, meta: { requiresAuth: true, requiresAdmin: true } },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
});

router.beforeEach(to => {
  const session = loadSession();
  if (to.meta.guestOnly && session) {
    return session.role === 'ADMIN' ? '/admin' : '/account';
  }
  if (to.meta.requiresAuth && !session) {
    return '/login';
  }
  if (to.meta.requiresAdmin && session?.role !== 'ADMIN') {
    return '/account';
  }
  return true;
});
