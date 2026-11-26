'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AppShell } from '../../components/app-shell';
import { SWAGGER_URL } from '../../lib/api';
import { changePassword, clearSession, loadSession, type Session } from '../../lib/auth';

export default function AccountPage() {
  const router = useRouter();
  const [session, setSession] = useState<Session | null>(null);
  const [status, setStatus] = useState('');
  const [pending, setPending] = useState(false);

  useEffect(() => {
    const existing = loadSession();
    if (!existing) {
      router.replace('/login');
      return;
    }
    setSession(existing);
  }, [router]);

  async function handlePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!session) return;
    setPending(true);
    const form = event.currentTarget;
    const data = new FormData(form);
    try {
      await changePassword(
        session.token,
        String(data.get('currentPassword') ?? ''),
        String(data.get('newPassword') ?? ''),
      );
      form.reset();
      setStatus('Parolan güncellendi.');
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Parola güncellenemedi.');
    } finally {
      setPending(false);
    }
  }

  function handleLogout() {
    clearSession();
    router.replace('/login');
  }

  if (!session) return null;
  const isAdmin = session.role === 'ADMIN';

  return (
    <AppShell wide>
      <nav className="tabs" aria-label="Bölümler">
        <Link className="tab active" href="/account">Hesabım</Link>
        {isAdmin && <Link className="tab" href="/admin">Admin Paneli</Link>}
        <span className="tab-spacer" />
        <a className="ghost" href={SWAGGER_URL} target="_blank" rel="noreferrer">Swagger UI ↗</a>
        <button type="button" className="ghost" onClick={handleLogout}>Çıkış yap</button>
      </nav>

      <h1>Hesabım</h1>
      <p className="intro">Oturumun aktif. Profil bilgilerin ve parola ayarların aşağıda.</p>
      <div className="card">
        <div className="meta-row">
          <strong>{session.email}</strong>
          <span className={isAdmin ? 'badge admin' : 'badge'}>{session.role}</span>
        </div>
      </div>
      <h2>Parola değiştir</h2>
      <form onSubmit={handlePassword}>
        <label>Mevcut parola
          <input name="currentPassword" type="password" autoComplete="current-password" required minLength={10} />
        </label>
        <label>Yeni parola
          <input name="newPassword" type="password" autoComplete="new-password" required minLength={10} />
        </label>
        <button className="primary" disabled={pending}>
          {pending ? 'Kaydediliyor…' : 'Parolayı güncelle'}<span aria-hidden="true">→</span>
        </button>
      </form>
      <p role="status">{status}</p>
    </AppShell>
  );
}
