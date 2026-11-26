'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { AppShell } from '../components/app-shell';
import { SWAGGER_URL } from '../lib/api';
import { loadSession, type Session } from '../lib/auth';
import { frontendName } from '../lib/frontend-name';

export default function HomePage() {
  const [session, setSession] = useState<Session | null>(null);

  useEffect(() => {
    setSession(loadSession());
  }, []);

  return (
    <AppShell wide>
      <h1>Projen hazır.</h1>
      <p className="intro">
        Spring Boot + {frontendName} başlangıç şablonu ayakta. JWT kimlik doğrulama, PostgreSQL, Flyway ve Admin Paneli kullanıma hazır.
      </p>

      <div className="hero-actions">
        {session ? (
          <>
            <Link className="primary" href={session.role === 'ADMIN' ? '/admin' : '/account'}>
              {session.role === 'ADMIN' ? 'Admin Paneline git' : 'Hesabıma git'}<span aria-hidden="true">→</span>
            </Link>
            <Link className="ghost" href="/account">Hesabım</Link>
            <a className="ghost" href={SWAGGER_URL} target="_blank" rel="noreferrer">Swagger UI ↗</a>
          </>
        ) : (
          <>
            <Link className="primary" href="/login">
              Giriş yap<span aria-hidden="true">→</span>
            </Link>
            <Link className="ghost" href="/register">Hesap oluştur</Link>
            <a className="ghost" href={SWAGGER_URL} target="_blank" rel="noreferrer">Swagger UI ↗</a>
          </>
        )}
      </div>

      <div className="feature-grid">
        <div className="feature-card">
          <strong>JWT &amp; Roller</strong>
          <p>BCrypt şifreleme, /login, /register, /account ve rol tabanlı /admin rotaları hazır.</p>
        </div>
        <div className="feature-card">
          <strong>PostgreSQL &amp; Flyway</strong>
          <p>Veritabanı şeması migration dosyalarıyla otomatik kurulur ve sürüm kontrollüdür.</p>
        </div>
        <div className="feature-card">
          <strong>Admin Paneli</strong>
          <p>Kullanıcı listesi, rol değiştirme, silme ve anlık API istatistikleri.</p>
        </div>
        <div className="feature-card">
          <strong>Swagger &amp; Actuator</strong>
          <p>Tüm REST endpoint&apos;leri /swagger-ui.html üzerinden doğrudan test edilebilir.</p>
        </div>
      </div>

      {!session && (
        <div className="demo-box">
          <strong>Hazır giriş bilgisi (ADMIN):</strong>{' '}
          <code>admin@springnext.dev</code> / <code>admin123456</code>
        </div>
      )}
    </AppShell>
  );
}
