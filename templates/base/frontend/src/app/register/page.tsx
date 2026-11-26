'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AppShell } from '../../components/app-shell';
import { loadSession, register } from '../../lib/auth';

export default function RegisterPage() {
  const router = useRouter();
  const [status, setStatus] = useState('');
  const [pending, setPending] = useState(false);

  useEffect(() => {
    const existing = loadSession();
    if (existing) {
      router.replace(existing.role === 'ADMIN' ? '/admin' : '/account');
    }
  }, [router]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setStatus('');
    try {
      const created = await register(event.currentTarget);
      router.replace(created.role === 'ADMIN' ? '/login?registered=admin' : '/login?registered=1');
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Bağlantı kurulamadı.');
    } finally {
      setPending(false);
    }
  }

  return (
    <AppShell>
      <h1>Hesap oluştur</h1>
      <p className="intro">Başlamak için e-posta adresini ve parolanı belirle. İlk kayıt otomatik ADMIN olur.</p>
      <form onSubmit={handleSubmit}>
        <label>E-posta adresi
          <input name="email" type="email" placeholder="sen@ornek.com" autoComplete="email" required />
        </label>
        <label>Parola
          <input name="password" type="password" autoComplete="new-password" required minLength={10} aria-describedby="password-hint" />
        </label>
        <small id="password-hint">En az 10 karakter kullan.</small>
        <button className="primary" disabled={pending}>
          {pending ? 'Lütfen bekle…' : 'Hesap oluştur'}<span aria-hidden="true">→</span>
        </button>
      </form>
      <p className="switch">
        Zaten hesabın var mı? <Link href="/login">Giriş yap</Link>
      </p>
      <p role="status">{status}</p>
    </AppShell>
  );
}
