import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AppShell } from '../components/app-shell';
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
  type Session,
  type UserProfile,
  type UserPage,
} from '../lib/auth';

export default function AdminPage() {
  const navigate = useNavigate();
  const [session, setSession] = useState<Session | null>(null);
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [usersPage, setUsersPage] = useState<UserPage | null>(null);
  const [status, setStatus] = useState('');
  const [pending, setPending] = useState(false);
  const [loadingAdmin, setLoadingAdmin] = useState(false);

  async function refreshAdmin(token: string, page = usersPage?.number ?? 0) {
    setLoadingAdmin(true);
    try {
      const [nextStats, nextUsers] = await Promise.all([getAdminStats(token), listUsers(token, page)]);
      setStats(nextStats);
      setUsersPage(nextUsers);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Admin verileri yüklenemedi.');
    } finally {
      setLoadingAdmin(false);
    }
  }

  useEffect(() => {
    const existing = loadSession();
    if (!existing) {
      navigate('/login', { replace: true });
      return;
    }
    if (existing.role !== 'ADMIN') {
      navigate('/account', { replace: true });
      return;
    }
    setSession(existing);
    void refreshAdmin(existing.token);
  }, [navigate]);

  async function handleRoleChange(user: UserProfile) {
    if (!session) return;
    const nextRole: Role = user.role === 'ADMIN' ? 'USER' : 'ADMIN';
    setPending(true);
    try {
      await updateUserRole(session.token, user.id, nextRole);
      setStatus(user.email + ' rolü ' + nextRole + ' yapıldı.');
      await refreshAdmin(session.token, usersPage?.number ?? 0);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Rol güncellenemedi.');
    } finally {
      setPending(false);
    }
  }

  async function handleDelete(user: UserProfile) {
    if (!session) return;
    setPending(true);
    try {
      await deleteUser(session.token, user.id);
      setStatus(user.email + ' silindi.');
      await refreshAdmin(session.token, usersPage?.number ?? 0);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Kullanıcı silinemedi.');
    } finally {
      setPending(false);
    }
  }

  function handleLogout() {
    clearSession();
    navigate('/login', { replace: true });
  }

  if (!session) return null;

  return (
    <AppShell wide>
      <nav className="tabs" aria-label="Bölümler">
        <Link className="tab" to="/account">Hesabım</Link>
        <Link className="tab active" to="/admin">Admin Paneli</Link>
        <span className="tab-spacer" />
        <a className="ghost" href={SWAGGER_URL} target="_blank" rel="noreferrer">Swagger UI ↗</a>
        <button type="button" className="ghost" onClick={handleLogout}>Çıkış yap</button>
      </nav>

      <div className="meta-row">
        <h1>Admin Paneli</h1>
        <button
          type="button"
          className="ghost"
          disabled={loadingAdmin}
          onClick={() => void refreshAdmin(session.token)}
        >
          {loadingAdmin ? 'Yenileniyor…' : 'Yenile'}
        </button>
      </div>
      <p className="intro">Kullanıcıları, rolleri ve API durumunu buradan yönetebilirsin.</p>

      <div className="stats-grid">
        <div className="stat-card">
          <span>Toplam Kullanıcı</span>
          <strong>{stats?.totalUsers ?? '—'}</strong>
        </div>
        <div className="stat-card">
          <span>Admin</span>
          <strong>{stats?.adminCount ?? '—'}</strong>
        </div>
        <div className="stat-card">
          <span>API Durumu</span>
          <strong>{stats?.status ?? '—'}</strong>
        </div>
      </div>

      <div className="table-wrap">
        <table className="user-table">
          <thead>
            <tr>
              <th>E-posta</th>
              <th>Rol</th>
              <th>Kayıt Tarihi</th>
              <th>İşlem</th>
            </tr>
          </thead>
          <tbody>
            {(usersPage?.content ?? []).map(user => {
              const isSelf = user.id === session.id;
              return (
                <tr key={user.id}>
                  <td>{user.email}{isSelf ? ' (sen)' : ''}</td>
                  <td>
                    <span className={user.role === 'ADMIN' ? 'badge admin' : 'badge'}>
                      {user.role}
                    </span>
                  </td>
                  <td>{new Date(user.createdAt).toLocaleDateString('tr-TR')}</td>
                  <td>
                    {isSelf ? (
                      <span style={{ color: 'var(--muted)' }}>Aktif oturum</span>
                    ) : (
                      <div className="row-actions">
                        <button
                          type="button"
                          className="ghost"
                          disabled={pending}
                          onClick={() => void handleRoleChange(user)}
                        >
                          {user.role === 'ADMIN' ? 'USER yap' : 'ADMIN yap'}
                        </button>
                        <button
                          type="button"
                          className="danger"
                          disabled={pending}
                          onClick={() => void handleDelete(user)}
                        >
                          Sil
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="meta-row" aria-label="Kullanıcı sayfaları">
        <span>{usersPage?.totalElements ?? 0} kullanıcı · Sayfa {(usersPage?.number ?? 0) + 1} / {Math.max(usersPage?.totalPages ?? 0, 1)}</span>
        <div className="row-actions">
          <button type="button" className="ghost" disabled={!usersPage || usersPage.number === 0 || loadingAdmin} onClick={() => void refreshAdmin(session.token, (usersPage?.number ?? 0) - 1)}>Önceki</button>
          <button type="button" className="ghost" disabled={!usersPage || usersPage.number + 1 >= usersPage.totalPages || loadingAdmin} onClick={() => void refreshAdmin(session.token, (usersPage?.number ?? 0) + 1)}>Sonraki</button>
        </div>
      </div>
      <p role="status">{status}</p>
    </AppShell>
  );
}
