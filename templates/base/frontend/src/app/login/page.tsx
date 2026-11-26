'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AppShell } from '../../components/app-shell';
import { loadSession, login } from '../../lib/auth';

export default function LoginPage() {
  const router = useRouter();
  const [status, setStatus] = useState('');
  const [pending, setPending] = useState(false);

  useEffect(() => {
    const existing = loadSession();
    if (existing) {
      router.replace(existing.role === 'ADMIN' ? '/admin' : '/account');
      return;
    }
    const registered = new URLSearchParams(window.location.search).get('registered');
    if (registered === 'admin') {
      setStatus('İlk hesap ADMIN olarak oluşturuldu. Giriş yapabilirsiniz.');
    } else if (registered === '1') {
      setStatus('Hesap oluşturuldu. Giriş yapabilirsiniz.');
    }
  }, [router]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setStatus('');
    try {
      const session = await login(event.currentTarget);
      router.replace(session.role === 'ADMIN' ? '/admin' : '/account');
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Bağlantı kurulamadı.');
    } finally {
      setPending(false);
    }
  }

  return (
    <AppShell>
      <h1>Hoş geldin.</h1>
      <p className="intro">Devam etmek için hesabına giriş yap.</p>
      <form onSubmit={handleSubmit}>
        <label>E-posta adresi
          <input name="email" type="email" placeholder="sen@ornek.com" autoComplete="email" required />
        </label>
        <label>Parola
          <input name="password" type="password" autoComplete="current-password" required />
        </label>
        <button className="primary" disabled={pending}>
          {pending ? 'Lütfen bekle…' : 'Giriş yap'}<span aria-hidden="true">→</span>
        </button>
      </form>
      <p className="switch">
        Hesabın yok mu? <Link href="/register">Hesap oluştur</Link>
      </p>
      <p role="status">{status}</p>
    </AppShell>
  );
}
